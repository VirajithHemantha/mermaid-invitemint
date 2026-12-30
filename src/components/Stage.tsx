import { useEffect, useRef, useState } from 'react';
import { art } from '../art';
import { glowSprite, gsap, rand, reduced, ScrollTrigger, tune } from '../motion';
import { Creature, follow, Swimmer, type Puppet } from './Art';
import { Light } from './Light';

/** One painted view. On phones it covers; on wide screens each half hugs its own edge over a soft fill. */
export function Scene({ n, load = true }: { n: string; load?: boolean }) {
  const url = load ? `url(${art(n)})` : undefined;
  return (
    <div className={`scene sc-${n}`} aria-hidden="true">
      <i className="s-fill" style={{ backgroundImage: load ? `url(${art(`${n}-blur`)})` : undefined }} />
      <i className="s-main" style={{ backgroundImage: url }} />
      <i className="s-half s-l" style={{ backgroundImage: url }} /><i className="s-half s-r" style={{ backgroundImage: url }} />
    </div>
  );
}

/** Which view belongs to which section. Views melt into each other while the guest travels. */
const TRIP: [string, string][] = [['paradise', '#invitation'], ['path', '#journey'], ['cove', '#countdown'], ['garden', '#details'], ['reef', '#venue'], ['paradise', '#rsvp'], ['cove', '#footer']];

export function Stage({ open, live }: { open: boolean; live: boolean }) {
  const root = useRef<HTMLDivElement>(null), [fish, setFish] = useState(false);
  // nothing moves here while the opening covers it, and the sea life joins just after the light
  useEffect(() => { if (!live) return; const id = setTimeout(() => setFish(true), 600); return () => clearTimeout(id); }, [live]);

  // Each view is a layer; the next one fades in on top of the last, so there is never a seam.
  useEffect(() => {
    if (!open) return;
    const layers = [...root.current!.querySelectorAll<HTMLElement>('.layer')], secs = TRIP.map(([, s]) => document.querySelector<HTMLElement>(s)!);
    let queued = false;
    const paint = () => {
      queued = false;
      const vh = innerHeight, p = [1, ...secs.map((s) => Math.min(1, Math.max(0, (vh * 0.95 - s.getBoundingClientRect().top) / (vh * 0.75))))];
      let top = 0; p.forEach((v, i) => { if (v >= 1) top = i; });
      layers.forEach((l, i) => { const v = i < top ? 0 : p[i]; l.style.visibility = v ? 'visible' : 'hidden'; l.style.opacity = String(v); });
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
    paint(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
    const ctx = gsap.context(() => {
      if (reduced) return;
      gsap.fromTo('.drift', { yPercent: 2 }, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'max', scrub: 0.8 } });
    }, root);
    ScrollTrigger.refresh();
    return () => { removeEventListener('scroll', ask); removeEventListener('resize', ask); ctx.revert(); };
  }, [open]);

  return (
    <div className="stage" ref={root} aria-hidden="true">
      <div className="drift">
        <div className="layer"><Scene n="reef" /></div>
        {TRIP.map(([n], i) => <div key={i} className="layer hid"><Scene n={n} load={open} /></div>)}
      </div>
      {live && <Light />}
      {fish && <SeaLife />}
      {live && <Drift />}
    </div>
  );
}

