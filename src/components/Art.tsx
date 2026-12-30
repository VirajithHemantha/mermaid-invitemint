import { useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref, type SyntheticEvent } from 'react';
import data from '../art-sizes.json';
import { art } from '../art';
import { clamp, gsap, rand, reduced } from '../motion';
import { PAD, Warp } from '../warp';

const sizes = data.sizes as unknown as Record<string, [number, number]>;
const holes = data.holes as unknown as Record<string, [number, number, number, number]>;
type Box = { className?: string; style?: CSSProperties };

/** A picture that arrives late melts in instead of popping up. */
const melt = (e: SyntheticEvent<HTMLImageElement>) => { if (!reduced) e.currentTarget.animate([{ opacity: 0 }, {}], { duration: 500, easing: 'ease-out' }); };

/** Decorative still sprite with intrinsic size (no layout shift). */
export function Art({ n, className = '', style, eager, first }: Box & { n: string; eager?: boolean; first?: boolean }) {
  const [w, h] = sizes[n];
  return <img src={art(n)} fetchPriority={first ? 'high' : 'low'} width={w} height={h} alt="" aria-hidden="true" draggable={false} loading={eager ? 'eager' : 'lazy'} onLoad={eager ? undefined : melt} decoding="async" className={className} style={style} />;
}

/** A sprite whose body moves by itself: fins, tails, tentacles, seaweed. */
export function Creature({ n, className = '', style, eager, hidden = false }: Box & { n: string; eager?: boolean; hidden?: boolean }) {
  const box = useRef<HTMLSpanElement>(null), cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const w = new Warp(n, box.current!, cv.current!, eager);
    if (hidden) w.hide(true);
    (box.current as WarpBox).warp = w;
    return () => w.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  const [w, h] = sizes[n], p = `${-PAD * 100}%`;
  return <span ref={box} data-sprite={n} className={`creature ${className}`} style={{ aspectRatio: `${w}/${h}`, ...style }} aria-hidden="true"><canvas ref={cv} style={{ left: p, top: p, width: `${100 + PAD * 200}%`, height: `${100 + PAD * 200}%` }} /></span>;
}
type WarpBox = HTMLSpanElement & { warp?: Warp };

/* ---------- characters with several poses ---------- */

type PoseKey = 'left' | 'right' | 'up' | 'dive' | 'hello' | 'wave' | 'sit' | 'nap' | 'curious' | 'point' | 'reach' | 'magic';
/** Sprite and its width (%) so that every pose keeps the same body size. */
const CAST: Record<string, Partial<Record<PoseKey, [string, number]>>> = {
  mermaid: { right: ['m-right', 103], left: ['m-left', 100], up: ['m-up', 89], dive: ['m-dive', 100], hello: ['m-hello', 89], wave: ['m-wave', 83], sit: ['m-sit', 72] },
  princess: { right: ['p-right', 100], left: ['p-left', 100], curious: ['p-curious', 100], point: ['p-point', 100], magic: ['p-magic', 100] },
  turtle: { right: ['t-right', 100], left: ['t-left', 90], hello: ['t-hello', 85] },
};
const FISH_DIR: Record<string, 1 | -1> = { f1: 1, f5: 1, f7: 1, f2: -1, f3: -1, f4: -1, f6: -1, f8: -1 };

export interface Puppet {
  pose(p: PoseKey, dir?: 1 | -1): void;
  /** Turn towards a direction of travel, swapping to the matching swimming pose. */
  steer(vx: number, vy: number): void;
  idle(): void;
}

