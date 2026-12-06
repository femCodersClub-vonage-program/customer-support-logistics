import { useEffect, useState } from 'react';

import { DemoVideo } from './components/DemoVideo.tsx';
import { Footer } from './components/Footer.tsx';
import { Hero } from './components/Hero.tsx';
import { HowItWorks } from './components/HowItWorks.tsx';
import { InstallPwaGuide } from './components/InstallPwaGuide.tsx';
import { Navbar } from './components/Navbar.tsx';
import { TeamSection } from './components/TeamSection.tsx';
import { MESSAGES, resolveInitialLocale, saveLocale } from './i18n.ts';

import type { Locale } from './i18n.ts';

export function App() {
  const [locale, setLocale] = useState<Locale>(resolveInitialLocale);
  const messages = MESSAGES[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = messages.documentTitle;
    saveLocale(locale);
  }, [locale, messages.documentTitle]);

  return (
    <div className="landing">
      <Navbar locale={locale} onLocaleChange={setLocale} messages={messages.nav} />
      <main>
        <Hero messages={messages.hero} />
        <HowItWorks messages={messages.howItWorks} />
        <DemoVideo messages={messages.demo} />
        <InstallPwaGuide messages={messages.install} />
        <TeamSection messages={messages.team} />
      </main>
      <Footer messages={messages.footer} />
    </div>
  );
}
