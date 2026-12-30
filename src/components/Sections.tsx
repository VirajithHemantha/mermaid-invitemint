import { useEffect, useRef, useState, type ReactNode } from 'react';
import { calendarLinks, eventInfo, mapsLink, type Config } from '../config';
import { gsap, reduced, useSeen } from '../motion';
import { Art, Crab, Float, follow, Frame, Reef, Roam, ShellMermaid, Swimmer, type Puppet } from './Art';

type P = { c: Config };

/** Shows the real value, or a clearly marked gap while a detail is still missing. */
const Val = ({ v, gap }: { v: string; gap: string }) => (v ? <>{v}</> : <span className="gap">[{gap}]</span>);

/** The name in moving mother-of-pearl. */
const PearlName = ({ c }: P) => { const n = c.baby.name || "[Baby's Name]"; return <span className="pearl-name" data-t={n}><span>{n}</span></span>; };

export function Hero({ c, live }: P & { live: boolean }) {
  const e = eventInfo(c), ref = useSeen<HTMLElement>(0);
  return (
    <section id="hero" className="hero" ref={ref}>
      <p className="hero-line">Under the Sea, Full of Magic</p>
      <div className="hero-pic">
        <Frame n="portrait" src={c.baby.photo} focus={c.baby.photoFocus} alt={c.baby.name || 'The birthday baby'} empty="Baby's photo" eager />
        <Art n="one" eager className="hero-one" />
        <Art n="goldstars" eager className="hero-stars" />
      </div>
      <h1><PearlName c={c} /></h1>
      <p className="turning">Our Little Mermaid<br />Is Turning ONE!</p>
      <p className="hero-date"><Val v={e.dayText} gap="Birthday Date" /></p>
      {live && <div className="hero-sea">
        <Roam who="mermaid" size={84} zone={[12, 17.5, 8, 2]} eager />
        <Roam who="mermaid" size={74} zone={[26, 95.5, 42, 0.5]} speed={0.85} eager />
        <Roam who="f6" size={40} zone={[80, 14, 14, 4]} speed={1.2} eager />
        <Roam who="f5" size={36} zone={[5, 70, 5, 14]} speed={1.1} eager />
        <Roam who="f8" size={32} zone={[86, 76, 8, 10]} speed={1.4} eager />
      </div>}
    </section>
  );
}

export function Invitation({ guest }: { guest: string }) {
  const ref = useSeen<HTMLDivElement>(0.2);
  return (
    <section id="invitation" className="sec">
      <Reef side="l" extra="coral2" style={{ top: 0 }} /><Reef side="r" weed={false} style={{ top: 0 }} />
      <div ref={ref} className="letter">
        <div className="letter-bob">
          <Art n="letter" className="letter-art" />
          <div className="letter-text">
            <h2 className={guest.length > 14 ? 'long' : ''}>Dear {guest},</h2>
            <p>A little splash of happiness,<br />A little sparkle from the sea,<br />Our precious little mermaid<br />Is turning ONE, you see!</p>
            <p>Join us for a magical celebration<br />Filled with love, laughter<br />And ocean treasures.</p>
          </div>
        </div>
      </div>
      <ShellMermaid size="clamp(132px, 38vw, 220px)" style={{ marginTop: 'clamp(-34px, -7vw, -20px)' }} tour={[[48, 88], [10, 80], [5, 48], [7, 12], [50, 4], [93, 12], [95, 48]]} />
      <Float n="j6" size="clamp(66px, 18vw, 110px)" slow={8} style={{ left: '14%', bottom: '5%' }} />
    </section>
  );
}

const UNITS = ['Days', 'Hours', 'Minutes', 'Seconds'];

export function Countdown({ c }: P) {
  const ref = useSeen<HTMLDivElement>(0.3);
  const { target } = eventInfo(c);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    let id = 0;
    const tick = () => { setNow(Date.now()); id = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5); };
    tick();
    return () => clearTimeout(id);
  }, []);
  const left = target ? Math.max(0, Math.floor((target.getTime() - now) / 1000)) : null;
  const two = (n: number) => String(n).padStart(2, '0');
  const vals = left === null ? ['–', '–', '–', '–'] : [two(Math.floor(left / 86400)), two(Math.floor(left / 3600) % 24), two(Math.floor(left / 60) % 60), two(left % 60)];
  return (
    <section id="countdown" className="sec">
      <Reef side="l" weed={false} style={{ top: 0 }} /><Reef side="r" extra="sprig" style={{ top: 0 }} />
      <div ref={ref} className="count rv">
        <h2>{left === 0 ? 'The Ocean Magic Is Here!' : 'The Ocean Magic Begins In…'}</h2>
        <div className="shells" role="timer" aria-label={left === null ? 'Birthday date to be announced' : `${vals[0]} days, ${vals[1]} hours, ${vals[2]} minutes to go`}>
          {UNITS.map((u, i) => (
            <div key={u} className="cs" style={{ animationDelay: `${-i * 1.1}s` }}>
              <Art n="count-shell" />
              <span className="cs-pearl"><i style={{ animationDelay: `${-i * 1.7}s` }} /><b className={vals[i].length > 2 ? 'long' : ''}><span key={vals[i]}>{vals[i]}</span></b></span>
              <span className="cs-unit">{u}</span>
            </div>
          ))}
          <span className="cs-bubbles" aria-hidden="true">{[6, 27, 49, 72, 94].map((x, i) => <i key={x} style={{ left: `${x}%`, width: 9 + (i * 7) % 12, animationDelay: `${-i * 1.4}s`, animationDuration: `${5 + (i % 3)}s` }} />)}</span>
        </div>
      </div>
      <Float n="horse2" size="clamp(58px, 16vw, 104px)" slow={6.5} rise={12} style={{ left: '7%', bottom: 0 }} />
      <Float n="octo1" size="clamp(78px, 22vw, 140px)" slow={8} rise={10} style={{ right: '8%', bottom: '-6px' }} />
    </section>
  );
}

