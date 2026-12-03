import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { SessionProvider } from '../auth/session.tsx';
import { CUSTOMER, apiUrl, ordersOf, renderApp, sessionOf } from '../test/app.tsx';
import { renderWithIntl } from '../test/render.tsx';

import { loadDraft, saveDraft } from './draft.ts';
import { ReportForm } from './ReportForm.tsx';

import type { PrepareFileFn, PutFileFn } from './upload-evidence.ts';
import type { Incident, Locale } from '@csl/shared-types';

const ORDER_ID = '3c4d5e6f-0000-4000-8000-000000000001';
const INCIDENT_ID = '6f1e2d3c-4b5a-4987-8a6b-5c4d3e2f1a0b';
const REPORT_PATH = `/report/${ORDER_ID}`;

const created: Incident = {
  id: INCIDENT_ID,
  orderId: ORDER_ID,
  type: 'damaged',
  status: 'open',
  agentId: null,
  resolution: null,
  createdAt: '2026-11-16T10:00:00.000Z',
  updatedAt: '2026-11-16T10:00:00.000Z',
  closedAt: null,
};

const server = setupServer(sessionOf(CUSTOMER), ordersOf());
const bodies: unknown[] = [];

function answerWith(respond: () => Response | Promise<Response>) {
  server.use(
    http.post('*/incidents', async ({ request }) => {
      bodies.push(await request.json());

      return respond();
    }),
  );
}

const incidentCreated = () => HttpResponse.json(created, { status: 201 });

function failWith(status: number, error: object) {
  return () => HttpResponse.json({ error }, { status });
}

function Destination() {
  const { pathname, state } = useLocation();
  const failed =
    typeof state === 'object' && state !== null && 'failedEvidenceCount' in state
      ? Number((state as { failedEvidenceCount: unknown }).failedEvidenceCount)
      : 0;

  return (
    <div>
      <p>{pathname}</p>
      {failed > 0 && <p>{`failed:${String(failed)}`}</p>}
    </div>
  );
}

function renderForm(
  locale: Locale = 'en',
  props: { prepareFile?: PrepareFileFn; putFile?: PutFileFn; slowUploadNoticeMs?: number } = {},
) {
  return renderWithIntl(
    <MemoryRouter initialEntries={[REPORT_PATH]}>
      <SessionProvider>
        <Routes>
          <Route path="report/:orderId" element={<ReportForm orderId={ORDER_ID} {...props} />} />
          <Route path="incidents/:id" element={<Destination />} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
    { locale },
  );
}

function choose(name: string) {
  fireEvent.click(screen.getByRole('radio', { name }));
}

function description() {
  return screen.getByRole('textbox', { name: 'Describe the problem' });
}

function write(value: string) {
  fireEvent.change(description(), { target: { value } });
}

function send() {
  fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
}

beforeAll(() => {
  server.listen();
});

beforeEach(() => {
  localStorage.clear();
  bodies.length = 0;
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});

