import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { burst, clamp, gsap, rand, reduced } from '../motion';
import { art } from '../art';
import { painted } from '../preload';
import { Art, Float, Roam, Swimmer, type Puppet } from './Art';
import { Light } from './Light';
import { Drift, Scene } from './Stage';

type Chime = (notes?: number[], gap?: number, delay?: number) => void;
const depth = (d: number, z: number) => ({ '--d': d, zIndex: z }) as CSSProperties;
/** Radius of the portal ring's opening, as a share of the ring picture's width. */
const RING = 0.372;

const Line = ({ c, t }: { c: string; t: string }) => <span className={`tl ${c}`}><span data-t={t}>{t}</span></span>;

export function Opening({ name, onTap, onReveal, onDone, chime }: { name: string; onTap: () => void; onReveal: () => void; onDone: () => void; chime: Chime }) {
  const root = useRef<HTMLDivElement>(null), her = useRef<Puppet>(null), label = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline>(null), intro = useRef<gsap.core.Timeline>(null), idle = useRef<gsap.core.Timeline>(null);
  const orbit = useRef({ r: 1, speed: 0.3 });
  const [tapped, setTapped] = useState(false);
  const letters = name || 'Little Mermaid';

  // The name always fits inside the pearl, however long it is.
  useLayoutEffect(() => {
    const fit = () => {
      const el = label.current; if (!el) return;
      el.style.fontSize = '60px';
      el.style.fontSize = `${Math.min(86, (60 * 224) / Math.max(...[...el.children].map((w) => (w as HTMLElement).offsetWidth)), (60 * 170) / el.offsetHeight)}px`;
    };
    fit(); document.fonts.ready.then(fit);
  }, []);

  // Arrival: out of the light, into the kingdom; the princess swims in and finds the shell.
  useEffect(() => {
    if (reduced) return;
    const el = root.current!; let gone = false;
    const ctx = gsap.context(() => { gsap.set('.o-veil', { autoAlpha: 1 }); }, el);
    const start = () => {
      if (gone || tl.current) return; // already tapped: the opening is playing
      ctx.add(() => {
        const vw = innerWidth, vh = innerHeight, s = el.querySelector('.shell')!.getBoundingClientRect();
        const tx = Math.max(vw * 0.29, s.left - s.width * 0.02 + 30), ty = s.top + s.height * 0.05, m = '.o-mer';
        let n = 0;
        const trail = () => { if (++n % 7) return; const b = el.querySelector('.o-mer')!.getBoundingClientRect(); burst(b.left + b.width * 0.12, b.top + b.height * 0.5, { dust: 1, bubbles: n % 35 ? 0 : 1, power: 0.1, spread: 9 }); };
        gsap.set(m, { xPercent: -50, yPercent: -50, x: -vw * 0.4, y: ty - vh * 0.1 });
        intro.current = gsap.timeline()
          .to('.o-veil', { autoAlpha: 0, duration: 1.7, ease: 'sine.out' }, 0)
          .fromTo('.o-scene', { scale: 1.28, yPercent: 7 }, { scale: 1, yPercent: 0, duration: 4.4, ease: 'power2.out' }, 0)
          .from('.o-arch', { yPercent: -38, autoAlpha: 0, duration: 2.6, ease: 'power3.out' }, 0.35)
          .from('.o-coral.l', { x: -vw * 0.22, autoAlpha: 0, duration: 2.6, ease: 'power3.out' }, 0.4)
          .from('.o-coral.r', { x: vw * 0.22, autoAlpha: 0, duration: 2.6, ease: 'power3.out' }, 0.4)
          .from('.shell-spot', { y: vh * 0.1, autoAlpha: 0, duration: 2.4, ease: 'power3.out' }, 0.7)
          .from('.tl', { autoAlpha: 0, y: 20, duration: 1.7, stagger: 0.4, ease: 'power2.out' }, 1)
          .from('.t-orn', { autoAlpha: 0, scale: 0.4, duration: 1.3, ease: 'power2.out' }, 2.3)
          .from('.o-label', { autoAlpha: 0, y: 18, duration: 1.4, ease: 'power2.out' }, 2.2)
          .from('.orb', { opacity: 0, duration: 1.2, stagger: 0.08 }, 2.2)
          .set(m, { autoAlpha: 1 }, 1.5)
          .to(m, { motionPath: { path: `M${-vw * 0.4},${ty - vh * 0.1} C${-vw * 0.02},${ty - vh * 0.17} ${tx + vw * 0.12},${ty - vh * 0.09} ${tx},${ty}` }, duration: 4.2, ease: 'sine.out', onUpdate: trail }, 1.5)
          .fromTo(m, { rotation: -9 }, { rotation: 11, duration: 4.2, ease: 'sine.inOut' }, 1.5)
          .call(() => {
            // beside the shell: gaze at it, drift, point it out to the guest, glide closer and back
            her.current?.pose('curious');
            idle.current = gsap.timeline({ repeat: -1 })
              .to(m, { y: ty - 9, rotation: 7, duration: 2.6, ease: 'sine.inOut' }, 0).to(m, { y: ty + 3, rotation: 12, duration: 2.4, ease: 'sine.inOut' }, 2.6)
              .call(() => her.current?.pose('point'), [], 5).to(m, { rotation: 25, y: ty - 5, duration: 1.3, ease: 'sine.inOut' }, 5).to(m, { rotation: 20, duration: 1.7, ease: 'sine.inOut' }, 6.3)
              .call(() => her.current?.pose('right'), [], 8)
              .to(m, { motionPath: { path: `M${tx},${ty - 5} C${tx + vw * 0.05},${ty - vh * 0.05} ${tx + vw * 0.17},${ty - vh * 0.05} ${tx + vw * 0.15},${ty - vh * 0.015}` }, rotation: 13, duration: 3.4, ease: 'sine.inOut', onUpdate: trail }, 8)
              .call(() => her.current?.pose('curious'), [], 11.6)
              .to(m, { motionPath: { path: `M${tx + vw * 0.15},${ty - vh * 0.015} C${tx + vw * 0.13},${ty + vh * 0.012} ${tx + vw * 0.04},${ty + vh * 0.012} ${tx},${ty}` }, rotation: 11, duration: 3.8, ease: 'sine.inOut' }, 12);
          });
      });
    };
    // wait for the pictures that open the scene, but never keep a slow connection waiting for long
    const imgs = [...el.querySelectorAll<HTMLImageElement>('.o-arch img, .k-closed, .o-label img')].map((i) => i.decode().catch(() => {}));
    const bg = new Image(); bg.src = art('kingdom');
    const slow = new Promise((r) => setTimeout(r, 3000));
    Promise.race([Promise.all([...imgs, bg.decode().catch(() => {}), document.fonts.ready]), slow]).then(start);
    return () => { gone = true; idle.current?.kill(); tl.current?.kill(); ctx.revert(); };
  }, []);

  // A few sparks circle the shell, and now and then it breathes out small bubbles.
  useEffect(() => {
    if (reduced) return;
    const orbs = [...root.current!.querySelectorAll<HTMLElement>('.orb')], spot = root.current!.querySelector<HTMLElement>('.shell-spot')!, shell = spot.querySelector('.shell')!;
    let a = 0, next = 6, W = spot.offsetWidth;
    const size = () => { W = spot.offsetWidth; };
    const spin = (t: number, ms: number) => {
      const o = orbit.current; a += Math.min(ms, 50) * 0.001 * o.speed;
      orbs.forEach((el, i) => {
        const p = a + (i / orbs.length) * Math.PI * 2, z = Math.sin(p), k = 1 + 0.1 * Math.sin(i * 2.4 + a * 1.7);
        el.style.transform = `translate(${W * (0.5 + Math.cos(p) * 0.56 * k * o.r)}px, ${W * (0.56 + z * 0.13 * o.r + Math.sin(i * 1.9 + a) * 0.07)}px) scale(${0.75 + z * 0.35})`;
        el.style.zIndex = z > 0 ? '3' : '0';
      });
      if (t > next && o.speed < 1) { next = t + rand(2.2, 4.5); const r = shell.getBoundingClientRect(); burst(r.left + r.width * rand(0.12, 0.88), r.top + r.height * 0.74, { bubbles: Math.round(rand(2, 4)), power: 0.12, spread: 10 }); }
    };
    gsap.ticker.add(spin); addEventListener('resize', size);
    return () => { gsap.ticker.remove(spin); removeEventListener('resize', size); };
  }, []);

  // Camera parallax: near layers answer the finger or pointer more than far ones.
  useEffect(() => {
    if (reduced) return;
    const el = root.current!, x = gsap.quickTo(el, '--px', { duration: 1.4, ease: 'power2.out' }), y = gsap.quickTo(el, '--py', { duration: 1.4, ease: 'power2.out' });
    const move = (e: PointerEvent) => { x((e.clientX / innerWidth) * 2 - 1); y((e.clientY / innerHeight) * 2 - 1); };
    const tilt = (e: DeviceOrientationEvent) => { if (e.gamma !== null && e.beta !== null) { x(clamp(-1, 1, e.gamma / 30)); y(clamp(-1, 1, (e.beta - 45) / 36)); } };
    addEventListener('pointermove', move); addEventListener('deviceorientation', tilt);
    return () => { removeEventListener('pointermove', move); removeEventListener('deviceorientation', tilt); };
  }, []);

  const open = () => {
    if (tapped) return;
    setTapped(true);
    onTap();
    const q = gsap.utils.selector(root);
    if (reduced) {
      onReveal(); chime();
      gsap.timeline({ onComplete: onDone }).to(q('.k-open'), { autoAlpha: 1, duration: 0.5 }).to(root.current, { opacity: 0, duration: 0.8 }, 1);
      return;
    }
    if (!intro.current) gsap.set(q('.o-veil'), { autoAlpha: 0 });
    const arriving = (intro.current?.progress() ?? 1) < 1;
    const m = q('.o-mer')[0] as HTMLElement, g = gsap.getProperty(m) as (k: string) => number, from = { x: +g('x'), y: +g('y'), rot: +g('rotation') };
    if (!intro.current) { from.x = -innerWidth * 0.3; from.y = innerHeight * 0.55; gsap.set(m, { xPercent: -50, yPercent: -50, x: from.x, y: from.y, autoAlpha: 1 }); }
    if (arriving) { intro.current!.progress(1, true); intro.current!.kill(); gsap.set(m, { xPercent: -50, yPercent: -50, x: from.x, y: from.y, rotation: from.rot, autoAlpha: 1 }); }
    idle.current?.kill();

    const shell = q('.shell')[0] as HTMLElement, pearl = q('.pearl')[0] as HTMLElement, ring = q('.portal')[0] as HTMLElement, world = q('.o-world')[0] as HTMLElement;
    const vw = innerWidth, vh = innerHeight, b = shell.getBoundingClientRect(), sx = b.left + b.width / 2;
    // the pearl rises to exactly where the baby's portrait waits on the page behind
    const face = document.querySelector('.hero .photo')?.getBoundingClientRect();
    const cx = face ? face.left + face.width / 2 : vw / 2, cy = face ? face.top + face.height * 0.48 : vh * 0.4;
    const D = Math.min(vw * 0.56, vh * 0.27, 330), base = pearl.offsetWidth, py = b.top + b.height * 0.635;
    const R0 = D * 0.47, R1 = face ? Math.min(face.width, face.height) * 0.5 : D * 0.6;
    gsap.set(pearl, { xPercent: -50, yPercent: -50, x: sx, y: py, scale: (b.width * 0.1) / base });

    // her flight: round the shell, rising like a spiral, then round the pearl
    const o = { a: Math.PI, x: sx, y: b.top + b.height * 0.8, rx: b.width * 0.54, ry: b.height * 0.1, mix: 0 };
    let n = 0;
    const place = () => {
      const s = Math.sin(o.a), x = o.x + Math.cos(o.a) * o.rx, y = o.y + s * o.ry, front = s > 0;
      gsap.set(m, { x: from.x + (x - from.x) * o.mix, y: from.y + (y - from.y) * o.mix, scale: 1 - o.mix * 0.18 + s * 0.16 * o.mix, rotation: from.rot * (1 - o.mix) + Math.cos(o.a) * (front ? 10 : -10) * o.mix, zIndex: front ? 6 : 2 });
      if (o.mix > 0.3) her.current?.pose(front ? 'right' : 'left');
      if (++n % 3 === 0 && (front || o.y > b.top) && +g('opacity') > 0.5) { const r = m.getBoundingClientRect(); burst(r.left + r.width * (front ? 0.2 : 0.8), r.top + r.height * 0.5, { dust: 2, power: 0.12, spread: 12 }); }
    };
    // the window into the birthday page, always hidden behind the ring's edge
    const win = { r: R0 }, ringW = ring.offsetWidth;
    const look = () => { world.style.setProperty('--hr', `${win.r.toFixed(1)}px`); gsap.set(ring, { scale: win.r / RING / ringW }); };
    world.style.setProperty('--hx', `${cx}px`); world.style.setProperty('--hy', `${cy}px`);
    gsap.set(ring, { xPercent: -50, yPercent: -50, x: cx, y: cy }); look();
    const spray = (v: Parameters<typeof burst>[2]) => burst(sx, py, { spread: b.width * 0.22, ...v });

    const t = (tl.current = gsap.timeline({ onComplete: onDone }));
    // on a slow connection the story waits a moment rather than showing a half-loaded picture
    const waitFor = (sel: string, at: number) => { let ok = false; painted(sel, 9000).then(() => { ok = true; t.play(); }); t.call(() => { if (!ok) t.pause(); }, [], at); };
    waitFor('.k-open, .pearl img, .portal img', 1.9); waitFor('.hero .frame img', 5.6);
    // 01 · awakening
    t.to(q('.o-title, .o-label'), { autoAlpha: 0, y: -14, duration: 0.8, ease: 'sine.inOut' }, 0)
      .to(q('.k-sheen'), { autoAlpha: 0, duration: 0.6 }, 0)
      .to(q('.o-dim'), { autoAlpha: 1, duration: 0.9, ease: 'sine.out' }, 0)
      .to(q('.o-fish'), { scale: 2.2, autoAlpha: 0, duration: 1.6, ease: 'power1.in' }, 0)
      .to(q('.k-glow'), { autoAlpha: 1, scale: 1.12, duration: 1.3, ease: 'sine.inOut' }, 0)
      .fromTo(q('.k-wave.a'), { autoAlpha: 0.95, scale: 0.4 }, { autoAlpha: 0, scale: 2.5, duration: 1.7, ease: 'power2.out' }, 0.05)
      .call(() => { chime([62, 69, 74, 81], 0.15); her.current?.pose('magic'); }, [], 0.05)
      // 02 · the mermaid winds a ribbon of gold and pearls round the shell
      .to(o, { mix: 1, duration: 0.8, ease: 'sine.inOut' }, 0.65)
      .to(o, { a: -2 * Math.PI, duration: 2.1, ease: 'sine.inOut', onUpdate: place }, 0.65)
      .to(o, { y: b.top + b.height * 0.3, duration: 2.1, ease: 'sine.inOut' }, 0.65)
      .fromTo(q('.rb.a'), { autoAlpha: 1, '--c': '0%' }, { '--c': '100%', duration: 0.8, ease: 'sine.in' }, 0.8)
      .fromTo(q('.rb.b'), { autoAlpha: 1, '--c': '0%' }, { '--c': '100%', duration: 0.6, ease: 'none' }, 1.35)
      .fromTo(q('.rb.c'), { autoAlpha: 1, '--c': '0%' }, { '--c': '100%', duration: 0.7, ease: 'sine.out' }, 1.8)
      .to(q('.k-edge'), { opacity: 1, duration: 1.1, ease: 'sine.in' }, 0.9)
      .to(orbit.current, { speed: 5, r: 0.7, duration: 1.4, ease: 'power2.in' }, 0.7).to(q('.orb'), { opacity: 0, duration: 0.5 }, 2)
      // 03 · the ribbon melts into light and the shell opens
      .to(q('.rb'), { autoAlpha: 0, scale: 0.86, duration: 0.7, ease: 'sine.in' }, 2.15)
      .fromTo(q('.k-seam'), { autoAlpha: 0, scaleX: 0.3, scaleY: 0.1 }, { autoAlpha: 1, scaleX: 1, scaleY: 0.4, duration: 0.5, ease: 'sine.out' }, 1.95)
      .to(q('.k-seam'), { scaleX: 1.15, scaleY: 0.95, duration: 0.7, ease: 'sine.inOut' }, 2.4)
      .to(q('.k-lid'), { rotationX: 38, scaleY: 0.94, transformOrigin: '50% 80%', duration: 1.15, ease: 'power2.in' }, 1.95)
      .fromTo(q('.k-open'), { autoAlpha: 1, '--w': '0%', scale: 0.975, transformOrigin: '50% 96%' }, { '--w': '150%', scale: 1, duration: 1.4, ease: 'sine.inOut' }, 2.15)
      .to(q('.k-lid'), { autoAlpha: 0, duration: 0.6, ease: 'sine.in' }, 2.6)
      .fromTo(q('.k-burst'), { autoAlpha: 0, scale: 0.35 }, { autoAlpha: 1, scale: 1, duration: 1, ease: 'power2.out' }, 2.5)
      .to(q('.k-seam'), { autoAlpha: 0, duration: 1 }, 2.95).to(q('.k-burst'), { autoAlpha: 0.45, scale: 1.12, duration: 1.8, ease: 'sine.inOut' }, 3.5)
      .call(() => { chime(); spray({ dust: 70, bubbles: 12, power: 0.95 }); }, [], 2.6)
      .fromTo(q('.k-wave.b'), { autoAlpha: 0.8, scale: 0.4 }, { autoAlpha: 0, scale: 3.4, duration: 2.4, ease: 'power2.out' }, 2.6)
      .fromTo(q('.k-wave.c'), { autoAlpha: 0.6, scale: 0.4 }, { autoAlpha: 0, scale: 3.4, duration: 2.6, ease: 'power2.out' }, 3)
      .to(q('.o-dim'), { autoAlpha: 0.45, duration: 1.6 }, 2.6)
      // 04 · the pearl rises, she dances round it, and it speaks the name
      .set(pearl, { autoAlpha: 1 }, 3.05).from(q('.pearl-in'), { opacity: 0, duration: 0.5 }, 3.05)
      .to(pearl, { x: cx, y: cy, scale: D / base, duration: 2, ease: 'sine.inOut' }, 3.05)
      .to(o, { x: cx, y: cy + D * 0.1, rx: Math.min(D * 0.5 + m.offsetWidth * 0.36, vw * 0.5 - m.offsetWidth * 0.22), ry: D * 0.44, duration: 2.1, ease: 'sine.inOut' }, 2.75)
      .to(o, { a: -4.75 * Math.PI, duration: 5.2, ease: 'sine.inOut', onUpdate: place }, 2.75)
      .to(q('.pearl-shine'), { rotation: 150, duration: 5, ease: 'none' }, 3.05)
      .fromTo(q('.pearl-orbit'), { rotation: 0, opacity: 0 }, { rotation: 200, opacity: 1, duration: 4, ease: 'none' }, 3.4)
      .fromTo(q('.pearl-name i'), { opacity: 0, y: 14, scale: 0.7 }, { opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.075, ease: 'power2.out' }, 4.15)
      .call(() => chime([78, 81, 86, 90, 93], 0.13), [], 4.2)
      // 05 · the pearl clears into a portal: the birthday girl is waiting on the other side
      .call(onReveal, [], 5.1)
      .to(q('.pearl-name'), { opacity: 0, scale: 1.08, duration: 0.7, ease: 'sine.in' }, 5.9)
      .fromTo(ring, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.1, ease: 'sine.inOut' }, 5.8)
      .fromTo(q('.portal img'), { rotation: -50 }, { rotation: 45, duration: 4, ease: 'sine.inOut' }, 5.8)
      .call(() => world.classList.add('window'), [], 6.3)
      .to(pearl, { autoAlpha: 0, duration: 1.2, ease: 'sine.inOut' }, 6.35)
      .to(win, { r: R1, duration: 1.3, ease: 'sine.inOut', onUpdate: look }, 6.1)
      .call(() => chime([81, 86, 90, 93, 98, 102], 0.12), [], 6.6)
      .to(o, { rx: vw * 1.1, ry: vh * 0.3, duration: 1.5, ease: 'power1.in' }, 6.4)
      .to(q('.o-scene'), { scale: 1.3, duration: 2.6, ease: 'power2.in' }, 6.2)
      .to(q('.o-arch'), { scale: 1.5, yPercent: -30, autoAlpha: 0, duration: 1.7, ease: 'power2.in' }, 6.5)
      .to(q('.o-coral.l'), { x: -vw * 0.5, duration: 1.8, ease: 'power2.in' }, 6.4).to(q('.o-coral.r'), { x: vw * 0.5, duration: 1.8, ease: 'power2.in' }, 6.4)
      .to(win, { r: Math.hypot(vw, vh) * 1.02, duration: 1.7, ease: 'power2.in', onUpdate: look }, 7.5)
      .fromTo(q('.o-light'), { autoAlpha: 0 }, { autoAlpha: 0.75, duration: 0.8, ease: 'sine.in' }, 8.05).to(q('.o-light'), { autoAlpha: 0, duration: 1.1, ease: 'sine.out' }, 8.85)
      .to(ring, { autoAlpha: 0, duration: 0.3 }, 9);
  };

  return (
    <div className={`opening ${tapped ? 'tapped' : ''}`} ref={root}>
      <div className="o-world">
        {/* far away */}
        <div className="depth" style={depth(5, 0)}><div className="o-scene"><Scene n="kingdom" /></div></div>
        <Light />
        <Art n="fx-rays" eager className="o-rays" />
        <div className="o-mist" />
        <div className="depth o-fish" style={depth(11, 1)}>
          <Float n="j2" size="min(9vw, 60px)" slow={11} rise={26} style={{ left: '14%', top: '39%', opacity: 0.75 }} />
          <Roam who="f7" size={34} zone={[50, 41, 38, 5]} speed={0.7} eager /><Roam who="f4" size={28} zone={[58, 46, 34, 4]} speed={0.55} eager />
        </div>
        <Drift bubbles={13} />
        <div className="o-dim" />

        {/* the treasure */}
        <div className="depth" style={depth(9, 3)}>
          <div className="shell-spot">
            <span className="k-glow" /><Art n="fx-caustic" eager className="k-floor" />
            <Art n="fx-ring" eager className="k-ripple" /><Art n="fx-ring" eager className="k-ripple two" />
            {['a', 'b', 'c'].map((k) => <Art key={k} n="fx-ring" eager className={`k-wave ${k}`} />)}
            <Art n="trail-arc" eager className="rb b" />
            {Array.from({ length: 9 }, (_, i) => <span key={i} className={`orb ${i % 3 ? '' : 'pl'}`} aria-hidden="true" />)}
            <button className="shell" onClick={open} aria-label="Discover the magic: touch the enchanted shell" disabled={tapped}>
              <span className="k-lid">
                <Art n="treasure-closed" eager className="k-edge" /><Art n="treasure-closed" eager first className="k-closed" />
                <span className="k-sheen"><i /><Art n="fx-caustic" eager /></span>
              </span>
              <Art n="treasure-open" eager className="k-open" />
              <span className="k-seam" />
            </button>
            <Art n="fx-burst" eager className="k-burst" />
            <Art n="trail-arc" eager className="rb a" /><Art n="trail-arc" eager className="rb c" />
          </div>
        </div>

        <h1 className="o-title">
          <Line c="t1" t="Something Magical" /> <Line c="t2" t="Awaits" /> <Line c="t3" t="Beneath the Sea" />
          <svg className="t-orn" viewBox="0 0 150 26" aria-hidden="true"><defs><linearGradient id="au" x2="0" y2="1"><stop stopColor="#fffbe9" /><stop offset=".5" stopColor="#f3d9a0" /><stop offset="1" stopColor="#d6a95c" /></linearGradient></defs>
            <g fill="none" stroke="url(#au)" strokeWidth="1.3" strokeLinecap="round"><path d="M58 14C46 14 42 7 34 9s-6 9 0 8 5-6 1-6M56 17C38 22 22 14 4 15" /><path d="M92 14c12 0 16-7 24-5s6 9 0 8-5-6-1-6M94 17c18 5 34-3 52-2" /></g>
            <path d="M75 24l-5-3C62 18 60 11 63 7c2 0 3 1 3 1 0-4 3-6 5-6 1 0 2 1 2 1s1-2 2-2 2 2 2 2 1-1 2-1c2 0 5 2 5 6 0 0 1-1 3-1 3 4 1 11-7 14z" fill="url(#au)" /><path d="M75 22V4M73 21L67 9M77 21l6-12M72 21l-8-9M78 21l8-9" stroke="#b98842" strokeWidth=".7" /></svg>
        </h1>

        {/* close to the camera */}
        <div className="depth" style={depth(16, 5)}><div className="o-arch"><Art n="arch" eager first /></div></div>
        <div className="depth" style={depth(22, 7)}>
          <div className="o-coral l"><Art n="corner2_l" eager className="sway" /></div><div className="o-coral r"><Art n="corner2_r" eager className="sway s2" /></div>
        </div>
        <div className="depth" style={depth(40, 8)}><i className="o-blur a" /><i className="o-blur b" /><i className="o-blur c" /></div>
        <div className="o-label"><Art n="banner" eager first /><p><b>Discover the Magic</b><span>Touch the enchanted shell</span></p></div>
      </div>

      <div className="pearl" aria-hidden="true"><div className="pearl-in">
        <i className="pearl-halo" /><Art n="name-pearl" eager /><i className="pearl-shine" /><span className="pearl-orbit">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ rotate: `${i * 36 + (i % 3) * 7}deg` }} />)}</span>
        <div className="pearl-name" ref={label}>{letters.split(/\s+/).map((w, i) => <span key={i}>{[...w].map((c, k) => <i key={k}>{c}</i>)}</span>)}</div>
      </div></div>
      <div className="portal" aria-hidden="true"><Art n="portal" eager /></div>
      <div className="o-mer"><Swimmer who="princess" first="right" api={her} eager /></div>
      <div className="o-light" /><div className="o-veil" />
    </div>
  );
}
