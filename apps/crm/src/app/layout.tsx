import { Space_Grotesk } from 'next/font/google';
import { cookies } from 'next/headers';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';

import { AppShell } from '../components/AppShell';
import { EventsProvider } from '../lib/events/EventsProvider';
import { SESSION_COOKIE } from '../lib/session';
import '@csl/design-tokens';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('metadata');

  return {
    title: t('title'),
    description: t('description'),
  };
}

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const locale = await getLocale();
  const signedIn = (await cookies()).has(SESSION_COOKIE);

  return (
    <html lang={locale} className={spaceGrotesk.variable}>
      <body>
        <NextIntlClientProvider>
          {signedIn ? (
            <EventsProvider>
              <AppShell>{children}</AppShell>
            </EventsProvider>
          ) : (
            children
          )}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