/** A pearl with a gold line drawing inside: the calendar wears a shell, the clock has a tail for a hand, the pin holds a starfish. */
const Icon = ({ k }: { k: 'date' | 'time' | 'place' }) => (
  <span className="icon" aria-hidden="true"><Art n="shell1" /><span className="ic-pearl"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    {k === 'date' && <><path d="M9 18c0-5 2-7 7-7h16c5 0 7 2 7 7v14c0 5-2 7-7 7H16c-5 0-7-2-7-7z" /><path d="M17 7v7M31 7v7M9.500 20h29" /><path d="M24 35c-6 0-8-5-7-8 2 0 3 .5 4 1.500 0-2 1-3.500 3-4 2 .5 3 2 3 4 1-1 2-1.500 4-1.500 1 3-1 8-7 8zM24 35v-6" strokeWidth="2" /></>}
    {k === 'time' && <><circle cx="24" cy="24" r="16.500" /><path d="M24 24l7 5" /><path d="M24 24c0-4-.5-6-1-8" /><path d="M23 16c-3 0-5-2-5-4.500 2.500 0 4 .8 5 2 .8-1.500 2.300-2.500 5-2.700 0 3-2 5.200-5 5.200z" fill="currentColor" strokeWidth="1" /><path d="M24 40.500v-2M40.500 24h-2M7.500 24h2" /></>}
    {k === 'place' && <><path d="M24 42c-8-9-13-15-13-22a13 13 0 0 1 26 0c0 7-5 13-13 22z" /><path d="M24 12.500l2.300 4.900 5.300.6-3.900 3.700 1 5.300-4.700-2.600-4.700 2.600 1-5.300-3.900-3.700 5.300-.6z" fill="currentColor" strokeWidth="1.500" /></>}
  </svg></span></span>
);

const Fact = ({ k, label, children }: { k: 'date' | 'time' | 'place'; label: string; children: ReactNode }) => (
  <div className="fact"><Icon k={k} /><dt>{label}</dt><dd>{children}</dd></div>
);

