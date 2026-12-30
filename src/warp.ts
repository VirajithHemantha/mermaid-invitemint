/**
 * Live body movement for flat artwork. A sprite is redrawn in thin slices, each pushed sideways by a wave
 * that grows from the head to the tail, so fins, tails, tentacles and seaweed really bend.
 */
import { art } from './art';
import { gsap, rand, reduced, tune } from './motion';

interface Style { axis: 'x' | 'y'; head: 0 | 1; amp: number; hz: number; wave: number; stiff: number; pulse?: number }
const S = (axis: 'x' | 'y', head: 0 | 1, amp: number, hz: number, wave: number, stiff: number, pulse = 0): Style => ({ axis, head, amp, hz, wave, stiff, pulse });

/** head: which end of the sprite stays still (0 = left/top, 1 = right/bottom). */
const STYLES: Record<string, Style> = {
  f1: S('x', 1, 0.085, 1.5, 2.2, 0.35), f5: S('x', 1, 0.085, 1.35, 2.2, 0.35), f7: S('x', 1, 0.085, 1.6, 2.2, 0.35),
  f2: S('x', 0, 0.085, 1.45, 2.2, 0.35), f3: S('x', 0, 0.085, 1.7, 2.2, 0.35), f4: S('x', 0, 0.085, 1.4, 2.2, 0.35), f6: S('x', 0, 0.085, 1.55, 2.2, 0.35), f8: S('x', 0, 0.085, 1.5, 2.2, 0.35),
  'm-left': S('x', 0, 0.09, 0.62, 2.1, 0.38), 'm-right': S('x', 1, 0.09, 0.62, 2.1, 0.38),
  'm-up': S('y', 0, 0.09, 0.6, 2.1, 0.45), 'm-dive': S('y', 1, 0.09, 0.62, 2.1, 0.45),
  'm-hello': S('y', 0, 0.07, 0.42, 2, 0.5), 'm-wave': S('y', 0, 0.07, 0.42, 2, 0.5), 'm-sit': S('y', 0, 0.045, 0.3, 1.8, 0.58), 'm-nap': S('y', 0, 0.02, 0.2, 1, 0.5),
  'p-right': S('x', 1, 0.085, 0.5, 2.1, 0.42), 'p-reach': S('x', 1, 0.085, 0.5, 2.1, 0.42), 'p-curious': S('x', 1, 0.075, 0.36, 2.1, 0.5),
  'p-left': S('x', 0, 0.085, 0.5, 2.1, 0.42), 'p-point': S('x', 0, 0.075, 0.36, 2.1, 0.55), 'p-magic': S('x', 0, 0.075, 0.4, 2.1, 0.55),
  't-left': S('x', 0, 0.035, 0.38, 2.4, 0.4), 't-right': S('x', 1, 0.035, 0.38, 2.4, 0.4), 't-hello': S('y', 0, 0.03, 0.4, 2, 0.5), 't-up': S('y', 0, 0.04, 0.4, 2, 0.4),
  jelly: S('y', 0, 0.07, 0.34, 4.6, 0.4, 0.045), octo: S('y', 0, 0.035, 0.4, 5, 0.5), horse: S('y', 0, 0.05, 0.36, 2.4, 0.5), weed: S('y', 1, 0.13, 0.17, 2.4, 0.02),
};
const styleOf = (n: string) => STYLES[n] || (/^j\d/.test(n) ? STYLES.jelly : /^octo/.test(n) ? STYLES.octo : /^horse/.test(n) ? STYLES.horse : STYLES.weed);

const images = new Map<string, Promise<HTMLImageElement>>();
function load(n: string) {
  let p = images.get(n);
  if (!p) {
    p = new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = art(n); });
    images.set(n, p); p.catch(() => images.delete(n));
  }
  return p;
}

const live = new Set<Warp>();
let ticking = false;
function loop(time: number) { for (const w of live) if (time - w.last > (tune.lite ? 0.06 : 0.03)) { w.last = time; w.draw(time); } }

/** Extra room around the sprite for the movement, as a share of its cross size. */
export const PAD = 0.16;

export class Warp {
  last = rand(-0.03, 0);
  private src?: HTMLCanvasElement;
  private st: Style;
  private phase = rand(0, 7);
  private io: IntersectionObserver;
  private near = false;
  private dead = false;
  private hidden = false;

  constructor(private n: string, private box: HTMLElement, private cv: HTMLCanvasElement, eager = false) {
    this.st = styleOf(n);
    this.io = new IntersectionObserver(([e]) => { this.near = e.isIntersecting; if (this.near) this.prepare(); this.sync(); }, { rootMargin: '160px' });
    this.io.observe(box);
    if (eager) this.prepare();
    addEventListener('resize', this.resize);
  }
  private resize = () => { if (this.src && this.near) { this.src = undefined; this.prepare(); } else this.src = undefined; };

  /** A pose that is faded out costs nothing. */
  hide(h: boolean) { this.hidden = h; this.sync(); }

  private sync() {
    if (this.near && this.src && !this.hidden && !reduced) live.add(this); else live.delete(this);
    if (live.size && !ticking) { ticking = true; gsap.ticker.add(loop); } else if (!live.size && ticking) { ticking = false; gsap.ticker.remove(loop); }
  }

  private async prepare() {
    if (this.src) return;
    const img = await load(this.n).catch(() => null);
    if (!img || this.dead || this.src) return;
    const d = Math.min(devicePixelRatio || 1, 2), cw = this.box.offsetWidth;
    if (!cw) return;
    const w = Math.max(8, Math.min(img.width, Math.round(cw * d))), h = Math.round((w * img.height) / img.width);
    const s = document.createElement('canvas'); s.width = w; s.height = h;
    const c = s.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, w, h);
    this.src = s; this.cv.width = Math.round(w * (1 + 2 * PAD)); this.cv.height = Math.round(h * (1 + 2 * PAD));
    this.draw(gsap.ticker.time); this.sync();
  }

  draw(t: number) {
    const s = this.src; if (!s) return;
    const { axis, head, amp, hz, wave, stiff, pulse } = this.st, c = this.cv.getContext('2d')!;
    const w = s.width, h = s.height, px = Math.round(w * PAD), py = Math.round(h * PAD);
    c.clearRect(0, 0, this.cv.width, this.cv.height);
    if (reduced) { c.drawImage(s, px, py); return; }
    const len = axis === 'x' ? w : h, cross = axis === 'x' ? h : w, step = Math.max(2, Math.round(len / (tune.lite ? 36 : 64))), a = amp * cross, ph = t * hz * 6.283 + this.phase;
    const beat = pulse ? Math.sin(ph * 0.9) : 0;
    for (let i = 0; i < len; i += step) {
      const n = Math.min(step, len - i), u = head ? 1 - i / len : i / len;
      const k = Math.max(0, (u - stiff) / (1 - stiff)), off = a * k ** 1.5 * Math.sin(ph - u * wave);
      if (axis === 'x') c.drawImage(s, i, 0, n, h, px + i, py + off, n, h);
      else {
        const sc = pulse ? 1 + pulse * beat * (1 - k) - pulse * 0.6 * beat * k : 1; // the jellyfish bell opens and closes
        c.drawImage(s, 0, i, w, n, px + off + (w * (1 - sc)) / 2, py + i, w * sc, n);
      }
    }
  }

  destroy() { this.dead = true; this.near = false; this.sync(); this.io.disconnect(); removeEventListener('resize', this.resize); }
}
