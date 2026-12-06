import { DemoVideo } from './components/DemoVideo.tsx';
import { Footer } from './components/Footer.tsx';
import { Hero } from './components/Hero.tsx';
import { HowItWorks } from './components/HowItWorks.tsx';
import { InstallPwaGuide } from './components/InstallPwaGuide.tsx';
import { Navbar } from './components/Navbar.tsx';
import { TeamSection } from './components/TeamSection.tsx';

export function App() {
  return (
    <div className="landing">
      <Navbar />
      <main>
        <Hero />
        <HowItWorks />
        <DemoVideo />
        <InstallPwaGuide />
        <TeamSection />
      </main>
      <Footer />
    </div>
  );
}
