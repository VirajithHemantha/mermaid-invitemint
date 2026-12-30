import { useEffect, useMemo, useRef, useState } from 'react';
import { OceanAudio } from './audio';
import { guestName, type Config } from './config';
import { burst, gsap, reduced, ScrollTrigger } from './motion';
import { painted, preloadRest } from './preload';
import { Art } from './components/Art';
import { Journey } from './components/Journey';
import { Opening } from './components/Opening';
import { Rsvp } from './components/Rsvp';
import { Countdown, Details, Footer, Hero, Invitation, Venue } from './components/Sections';
import { Stage } from './components/Stage';

export default function App({ c }: { c: Config }) {
  const [phase, setPhase] = useState<'closed' | 'revealed' | 'open'>('closed');
  const [music, setMusic] = useState(false);
  const audio = useMemo(() => new OceanAudio(c.music.file, c.music.volume), [c]);
  const main = useRef<HTMLElement>(null);
  const guest = guestName(c);

  useEffect(() => {
    history.scrollRestoration = 'manual'; scrollTo(0, 0);
    if (c.baby.name) document.title = `${c.baby.name} Is Turning ONE!`;
  }, [c]);

  useEffect(() => { painted('.opening img', 8000).then(preloadRest); }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('locked', phase !== 'open');
    if (phase === 'revealed' && !reduced) {
      const q = gsap.utils.selector(main);
      gsap.timeline()
        .fromTo('.stage', { scale: 1.16 }, { scale: 1, duration: 4.6, ease: 'power3.out', clearProps: 'all' }, 0)
        .from(q('.hero-pic .frame'), { autoAlpha: 0, scale: 0.6, y: 60, duration: 1.7, ease: 'back.out(1.25)', clearProps: 'all' }, 0)
        .from(q('.hero-line'), { autoAlpha: 0, y: -24, duration: 1.2, ease: 'power2.out', clearProps: 'all' }, 3.4)
        .from(q('.hero-one'), { autoAlpha: 0, scale: 0.2, rotation: 24, transformOrigin: '50% 100%', duration: 1.4, ease: 'elastic.out(1, .65)', clearProps: 'all' }, 3.7)
        .from(q('.hero h1'), { autoAlpha: 0, scale: 0.7, y: 30, duration: 1.2, ease: 'back.out(1.5)', clearProps: 'all' }, 3.6)
        .from(q('.turning, .hero-date'), { autoAlpha: 0, y: 26, duration: 1, stagger: 0.22, ease: 'power2.out', clearProps: 'all' }, 4)
        .from(q('.hero-sea'), { autoAlpha: 0, duration: 1.4, clearProps: 'all' }, 3.2);
    }
    if (phase === 'open') { main.current?.focus({ preventScroll: true }); ScrollTrigger.refresh(); }
  }, [phase]);

  // a few bubbles wherever the water is touched
  useEffect(() => {
    if (phase !== 'open') return;
    const tap = (e: MouseEvent) => { if (!(e.target as Element).closest('button, a, input, textarea, label, dialog')) burst(e.clientX, e.clientY, { bubbles: 7, dust: 5, power: 0.5, spread: 12 }); };
    addEventListener('click', tap);
    return () => removeEventListener('click', tap);
  }, [phase]);

  const toggle = () => { if (audio.on) audio.stop(); else audio.start(); setMusic(audio.on); };

  return (
    <>
      <Stage open={phase !== 'closed'} />
      <main ref={main} tabIndex={-1} inert={phase !== 'open'}>
        <Hero c={c} />
        <Invitation guest={guest.name} />
        <Journey c={c} />
        <Countdown c={c} />
        <Details c={c} />
        <Venue c={c} />
        <Rsvp c={c} guest={guest.personal ? guest.name : ''} chime={() => audio.chime()} />
        <Footer c={c} />
      </main>
      {phase !== 'open' && <Opening name={c.baby.name} onTap={() => { audio.start(); setMusic(true); }} onReveal={() => setPhase('revealed')} onDone={() => setPhase('open')} chime={(...a) => audio.chime(...a)} />}
      {phase === 'open' && (
        <button className={`music ${music ? 'playing' : ''}`} onClick={toggle} aria-pressed={music} aria-label={music ? 'Turn music off' : 'Turn music on'}>
          <Art n="shell1" eager />
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /><circle cx="6.500" cy="18" r="3" fill="currentColor" /><circle cx="16.500" cy="16" r="3" fill="currentColor" />{!music && <path d="M3 3l18 18" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" />}</svg>
        </button>
      )}
    </>
  );
}