export function Swimmer({ who, first = 'right', eager, api }: { who: string; first?: PoseKey; eager?: boolean; api: Ref<Puppet> }) {
  const root = useRef<HTMLSpanElement>(null);
  const cast = CAST[who], list = cast ? (Object.entries(cast) as [PoseKey, [string, number]][]) : [];
  useImperativeHandle(api, () => {
    let now: PoseKey = first, dir = 0, tilt = 0;
    const el = root.current!, turn = (d: number) => { if (d !== dir) { dir = d; gsap.to(el, { scaleX: d, duration: reduced ? 0 : 0.4, ease: 'sine.inOut', overwrite: 'auto' }); } };
    const lean = (to: number, k = 0.08) => { tilt += (to - tilt) * k; (el.parentElement as HTMLElement).style.rotate = `${tilt.toFixed(2)}deg`; };
    // a new pose arrives already facing the right way and cross-fades in, so she is never seen edge-on
    let since = 0;
    const pose = (p: PoseKey, d: 1 | -1 = 1) => {
      if (!cast?.[p] || (p === now && d === (dir || 1))) return;
      dir = d; now = p; since = performance.now();
      el.querySelectorAll<HTMLElement>('[data-pose]').forEach((s) => {
        const on = s.dataset.pose === p, w = (s.firstElementChild as WarpBox).warp;
        if (on) s.style.transform = `scaleX(${d})`;
        s.classList.toggle('on', on);
        if (on) w?.hide(false); else setTimeout(() => { if (!s.classList.contains('on')) w?.hide(true); }, 420);
      });
    };
    return {
      pose,
      idle() { if (cast) pose(who === 'turtle' ? now : Math.random() < 0.5 ? 'hello' : 'wave'); lean(0, 1); },
      steer(vx, vy) {
        const s = Math.hypot(vx, vy); if (s < 0.05) { lean(0, 0.04); return; }
        const deg = (Math.atan2(vy, Math.abs(vx)) * 180) / Math.PI, d = vx < 0 ? -1 : 1;
        if (!cast) { if (Math.abs(vx) > 0.12) turn(d * (FISH_DIR[who] || 1)); lean(clamp(-22, 22, deg) * d); return; }
        // only change pose when the direction is clear, and not too often
        if (performance.now() - since < 550) return;
        if (cast.up && deg < -58) { pose('up', now === 'up' ? ((dir || 1) as 1 | -1) : d); lean(0); }
        else if (cast.dive && deg > 52) { pose('dive', now === 'dive' ? ((dir || 1) as 1 | -1) : d); lean(0); }
        else if (Math.abs(deg) < 46 && Math.abs(vx) > 0.12) { pose(d > 0 ? 'right' : 'left'); lean(clamp(-24, 24, deg) * d); }
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [who]);
  return (
    <span className="tilt"><span ref={root} className="puppet">
      {cast ? list.map(([k, [n, w]]) => <span key={k} data-pose={k} className={k === first ? 'on' : ''} style={{ width: `${w}%`, marginLeft: `${(100 - w) / 2}%` }}><Creature n={n} eager={eager && k === first} hidden={k !== first} /></span>) : <Creature n={who} eager={eager} />}
    </span></span>
  );
}

/** Reads an element's GSAP position each frame and steers the puppet by its smoothed velocity. */
export function follow(el: Element, p: { current: Puppet | null }) {
  let px = NaN, py = 0, vx = 0, vy = 0;
  const g = gsap.getProperty(el) as (k: string) => number;
  return () => {
    const x = +g('x'), y = +g('y');
    if (isNaN(px)) { px = x; py = y; }
    vx += (x - px - vx) * 0.14; vy += (y - py - vy) * 0.14; px = x; py = y;
    p.current?.steer(vx, vy);
  };
}

/** Runs `on`/`off` as the element's parent enters or leaves the screen. */
export function whileVisible(el: Element, on: () => void, off: () => void) {
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? on() : off()), { rootMargin: '60px' });
  io.observe(el);
  return () => io.disconnect();
}

/**
 * Wanders inside its own patch of water: random targets, curved paths, little pauses.
 * No two swims are alike, and it never leaves the zone [x, y, w, h] in % of the parent.
 */
export function Roam({ who, size, zone, speed = 1, eager }: { who: string; size: number; zone: [number, number, number, number]; speed?: number; eager?: boolean }) {
  const el = useRef<HTMLDivElement>(null), api = useRef<Puppet>(null);
  const key = zone.join();
  useEffect(() => {
    const box = el.current!, parent = box.parentElement!;
    let alive = false, cur: gsap.core.Animation | null = null;
    const pt = () => ({ x: ((zone[0] + rand(0, zone[2])) / 100) * parent.clientWidth - size / 2, y: ((zone[1] + rand(0, zone[3])) / 100) * parent.clientHeight - size / 2 });
    gsap.set(box, pt());
    if (reduced) return;
    const steer = follow(box, api);
    const go = () => {
      if (!alive) { cur = null; return; }
      const a = { x: +gsap.getProperty(box, 'x'), y: +gsap.getProperty(box, 'y') };
      let b = pt();
      for (let i = 0; i < 4 && Math.hypot(b.x - a.x, b.y - a.y) < size * 0.6; i++) b = pt();
      const dx = b.x - a.x, dy = b.y - a.y, bend = rand(0.12, 0.34) * (Math.random() < 0.5 ? -1 : 1);
      const mid = { x: a.x + dx / 2 - dy * bend, y: a.y + dy / 2 + dx * bend * 0.6 };
      const t = Math.max(1.6, Math.hypot(dx, dy) / (34 * speed)) * rand(0.85, 1.25), rest = Math.random() < 0.45 ? rand(1.2, 3.2) : 0.05;
      cur = gsap.timeline({ onComplete: go })
        .to(box, { motionPath: { path: [a, mid, b], curviness: 1.3 }, duration: t, ease: 'sine.inOut', onUpdate: steer })
        .call(() => { if (rest > 1) api.current?.idle(); })
        .to(box, { y: `+=${rand(-5, 5)}`, duration: rest, ease: 'sine.inOut' });
    };
    const stop = whileVisible(parent, () => { if (alive) return; alive = true; if (cur) cur.play(); else go(); }, () => { alive = false; cur?.pause(); });
    return () => { alive = false; stop(); cur?.kill(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [who, size, key, speed]);
  return <div ref={el} className="roam" style={{ width: size }} aria-hidden="true"><Swimmer who={who} api={api} eager={eager} /></div>;
}

/** Jellyfish, seahorses, octopuses: hover near one spot, each at its own rhythm. */
export function Float({ n, size, style, slow = 7, rise = 16 }: { n: string; size: number | string; style: CSSProperties; slow?: number; rise?: number }) {
  return <div className="float" style={{ width: size, ...style, animationDuration: `${slow}s`, animationDelay: `${-slow * 0.37}s`, '--rise': `${rise}px` } as CSSProperties} aria-hidden="true"><Creature n={n} /></div>;
}

/** Scuttles sideways along the sand now and then. */
export function Crab({ n, size, from, to, bottom }: { n: string; size: number; from: number; to: number; bottom: string }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced) return;
    const box = el.current!, parent = box.parentElement!, img = box.firstElementChild!;
    let on = false, tl: gsap.core.Timeline | null = null;
    const go = () => {
      if (!on) { tl = null; return; }
      const W = parent.clientWidth, x = rand(0, ((to - from) / 100) * W), d = Math.abs(x - +gsap.getProperty(box, 'x')), t = Math.max(0.6, d / 42), steps = Math.max(2, Math.round(t * 5));
      tl = gsap.timeline({ onComplete: go })
        .to(box, { x, duration: t, ease: 'sine.inOut' }, 0)
        .to(img, { keyframes: { rotation: [0, -5, 5, 0], y: [0, -3, 0, -3, 0] }, duration: t / Math.ceil(steps / 2), repeat: Math.ceil(steps / 2) - 1, ease: 'none' }, 0)
        .to(img, { keyframes: { rotation: [0, -4, 4, 0] }, duration: 1.1, delay: rand(0.4, 1.6), ease: 'sine.inOut' })
        .to({}, { duration: rand(1.5, 4.5) });
    };
    const stop = whileVisible(parent, () => { if (on) return; on = true; if (tl) tl.play(); else go(); }, () => { on = false; tl?.pause(); });
    return () => { on = false; stop(); tl?.kill(); };
  }, [from, to]);
  return <div ref={el} className="crab" style={{ width: size, left: `${from}%`, bottom }} aria-hidden="true"><Art n={n} /></div>;
}

/** A photo inside one of the painted frames; the photo is cut to the frame's real opening. */
export function Frame({ n, src, focus, alt, eager, empty, friend }: { n: string; src: string; focus?: string; alt: string; eager?: boolean; empty: string; friend?: string }) {
  const [x, y, w, h] = holes[n], m = `url(${art(`${n}-hole`)}) center/100% 100% no-repeat`;
  return (
    <span className="frame">
      <span className="photo" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, mask: m, WebkitMask: m }}>
        {src ? <img src={src} alt={alt} style={{ objectPosition: focus || '50% 50%' }} loading={eager ? 'eager' : 'lazy'} onLoad={eager ? undefined : melt} decoding="async" draggable={false} />
          : <span className="soon">{friend && <Art n={friend} />}<span>{empty}</span></span>}
      </span>
      <Art n={n} eager={eager} className="frame-art" />
    </span>
  );
}

