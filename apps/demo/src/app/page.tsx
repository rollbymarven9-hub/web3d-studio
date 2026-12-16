import { Commission } from '@/components/sections/Commission';
import { Manifesto } from '@/components/sections/Manifesto';
import { Process } from '@/components/sections/Process';
import { Specs } from '@/components/sections/Specs';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { StoryHero } from '@/components/story/StoryHero';

export default function HomePage() {
  return (
    <>
      <Header />
      <main id="contenido" tabIndex={-1}>
        <StoryHero />
        <Manifesto />
        <Specs />
        <Process />
        <Commission />
      </main>
      <Footer />
    </>
  );
}
