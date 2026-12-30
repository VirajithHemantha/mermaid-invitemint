import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef } from 'react';
import { art } from './art';

gsap.registerPlugin(MotionPathPlugin, ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
export { gsap, ScrollTrigger };

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const rand = gsap.utils.random as (a: number, b: number) => number;
export const clamp = gsap.utils.clamp;

/** `lite` turns the costliest effects down on phones that cannot keep up; it is measured, not guessed from the model. */
export const tune = { lite: false };
const goLite = () => { tune.lite = true; document.documentElement.classList.add('lite'); };
if (((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 2) goLite();
else if (!reduced) {
  let n = 0, slow = 0, t0 = performance.now();
  const watch = () => {
    n++; const now = performance.now(), ms = now - t0; if (ms < 1500) return;
    if (!document.hidden && ms < 4000) slow = (n / ms) * 1000 < 44 ? slow + 1 : 0;
    n = 0; t0 = now;
    if (slow >= 2) { goLite(); gsap.ticker.remove(watch); }
  };
  setTimeout(() => { n = 0; t0 = performance.now(); gsap.ticker.add(watch); }, 6000);
}

/** Adds .in the first time an element is seen, and .off while it is off screen (pauses CSS loops). */
export function useSeen<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current!;
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); seen.disconnect(); } }, { threshold });
    const vis = new IntersectionObserver(([e]) => el.classList.toggle('off', !e.isIntersecting), { rootMargin: '80px' });
    seen.observe(el); vis.observe(el);
    return () => { seen.disconnect(); vis.disconnect(); };
  }, [threshold]);
  return ref;
}

export function glowSprite() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fffefa'); r.addColorStop(0.16, '#fff1d2'); r.addColorStop(0.42, 'rgba(240,206,146,.42)'); r.addColorStop(1, 'rgba(231,197,139,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return c;
}

/* One-shot bursts of gold dust, bubbles and pearls on a single overlay canvas; idle when nothing is flying. */
type P = { x: number; y: number; vx: number; vy: number; s: number; life: number; age: number; kind: 0 | 1 | 2; r: number };
let cv: HTMLCanvasElement | null = null, parts: P[] = [], raf = 0, last = 0;
let glow: HTMLCanvasElement, bubble: HTMLImageElement, pearl: HTMLImageElement;

export function burst(x: number, y: number, { dust = 0, bubbles = 0, pearls = 0, power = 1, spread = 24 } = {}) {
  if (reduced) return;
  if (!cv) {
    cv = document.createElement('canvas'); cv.className = 'fx'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
    glow = glowSprite(); bubble = new Image(); bubble.src = art('b2'); pearl = new Image(); pearl.src = art('pearl_m');
  }
  const d = Math.min(devicePixelRatio, tune.lite ? 1 : 1.5), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const add = (n: number, kind: 0 | 1 | 2) => {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + rand(-1.1, 1.1), v = (kind === 0 ? rand(90, 520) : kind === 1 ? rand(60, 330) : rand(320, 640)) * power;
      parts.push({ x: x + rand(-spread, spread), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, kind, age: 0, r: rand(0, 6), s: kind === 0 ? rand(6, 26) : kind === 1 ? rand(7, 30) : rand(11, 25), life: kind === 0 ? rand(1.3, 3) : kind === 1 ? rand(1.8, 3.2) : rand(1.7, 2.3) });
    }
  };
  add(tune.lite ? dust / 2 : dust, 0); add(bubbles, 1); add(pearls, 2);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
}

function tick(now: number) {
  const dt = Math.min(0.04, (now - last) / 1000); last = now;
  const c = cv!.getContext('2d')!, d = Math.min(devicePixelRatio, tune.lite ? 1 : 1.5);
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => (p.age += dt) < p.life);
  for (const p of parts) {
    // water slows everything; bubbles then rise, pearls sink softly
    const drag = Math.exp(-dt * (p.kind === 2 ? 0.7 : 1.9));
    p.vx *= drag; p.vy = p.vy * drag + (p.kind === 0 ? 26 : p.kind === 1 ? -170 : 620) * dt;
    p.x += (p.vx + (p.kind === 1 ? Math.sin(p.age * 4 + p.r) * 22 : 0)) * dt; p.y += p.vy * dt;
    const k = 1 - p.age / p.life;
    c.globalAlpha = Math.min(1, k * 2.4) * (p.kind ? 1 : 0.65 + 0.35 * Math.sin(p.age * 12 + p.r));
    const im = p.kind === 0 ? glow : p.kind === 1 ? bubble : pearl;
    if (im instanceof HTMLImageElement && !im.width) continue;
    c.drawImage(im, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
  }
  if (parts.length) raf = requestAnimationFrame(tick);
  else { raf = 0; c.clearRect(0, 0, innerWidth, innerHeight); }
}