/** Bubbles and drifting light, in three depths. */
export function Drift({ bubbles: count = 20 }: { bubbles?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (reduced) return;
    const cv = canvas.current!, c = cv.getContext('2d')!, glow = glowSprite(), b1 = new Image(), b2 = new Image();
    b1.src = art('b1'); b2.src = art('b2');
    let W = 0, H = 0, raf = 0, last = performance.now(), sy = scrollY;
    const size = () => { const d = Math.min(devicePixelRatio, tune.lite ? 1 : 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
    size();
    const n = Math.min(1.9, Math.max(1, W / 600));
    const motes = Array.from({ length: Math.round(22 * n) }, () => ({ x: rand(0, W), y: rand(0, H), s: rand(4, 15), v: rand(3, 11), p: rand(0, 7), z: rand(0.04, 0.2) }));
    const bubbles = Array.from({ length: Math.round(count * n) }, () => { const z = Math.random() ** 2; return { x: rand(0, W), y: rand(0, H), s: 5 + z * 24, v: 20 + z * 42 + rand(0, 14), p: rand(0, 7), z: 0.08 + z * 0.4 }; });
    const wrap = (v: number, m: number) => ((v % m) + m) % m;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (tune.lite && now - last < 30) return;
      const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000, ds = scrollY - sy; last = now; sy = scrollY;
      c.clearRect(0, 0, W, H);
      for (const m of tune.lite ? motes.slice(0, motes.length / 2) : motes) {
        m.y = wrap(m.y - m.v * dt - ds * m.z + 20, H + 40) - 20;
        c.globalAlpha = Math.max(0, 0.4 + 0.45 * Math.sin(t * 1.2 + m.p));
        c.drawImage(glow, m.x + Math.sin(t * 0.4 + m.p) * 18, m.y, m.s, m.s);
      }
      for (const b of tune.lite ? bubbles.slice(0, bubbles.length / 2) : bubbles) {
        b.y -= b.v * dt + ds * b.z;
        if (b.y < -40) { b.y = H + 30; b.x = rand(0, W); } else if (b.y > H + 60) b.y = -30;
        const im = b.s > 16 ? b1 : b2; if (!im.width) continue;
        const wob = 1 + 0.05 * Math.sin(t * 3 + b.p);
        c.globalAlpha = 0.5 + b.z * 0.9;
        c.drawImage(im, b.x + Math.sin(t * 0.9 + b.p) * (6 + b.s * 0.5), b.y, b.s * wob, b.s / wob);
      }
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(draw); } };
    vis();
    addEventListener('resize', size); document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <canvas ref={canvas} className="bubbles" />;
}

/** Schools of little fish, a slow turtle and far-off jellyfish, passing behind everything. */
export function SeaLife() {
  return (
    <div className="sealife">
      <School fish={['f3', 'f8', 'f3']} size={34} band={[0.12, 0.3]} speed={36} wait={0.5} />
      <School fish={['f1', 'f4', 'f6', 'f1']} size={42} band={[0.62, 0.82]} speed={48} wait={5} />
      <School fish={['f5', 'f2']} size={52} band={[0.32, 0.6]} speed={29} wait={13} />
      <Turtle />
      <span className="far-jelly a"><Creature n="j3" /></span><span className="far-jelly b"><Creature n="j2" /></span>
    </div>
  );
}

function School({ fish, size, band, speed, wait }: { fish: string[]; size: number; band: [number, number]; speed: number; wait: number }) {
  const root = useRef<HTMLDivElement>(null);
  const crew = useRef<(Puppet | null)[]>([]);
  useEffect(() => {
    const box = root.current!; let tl: gsap.core.Timeline, dir = Math.random() < 0.5 ? 1 : -1, px = 0, py = 0, vx = 0, vy = 0;
    if (reduced) { gsap.set(box, { x: innerWidth * 0.1, y: innerHeight * band[0], opacity: 1 }); return; }
    const steer = () => { const x = +gsap.getProperty(box, 'x'), y = +gsap.getProperty(box, 'y'); vx += (x - px - vx) * 0.12; vy += (y - py - vy) * 0.12; px = x; py = y; crew.current.forEach((p) => p?.steer(vx, vy)); };
    const go = (delay: number) => {
      const W = innerWidth, H = innerHeight, pad = size * 4, y = () => H * rand(band[0], band[1]);
      const a = dir > 0 ? -pad : W + pad, turn = Math.random() < 0.3, b = turn ? a : dir > 0 ? W + pad : -pad;
      const far = dir > 0 ? W * rand(0.45, 0.75) : W * rand(0.25, 0.55), y0 = y();
      const path = turn ? [{ x: a, y: y0 }, { x: far, y: y() }, { x: far + dir * 30, y: y0 + size }, { x: b, y: y() }] : [{ x: a, y: y0 }, { x: W * 0.33, y: y() }, { x: W * 0.66, y: y() }, { x: b, y: y() }];
      gsap.set(box, { x: a, y: y0 }); px = a; py = y0; vx = vy = 0;
      tl = gsap.timeline({ delay, onComplete: () => { dir = Math.random() < 0.5 ? 1 : -1; go(rand(2, 9)); } })
        .to(box, { motionPath: { path, curviness: 1.1 }, duration: (Math.min(W, 900) * (turn ? 1.3 : 1) + pad * 2) / speed, ease: 'none', onUpdate: steer });
    };
    go(wait);
    return () => { tl.kill(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={root} className="school">
      {fish.map((f, i) => (
        <span key={i} className="mate" style={{ width: size * (1 - i * 0.12), left: [0, -1.15, 0.95, -0.2][i] * size, top: [0, 0.75, 0.9, 1.5][i] * size, animationDuration: `${2.3 + i * 0.7}s` }}>
          <Swimmer who={f} api={(p) => { crew.current[i] = p; }} />
        </span>
      ))}
    </div>
  );
}

function Turtle() {
  const el = useRef<HTMLDivElement>(null), api = useRef<Puppet>(null);
  useEffect(() => {
    if (reduced) return;
    const box = el.current!, steer = follow(box, api); let tl: gsap.core.Timeline, dir = 1;
    const go = (delay: number) => {
      const W = innerWidth, H = innerHeight, y = H * rand(0.2, 0.7), a = dir > 0 ? -140 : W + 30, b = dir > 0 ? W + 30 : -140;
      const path = Array.from({ length: 6 }, (_, i) => ({ x: a + ((b - a) * i) / 5, y: y + (i % 2 ? -1 : 1) * rand(8, 24) }));
      gsap.set(box, path[0]);
      tl = gsap.timeline({ delay, onComplete: () => { dir = -dir; go(rand(8, 18)); } }).to(box, { motionPath: { path, curviness: 1.4 }, duration: Math.min(W, 1100) / 19 + 7, ease: 'none', onUpdate: steer });
    };
    go(3);
    return () => { tl.kill(); };
  }, []);
  return <div ref={el} className="turtle"><Swimmer who="turtle" api={api} /></div>;
}
