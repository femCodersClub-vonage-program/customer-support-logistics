import { isDriverReplyReason } from './mediation';

import type { DriverReplyReason } from './mediation';
import type { IncidentEvent, IncidentStatus } from '@csl/shared-types';

export type IncidentTimelineKey =
  | `status.${IncidentStatus}`
  | 'timeline.events.created'
  | 'timeline.events.evidence_uploaded'
  | 'timeline.events.assigned'
  | 'timeline.events.driver_notification_resent'
  | 'timeline.events.driver_replied'
  | 'timeline.events.driver_joined'
  | 'timeline.events.driver_unreachable'
  | 'timeline.events.participant_removed'
  | 'timeline.events.participant_removed_driver'
  | 'timeline.events.participant_removed_customer'
  | 'timeline.events.mediation_call_ended'
  | 'timeline.events.mediation_reopened'
  | 'timeline.reasons.follow_up_needed';

export type DriverReplyKey = `driverReply.${DriverReplyReason}`;

interface TimelineTranslators {
  t: (key: IncidentTimelineKey) => string;
  tSummary: (key: DriverReplyKey) => string;
}

const FOLLOW_UP_PREFIX = 'follow_up_needed';
const DRIVER_UNREACHABLE_REASON = 'no_answer_after_retries';

function formatStructuredReason(
  event: IncidentEvent,
  { t, tSummary }: TimelineTranslators,
): string | null {
  const reason = event.reason?.trim() ?? '';

  if (reason === '') {
    return null;
  }

  if (event.actor === 'driver' && isDriverReplyReason(reason)) {
    return tSummary(`driverReply.${reason}`);
  }

  if (reason === FOLLOW_UP_PREFIX) {
    return t('timeline.reasons.follow_up_needed');
  }

  if (reason.startsWith(`${FOLLOW_UP_PREFIX}:`)) {
    const note = reason.slice(FOLLOW_UP_PREFIX.length + 1).trim();

    return note === ''
      ? t('timeline.reasons.follow_up_needed')
      : `${t('timeline.reasons.follow_up_needed')}: ${note}`;
  }

  return reason;
}

function assertNever(value: never): never {
  throw new Error(`Unhandled incident event kind: ${String(value)}`);
}

export function formatIncidentEventDescription(
  event: IncidentEvent,
  translators: TimelineTranslators,
): string {
  const { t, tSummary } = translators;

  switch (event.kind) {
    case 'status_changed': {
      const base =
        event.fromStatus === null
          ? t('timeline.events.created')
          : `${t(`status.${event.fromStatus}`)} → ${t(`status.${event.toStatus}`)}`;
      const reason = formatStructuredReason(event, translators);

      return reason === null ? base : `${base} — ${reason}`;
    }

    case 'evidence_uploaded':
      return t('timeline.events.evidence_uploaded');

    case 'assigned':
      return t('timeline.events.assigned');

    case 'driver_notification_resent':
      return t('timeline.events.driver_notification_resent');

    case 'driver_replied': {
      if (isDriverReplyReason(event.reason)) {
        return tSummary(`driverReply.${event.reason}`);
      }

      const reason = event.reason?.trim() ?? '';

      return reason === ''
        ? t('timeline.events.driver_replied')
        : `${t('timeline.events.driver_replied')} — ${reason}`;
    }

    case 'driver_joined':
      return t('timeline.events.driver_joined');

    case 'driver_unreachable': {
      const reason = event.reason?.trim() ?? '';

      if (reason === '' || reason === DRIVER_UNREACHABLE_REASON) {
        return t('timeline.events.driver_unreachable');
      }

      return `${t('timeline.events.driver_unreachable')} — ${reason}`;
    }

    case 'participant_removed': {
      if (event.reason === 'driver') {
        return t('timeline.events.participant_removed_driver');
      }

      if (event.reason === 'customer') {
        return t('timeline.events.participant_removed_customer');
      }

      return t('timeline.events.participant_removed');
    }

    case 'mediation_call_ended':
      return t('timeline.events.mediation_call_ended');

    case 'mediation_reopened':
      return t('timeline.events.mediation_reopened');

    default:
      return assertNever(event.kind);
  }
}