describe('ReportForm', () => {
  it('sends the report with the trimmed description and opens the incident', async () => {
    answerWith(incidentCreated);
    renderForm();

    choose('Damaged');
    write('  The box was crushed  ');
    send();

    expect(await screen.findByText(`/incidents/${INCIDENT_ID}`)).toBeInTheDocument();
    expect(bodies).toEqual([
      { orderId: ORDER_ID, type: 'damaged', description: 'The box was crushed' },
    ]);
    expect(loadDraft(ORDER_ID)).toEqual({ type: null, description: '' });
  });

  it('does not send a description when there is none', async () => {
    answerWith(incidentCreated);
    renderForm();

    choose('Delayed');
    send();

    expect(await screen.findByText(`/incidents/${INCIDENT_ID}`)).toBeInTheDocument();
    expect(bodies).toEqual([{ orderId: ORDER_ID, type: 'delayed' }]);
  });

  describe('validation', () => {
    it('asks for a type and sends nothing', () => {
      answerWith(incidentCreated);
      renderForm();

      send();

      expect(screen.getByRole('alert')).toHaveTextContent('Choose what happened.');
      expect(screen.getByRole('group', { name: 'What happened?' })).toHaveAccessibleDescription(
        'Choose what happened.',
      );
      expect(bodies).toHaveLength(0);
    });

    it('requires a description for the type other, also when it is only spaces', () => {
      answerWith(incidentCreated);
      renderForm();

      choose('Other');
      write('   ');
      send();

      expect(screen.getByRole('alert')).toHaveTextContent('Describe the problem.');
      expect(description()).toBeInvalid();
      expect(description()).toHaveAccessibleDescription(/Describe the problem\./);
      expect(bodies).toHaveLength(0);
    });

    it('rejects a description over the limit', () => {
      answerWith(incidentCreated);
      renderForm();

      choose('Damaged');
      write('a'.repeat(1001));

      expect(screen.getByText('Optional · 1001 / 1000')).toBeInTheDocument();

      send();

      expect(screen.getByRole('alert')).toHaveTextContent(
        'The description is too long. Use at most 1000 characters.',
      );
      expect(bodies).toHaveLength(0);
    });

    it('warns as soon as the description goes over the limit, before sending', () => {
      renderForm();

      choose('Damaged');
      write('a'.repeat(1000));

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(description()).toBeValid();

      write('a'.repeat(1001));

      expect(screen.getByRole('alert')).toHaveTextContent(
        'The description is too long. Use at most 1000 characters.',
      );
      expect(description()).toBeInvalid();
      expect(description()).toHaveAccessibleDescription(/Optional · 1001 \/ 1000/);
      expect(description()).toHaveAccessibleDescription(/The description is too long/);
      expect(screen.getByText('Optional · 1001 / 1000')).toHaveClass(
        'report-form__hint--over-limit',
      );
    });

    it('keeps warning while the description stays over the limit and sends once it fits', async () => {
      answerWith(incidentCreated);
      renderForm();

      choose('Damaged');
      write('a'.repeat(1001));
      send();

      expect(bodies).toHaveLength(0);

      write('a'.repeat(1002));

      expect(description()).toBeInvalid();
      expect(screen.getByRole('alert')).toBeInTheDocument();

      write('a'.repeat(1000));

      expect(description()).toBeValid();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByText('Optional · 1000 / 1000')).not.toHaveClass(
        'report-form__hint--over-limit',
      );

      send();

      expect(await screen.findByText(`/incidents/${INCIDENT_ID}`)).toBeInTheDocument();
      expect(bodies).toEqual([
        { orderId: ORDER_ID, type: 'damaged', description: 'a'.repeat(1000) },
      ]);
    });

    it('shows the live warning in Spanish', () => {
      renderForm('es');

      fireEvent.change(screen.getByRole('textbox', { name: 'Describe el problema' }), {
        target: { value: 'a'.repeat(1001) },
      });

      expect(screen.getByRole('alert')).toHaveTextContent(
        'La descripción es demasiado larga. Usa como máximo 1000 caracteres.',
      );
    });

    it('counts the description without the spaces around it', () => {
      renderForm();

      write('  hello  ');

      expect(screen.getByText('Optional · 5 / 1000')).toBeInTheDocument();
    });

    it('says the description is required for the type other', () => {
      renderForm();

      choose('Other');

      expect(screen.getByText('Required · 0 / 1000')).toBeInTheDocument();
      expect(description()).toBeRequired();
    });

    it('clears the type error when a type is chosen', () => {
      renderForm();

      send();
      expect(screen.getByRole('alert')).toHaveTextContent('Choose what happened.');

      choose('Damaged');

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('clears the description error when the description changes', () => {
      renderForm();

      choose('Other');
      send();
      expect(description()).toBeInvalid();

      write('Wrong floor');

      expect(description()).toBeValid();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('clears the description error when the type no longer needs one', () => {
      renderForm();

      choose('Other');
      send();
      expect(description()).toBeInvalid();

      choose('Damaged');

      expect(description()).toBeValid();
    });

    it('keeps the too long error when the type changes', () => {
      renderForm();

      choose('Damaged');
      write('a'.repeat(1001));
      send();
      expect(description()).toBeInvalid();

      choose('Delayed');

      expect(description()).toBeInvalid();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'The description is too long. Use at most 1000 characters.',
      );
    });
  });

  describe('server errors', () => {
    it('shows a field error next to its field and lets the customer try again', async () => {
      answerWith(
        failWith(400, {
          code: 'VALIDATION_FAILED',
          message: 'Validation failed',
          details: [{ path: 'description', message: 'Description is not valid' }],
        }),
      );
      renderForm();

      choose('Damaged');
      write('The box was crushed');
      send();

      expect(await screen.findByRole('alert')).toHaveTextContent('Description is not valid');
      expect(description()).toHaveAccessibleDescription(/Description is not valid/);
      expect(screen.getByRole('button', { name: 'Send report' })).toBeEnabled();
    });

    it('says when the order does not exist', async () => {
      answerWith(failWith(404, { code: 'NOT_FOUND', message: 'Order not found' }));
      renderForm();

      choose('Damaged');
      send();

      expect(await screen.findByRole('alert')).toHaveTextContent('We could not find this order.');
    });

    it.each([403, 409, 500])(
      'shows a general error and keeps the draft when the server answers %s',
      async (status) => {
        answerWith(failWith(status, { code: 'INTERNAL_ERROR', message: 'Something failed' }));
        renderForm();

        choose('Damaged');
        write('The box was crushed');
        send();

        expect(await screen.findByRole('alert')).toHaveTextContent(
          'We could not send the report. Try again in a moment.',
        );
        expect(screen.getByRole('button', { name: 'Send report' })).toBeEnabled();
        expect(loadDraft(ORDER_ID)).toEqual({
          type: 'damaged',
          description: 'The box was crushed',
        });
      },
    );

    it('sends the customer to the login when the session has expired', async () => {
      answerWith(failWith(401, { code: 'UNAUTHORIZED', message: 'A valid session is required' }));
      server.use(http.post(apiUrl('/auth/logout'), () => new HttpResponse(null, { status: 204 })));
      renderApp(REPORT_PATH);

      await screen.findByRole('heading', { name: 'Report an incident' });
      choose('Damaged');
      write('The box was crushed');
      send();

      expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'My orders' })).not.toBeInTheDocument();
      expect(loadDraft(ORDER_ID)).toEqual({ type: 'damaged', description: 'The box was crushed' });
    });
  });

  it('blocks a second send while the first one is on its way', async () => {
    answerWith(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));

      return incidentCreated();
    });
    renderForm();

    choose('Damaged');
    send();

    const button = screen.getByRole('button', { name: 'Send report' });

    expect(button).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Sending… this may take a moment.');

    fireEvent.click(button);

    expect(await screen.findByText(`/incidents/${INCIDENT_ID}`)).toBeInTheDocument();
    expect(bodies).toHaveLength(1);
  });

  it('ignores a second submit fired before the form is blocked', async () => {
    answerWith(incidentCreated);
    renderForm();

    choose('Damaged');

    const form = screen
      .getByRole('button', { name: 'Send report' })
      .closest('form') as HTMLFormElement;

    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(await screen.findByText(`/incidents/${INCIDENT_ID}`)).toBeInTheDocument();
    expect(bodies).toHaveLength(1);
  });

  it('does not clear the draft when the customer leaves before the answer', async () => {
    answerWith(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));

      return incidentCreated();
    });

    const { unmount } = renderForm();

    choose('Damaged');
    send();
    unmount();

    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(loadDraft(ORDER_ID)).toEqual({ type: 'damaged', description: '' });
  });

  describe('draft', () => {
    it('restores the draft when the page is opened again', () => {
      saveDraft(ORDER_ID, { type: 'damaged', description: 'The box was crushed' });
      renderForm();

      expect(screen.getByRole('radio', { name: 'Damaged' })).toBeChecked();
      expect(description()).toHaveValue('The box was crushed');
    });

    it('saves the draft while the customer fills the form', () => {
      renderForm();

      choose('Delayed');
      write('Two days late');

      expect(loadDraft(ORDER_ID)).toEqual({ type: 'delayed', description: 'Two days late' });
    });
  });

  it('renders in Spanish', () => {
    renderForm('es');

    expect(screen.getByRole('group', { name: '¿Qué ha pasado?' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Dañado' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar reporte' })).toBeInTheDocument();
  });

  describe('evidence upload', () => {
    const EVIDENCE_ID = '11111111-1111-4111-8111-111111111111';

    function attach(files: File[]) {
      const input = screen.getByLabelText('Choose from gallery');

      fireEvent.change(input, { target: { files } });
    }

    it('renders the evidence picker and suggests a photo for damaged items', () => {
      renderForm();

      expect(screen.getByRole('group', { name: 'Photos and videos' })).toBeInTheDocument();

      choose('Damaged');

      expect(
        screen.getByText('A photo of the problem helps us solve it faster.'),
      ).toBeInTheDocument();
    });

    it('creates the incident, uploads selected files with progress, shows slow notice, and navigates', async () => {
      answerWith(incidentCreated);
      const completed: string[] = [];

      server.use(
        http.post(`*/incidents/${INCIDENT_ID}/evidence/upload-url`, () =>
          HttpResponse.json(
            {
              evidenceId: EVIDENCE_ID,
              uploadUrl: 'https://storage.example/upload-1',
              expiresAt: '2026-11-27T14:00:00.000Z',
            },
            { status: 201 },
          ),
        ),
        http.post(`*/incidents/${INCIDENT_ID}/evidence/${EVIDENCE_ID}/complete`, () => {
          completed.push(EVIDENCE_ID);

          return new HttpResponse(null, { status: 204 });
        }),
      );

      let finishPut!: () => void;
      const putFile: PutFileFn = vi.fn(
        (_url, _file, _mimeType, onProgress) =>
          new Promise<void>((resolve) => {
            onProgress(45);
            finishPut = () => {
              onProgress(99);
              resolve();
            };
          }),
      );

      renderForm('en', { putFile, slowUploadNoticeMs: 10 });

      choose('Damaged');
      attach([new File(['photo'], 'box.jpg', { type: 'image/jpeg' })]);
      send();

      expect(await screen.findByText('Uploading (45%)')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Send report' })).toBeDisabled();
      expect(
        await screen.findByText(
          'The connection is slow. Keep this page open while your files finish uploading.',
        ),
      ).toBeInTheDocument();

      // Double submit is blocked while uploading
      fireEvent.submit(
        screen.getByRole('button', { name: 'Send report' }).closest('form') as HTMLFormElement,
      );
      expect(bodies).toHaveLength(1);

      finishPut();

      expect(await screen.findByText(`/incidents/${INCIDENT_ID}`)).toBeInTheDocument();
      expect(completed).toEqual([EVIDENCE_ID]);
      expect(putFile).toHaveBeenCalledOnce();
    });

    it('lets the customer continue to the created incident when a file upload fails', async () => {
      answerWith(incidentCreated);
      server.use(
        http.post(`*/incidents/${INCIDENT_ID}/evidence/upload-url`, () =>
          HttpResponse.json(
            {
              evidenceId: EVIDENCE_ID,
              uploadUrl: 'https://storage.example/upload-1',
              expiresAt: '2026-11-27T14:00:00.000Z',
            },
            { status: 201 },
          ),
        ),
      );

      const putFile: PutFileFn = vi.fn().mockRejectedValue(new Error('Storage 500'));

      renderForm('en', { putFile });

      choose('Damaged');
      attach([new File(['photo'], 'box.jpg', { type: 'image/jpeg' })]);
      send();

      expect(
        await screen.findByText(
          'Your incident was created, but 1 file could not be uploaded. You can retry or continue to your incident.',
        ),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Continue to incident' }));

      expect(await screen.findByText(`/incidents/${INCIDENT_ID}`)).toBeInTheDocument();
      expect(screen.getByText('failed:1')).toBeInTheDocument();
      expect(bodies).toHaveLength(1);
    });

    it('retries failed uploads from the uploader without creating the incident again', async () => {
      answerWith(incidentCreated);
      const completed: string[] = [];
      let urlCount = 0;

      server.use(
        http.post(`*/incidents/${INCIDENT_ID}/evidence/upload-url`, () => {
          urlCount += 1;

          return HttpResponse.json(
            {
              evidenceId: `11111111-1111-4111-8111-11111111111${String(urlCount)}`,
              uploadUrl: `https://storage.example/upload-${String(urlCount)}`,
              expiresAt: '2026-11-27T14:00:00.000Z',
            },
            { status: 201 },
          );
        }),
        http.post(`*/incidents/${INCIDENT_ID}/evidence/:evidenceId/complete`, ({ params }) => {
          completed.push(String(params.evidenceId));

          return new HttpResponse(null, { status: 204 });
        }),
      );

      const prepareFile: PrepareFileFn = vi.fn(
        async (file) => new File(['compressed'], file.name, { type: file.type }),
      );
      const putFile: PutFileFn = vi
        .fn()
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('Temporary network error'))
        .mockResolvedValueOnce(undefined);

      renderForm('en', { prepareFile, putFile });

      choose('Damaged');
      attach([
        new File(['ok-photo'], 'ok.jpg', { type: 'image/jpeg' }),
        new File(['flaky-photo'], 'flaky.jpg', { type: 'image/jpeg' }),
      ]);
      send();

      expect(
        await screen.findByText(
          'Your incident was created, but 1 file could not be uploaded. You can retry or continue to your incident.',
        ),
      ).toBeInTheDocument();
      expect(screen.getByText('Uploaded')).toBeInTheDocument();
      expect(screen.getByText('Could not upload')).toBeInTheDocument();
      expect(bodies).toHaveLength(1);
      expect(completed).toHaveLength(1);

      fireEvent.click(screen.getByRole('button', { name: 'Retry failed uploads' }));

      expect(await screen.findByText(`/incidents/${INCIDENT_ID}`)).toBeInTheDocument();
      expect(screen.queryByText(/failed:/)).not.toBeInTheDocument();
      expect(bodies).toHaveLength(1);
      expect(putFile).toHaveBeenCalledTimes(3);
      expect(prepareFile).toHaveBeenCalledTimes(2);
      expect(completed).toHaveLength(2);
    });

    it('supports retrying a single failed file individually without recreating the incident', async () => {
      answerWith(incidentCreated);
      let urlCount = 0;

      server.use(
        http.post(`*/incidents/${INCIDENT_ID}/evidence/upload-url`, () => {
          urlCount += 1;

          return HttpResponse.json(
            {
              evidenceId: `22222222-2222-4222-8222-22222222222${String(urlCount)}`,
              uploadUrl: `https://storage.example/upload-${String(urlCount)}`,
              expiresAt: '2026-11-27T14:00:00.000Z',
            },
            { status: 201 },
          );
        }),
        http.post(
          `*/incidents/${INCIDENT_ID}/evidence/:evidenceId/complete`,
          () => new HttpResponse(null, { status: 204 }),
        ),
      );

      const putFile: PutFileFn = vi
        .fn()
        .mockRejectedValueOnce(new Error('Drop 1'))
        .mockRejectedValueOnce(new Error('Drop 2'))
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce(undefined);

      renderForm('en', { putFile });

      choose('Damaged');
      attach([
        new File(['a'], 'first.jpg', { type: 'image/jpeg' }),
        new File(['b'], 'second.jpg', { type: 'image/jpeg' }),
      ]);
      send();

      expect(
        await screen.findByText(
          'Your incident was created, but 2 files could not be uploaded. You can retry or continue to your incident.',
        ),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Retry first.jpg' }));

      expect(
        await screen.findByText(
          'Your incident was created, but 1 file could not be uploaded. You can retry or continue to your incident.',
        ),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Retry second.jpg' }));

      expect(await screen.findByText(`/incidents/${INCIDENT_ID}`)).toBeInTheDocument();
      expect(bodies).toHaveLength(1);
    });

    it('cancels in-flight uploads if the customer leaves the page', async () => {
      answerWith(incidentCreated);
      server.use(
        http.post(`*/incidents/${INCIDENT_ID}/evidence/upload-url`, () =>
          HttpResponse.json(
            {
              evidenceId: EVIDENCE_ID,
              uploadUrl: 'https://storage.example/upload-1',
              expiresAt: '2026-11-27T14:00:00.000Z',
            },
            { status: 201 },
          ),
        ),
      );

      let aborted = false;
      const putFile: PutFileFn = vi.fn(
        (_url, _file, _mimeType, _onProgress, signal) =>
          new Promise<void>((_resolve, reject) => {
            signal?.addEventListener('abort', () => {
              aborted = true;
              reject(new DOMException('Aborted', 'AbortError'));
            });
          }),
      );

      const { unmount } = renderForm('en', { putFile });

      choose('Damaged');
      attach([new File(['photo'], 'box.jpg', { type: 'image/jpeg' })]);
      send();

      await waitFor(() => expect(putFile).toHaveBeenCalledOnce());
      unmount();

      expect(aborted).toBe(true);
    });

    it('sends the customer to login when the session expires (401) during evidence upload', async () => {
      answerWith(incidentCreated);
      server.use(
        http.post(
          apiUrl(`/incidents/${INCIDENT_ID}/evidence/upload-url`),
          failWith(401, { code: 'UNAUTHORIZED', message: 'Expired' }),
        ),
        http.post(apiUrl('/auth/logout'), () => new HttpResponse(null, { status: 204 })),
      );

      renderApp(REPORT_PATH);

      await screen.findByRole('heading', { name: 'Report an incident' });
      choose('Damaged');
      attach([new File(['photo'], 'box.jpg', { type: 'image/jpeg' })]);
      send();

      expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    });
  });
});