/** Coral, shells and swaying seaweed at the page edges; bridges one section into the next. */
export function Reef({ side, weed = true, extra, style }: { side: 'l' | 'r'; weed?: boolean; extra?: string; style?: CSSProperties }) {
  return (
    <div className={`reef ${side}`} style={style} aria-hidden="true">
      {weed && <Creature n="weed" className="rf-weed" />}
      {extra && <Art n={extra} className="rf-extra sway" />}
      <Art n={side === 'l' ? 'reef_l' : 'reef_r'} className="rf-main sway s2" />
    </div>
  );
}

/**
 * A baby mermaid sitting on her open shell. Every so often she swims off along `tour`
 * (points in % of the parent section) and comes back to sit down again.
 */
export function ShellMermaid({ size, style, tour, side = 'r' }: { size: string; style: CSSProperties; tour: [number, number][]; side?: 'l' | 'r' }) {
  const root = useRef<HTMLDivElement>(null), her = useRef<HTMLDivElement>(null), api = useRef<Puppet>(null);
  useEffect(() => {
    if (reduced) return;
    const box = root.current!, m = her.current!, sec = box.closest('section, footer') as HTMLElement, steer = follow(m, api);
    let tl: gsap.core.Timeline | null = null, wait: gsap.core.Tween | null = null, on = false;
    const swim = () => {
      const s = sec.getBoundingClientRect(), b = m.getBoundingClientRect();
      const pts = tour.map(([x, y]) => ({ x: s.left + (x / 100) * s.width - (b.left + b.width / 2), y: s.top + (y / 100) * s.height - (b.top + b.height / 2) }));
      const path = [{ x: 0, y: 0 }, ...pts, { x: 0, y: -10 }];
      let len = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
      tl = gsap.timeline({ onComplete: () => { tl = null; next(rand(7, 13)); } })
        .to(m, { motionPath: { path, curviness: 1.15 }, duration: Math.max(7, len / 85), ease: 'sine.inOut', onUpdate: steer })
        .call(() => { api.current?.pose('sit'); (m.querySelector('.tilt') as HTMLElement).style.rotate = '0deg'; })
        .to(m, { x: 0, y: 0, duration: 0.8, ease: 'sine.inOut' });
    };
    const next = (s: number) => { wait = gsap.delayedCall(s, () => { wait = null; swim(); }); if (!on) wait.pause(); };
    next(4.5);
    const stop = whileVisible(box, () => { on = true; wait?.resume(); tl?.resume(); }, () => { on = false; wait?.pause(); });
    const stop2 = whileVisible(sec, () => {}, () => tl?.pause());
    return () => { stop(); stop2(); tl?.kill(); wait?.kill(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={root} className={`seat ${side}`} style={{ width: size, ...style }} aria-hidden="true">
      <Art n="shell-empty" className="seat-shell" />
      <div ref={her} className="seat-her"><Swimmer who="mermaid" first="sit" api={api} /></div>
    </div>
  );
}