export function Details({ c }: P) {
  const ref = useSeen<HTMLDivElement>(0.15), box = useRef<HTMLDivElement>(null);
  const e = eventInfo(c), cal = calendarLinks(c);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const out = (ev: Event) => { if (ev instanceof KeyboardEvent ? ev.key === 'Escape' : !box.current?.contains(ev.target as Node)) setMenu(false); };
    addEventListener('pointerdown', out); addEventListener('keydown', out);
    return () => { removeEventListener('pointerdown', out); removeEventListener('keydown', out); };
  }, [menu]);
  const ics = () => {
    const url = URL.createObjectURL(new Blob([cal!.ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'first-birthday.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000); setMenu(false);
  };
  return (
    <section id="details" className="sec">
      <div ref={ref} className="party">
        <div className="cake">
          <Art n="swirl2" className="cake-swirl" />
          <Art n="coral2" className="ck a sway" /><Art n="coral3" className="ck b sway s2" />
          <Art n="cake" className="cake-img" />
          <Art n="reef_l" className="ck c sway s2" /><Art n="reef_r" className="ck d sway" />
          <Art n="goldstars" className="cake-stars" /><Art n="goldstars" className="cake-stars two" />
          <Roam who="f7" size={48} zone={[5, 14, 10, 24]} /><Roam who="f3" size={42} zone={[84, 26, 10, 22]} speed={0.8} />
        </div>
        <div className="mist">
          <h2>Join the Celebration</h2>
          <dl>
            <Fact k="date" label="Date"><Val v={e.dateText} gap="Birthday Date" /></Fact>
            <Fact k="time" label="Time"><Val v={e.timeText} gap="Celebration Time" /></Fact>
            <Fact k="place" label="Venue"><Val v={[c.venue.name, c.venue.address.split(/[,\n]/)[0]].filter(Boolean).join(', ')} gap="Venue" /></Fact>
          </dl>
          <div className="cal" ref={box}>
            <button className="btn" disabled={!cal} aria-expanded={menu} onClick={() => setMenu(!menu)}><i className="btn-pearl" />Add to Calendar</button>
            {menu && cal && (
              <div className="cal-menu">
                <a href={cal.google} target="_blank" rel="noopener noreferrer" onClick={() => setMenu(false)}>Google Calendar</a>
                <button onClick={ics}>Apple or Outlook</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Venue({ c }: P) {
  const ref = useSeen<HTMLDivElement>(0.1), scene = useRef<HTMLDivElement>(null), mer = useRef<HTMLDivElement>(null), api = useRef<Puppet>(null);
  const link = mapsLink(c);
  // She swims up to the palace door as the section arrives, then waits there, waving.
  useEffect(() => {
    if (reduced) { api.current?.pose('wave'); return; }
    const box = scene.current!, m = mer.current!, steer = follow(m, api);
    const ctx = gsap.context(() => {
      const w = () => box.clientWidth, h = () => box.clientHeight;
      gsap.timeline({ scrollTrigger: { trigger: box, start: 'top 62%', once: true } })
        .set(m, { autoAlpha: 1 })
        .fromTo(m, { x: () => w() * 1.05, y: () => h() * 0.1, scale: 1.25 }, { motionPath: { path: [{ x: w() * 0.62, y: h() * 0.02 }, { x: w() * 0.06, y: h() * 0.3 }, { x: w() * 0.14, y: h() * 0.72 }, { x: w() * 0.36, y: h() * 0.76 }], curviness: 1.2 }, scale: 0.85, duration: 7, ease: 'sine.inOut', onUpdate: steer })
        .call(() => { api.current?.pose('wave'); (m.querySelector('.tilt') as HTMLElement).style.rotate = '0deg'; })
        .to(m, { y: '+=9', duration: 2.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      ScrollPause(box);
    }, box);
    return () => ctx.revert();
  }, []);
  return (
    <section id="venue" className="sec">
      <div ref={ref} className="venue">
        <h2 className="rv-in">The Palace Beneath the Waves</h2>
        <div className="palace" ref={scene}>
          <Art n="palace" className="palace-art" />
          <span className="rise" aria-hidden="true">{[10, 19, 34, 68, 82, 91].map((x, i) => <i key={x} style={{ left: `${x}%`, width: 8 + (i * 5) % 13, animationDelay: `${-i * 1.3}s`, animationDuration: `${5 + (i % 3) * 1.2}s` }} />)}</span>
          <Roam who="f2" size={42} zone={[10, 12, 24, 16]} speed={0.9} /><Roam who="f4" size={38} zone={[68, 10, 24, 18]} speed={1.1} /><Roam who="f1" size={32} zone={[72, 40, 20, 14]} speed={0.8} />
          <Crab n="crab1" size={58} from={56} to={78} bottom="-2%" />
          <div ref={mer} className="v-mer"><Swimmer who="mermaid" first="left" api={api} /></div>
        </div>
        <div className="mist v-info">
          <div className="v-photo"><Frame n="frame2" src={c.venue.photo} focus={c.venue.photoFocus} alt={c.venue.name} empty="Venue photo to come" friend="t-hello" /></div>
          <p className="v-name"><Val v={c.venue.name} gap="Venue Name" /></p>
          <p className="v-addr"><Val v={c.venue.address} gap="Venue Address" /></p>
          {link ? <a className="btn" href={link} target="_blank" rel="noopener noreferrer"><i className="btn-pearl" />Get Directions</a> : <button className="btn" disabled>Get Directions</button>}
        </div>
      </div>
    </section>
  );
}

/** Pauses the endless hover inside `box` while it is off screen. */
function ScrollPause(box: Element) {
  const io = new IntersectionObserver(([e]) => { const t = gsap.getTweensOf(box.querySelector('.v-mer')).filter((x) => x.repeat() === -1); t.forEach((x) => x.paused(!e.isIntersecting)); });
  io.observe(box);
  return () => io.disconnect();
}

export function Footer({ c }: P) {
  const ref = useSeen<HTMLDivElement>(0.15);
  return (
    <footer id="footer">
      <Reef side="l" extra="coral2" style={{ top: 0 }} /><Reef side="r" extra="coral4" style={{ top: 0 }} />
      <div ref={ref} className="foot">
        <div className="mist">
          <p className="foot-thanks">Thank You for Being Part of Our Little Mermaid's Magical Day!</p>
          <p className="foot-name"><PearlName c={c} /></p>
          <p className="foot-love">With Lots of Love</p>
        </div>
        <div className="sleep">
          <span className="sleep-glow" /><Art n="sleeping" className="sleep-art" />
          <span className="zz" aria-hidden="true"><i /><i /><i /></span>
        </div>
        <Float n="j4" size="clamp(56px, 15vw, 100px)" slow={9} rise={20} style={{ left: '5%', top: '48%' }} />
        <Float n="j2" size="clamp(48px, 13vw, 88px)" slow={11} rise={24} style={{ right: '5%', top: '44%' }} />
        <Crab n="crab2" size={64} from={4} to={78} bottom="6px" />
      </div>
      <p className="credit">Want a beautiful wedding website like this? Create yours with <a href="https://wa.me/94707819074" target="_blank" rel="noopener noreferrer">invitemint</a></p>
    </footer>
  );
}
