import { useEffect, useRef, useState } from 'react';
import type { Config } from '../config';
import { gsap, reduced, useSeen } from '../motion';
import { follow, Frame, Reef, Swimmer, type Puppet } from './Art';

const ORDER = [5, 2, 4, 1, 3, 6];
const FRIENDS = ['t-hello', 'horse1', 'f1', 'octo1', 'j4', 'crab2', 'f3', 'horse2'];
const label = (i: number) => `Month ${String(i + 1).padStart(2, '0')}`;

function Month({ i, c, open }: { i: number; c: Config; open: () => void }) {
  const ref = useSeen<HTMLLIElement>(0.25);
  const m = c.months[i];
  const frame = <Frame n={`frame${ORDER[i % 6]}`} src={m?.photo || ''} focus={m?.focus} alt={`${c.baby.name || 'Baby'}, ${label(i).toLowerCase()}`} empty="Photo to come" friend={FRIENDS[i % 8]} />;
  return (
    <li ref={ref} className={`month ${i % 2 ? 'right' : 'left'}`}>
      <div className="month-in"><div className="month-bob" style={{ animationDuration: `${5 + (i % 4) * 0.8}s`, animationDelay: `${-i * 1.3}s` }}>
        {m?.photo ? <button className="month-btn" onClick={open} aria-label={`View ${label(i)} photo larger`}>{frame}</button> : frame}
        <span className="month-label">{label(i)}</span>
      </div></div>
    </li>
  );
}

export function Journey({ c }: { c: Config }) {
  const list = useRef<HTMLOListElement>(null), mer = useRef<HTMLDivElement>(null), api = useRef<Puppet>(null), head = useSeen<HTMLDivElement>(0.4);
  const [d, setD] = useState(''), [box, setBox] = useState([1, 1]), [beads, setBeads] = useState<[number, number, number][]>([]);
  const [view, setView] = useState<number | null>(null);

  // The current threads through the open side of every photo, so nothing ever crosses a face.
  useEffect(() => {
    const el = list.current!;
    let was = '';
    const measure = () => {
      const W = el.clientWidth, H = el.clientHeight;
      if (was === `${W},${H}`) return; was = `${W},${H}`;
      const pts = [...el.querySelectorAll<HTMLElement>('.month')].map((li, i) => [W * (i % 2 ? 0.16 : 0.84), li.offsetTop + li.offsetHeight * 0.45]);
      if (!pts.length) return;
      const curves: number[][] = [[W * 0.5, 0, W * 0.5, pts[0][1] * 0.5, pts[0][0], pts[0][1] * 0.35, pts[0][0], pts[0][1]]];
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], k = (y1 - y0) * 0.55;
        curves.push([x0, y0, x0, y0 + k, x1, y1 - k, x1, y1]);
      }
      const [lx, ly] = pts[pts.length - 1];
      curves.push([lx, ly, lx, ly + (H - ly) * 0.7, W * 0.5, H - (H - ly) * 0.5, W * 0.5, H]);
      const s = `M${W * 0.5},0` + curves.map((c) => ` C${c[2]},${c[3]} ${c[4]},${c[5]} ${c[6]},${c[7]}`).join('');
      // walk the curves by hand: asking an SVG path for hundreds of points froze slower phones for a second or more
      const sway = [0, 5, 2, -5, -1], out: [number, number, number][] = []; let px = W * 0.5, py = 0, run = 9;
      for (const c of curves) for (let j = 1; j <= 160; j++) {
        const t = j / 160, u = 1 - t, a = u * u * u, b = 3 * u * u * t, e = 3 * u * t * t, f = t * t * t;
        const x = a * c[0] + b * c[2] + e * c[4] + f * c[6], y = a * c[1] + b * c[3] + e * c[5] + f * c[7];
        run += Math.hypot(x - px, y - py); px = x; py = y;
        if (run >= 18) { run -= 18; const i = out.length; out.push([x + sway[i % 5], y + sway[(i + 2) % 5] * 0.6, i % 4 === 0 ? 7 : i % 4 === 2 ? 5 : 3.6]); }
      }
      setBeads(out); setBox([W, H]); setD(s);
    };
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!d || reduced) return;
    const steer = follow(mer.current!, api);
    const ctx = gsap.context(() => {
      const st = { trigger: list.current, start: 'top 55%', end: 'bottom 55%', scrub: 1.4 };
      gsap.to(mer.current, { motionPath: { path: d }, ease: 'none', scrollTrigger: st, onUpdate: steer });
      // a sliding window over the finished trail: only transforms move, so nothing is repainted while scrolling
      gsap.fromTo('.tr-win', { yPercent: -100 }, { yPercent: 0, ease: 'none', scrollTrigger: st });
      gsap.fromTo('.tr-win > svg', { yPercent: 100 }, { yPercent: 0, ease: 'none', scrollTrigger: st });
    }, list);
    // when the guest stops scrolling she stops, floats and says hello
    let id = 0; const rest = () => { clearTimeout(id); id = window.setTimeout(() => api.current?.idle(), 1500); };
    addEventListener('scroll', rest, { passive: true });
    return () => { ctx.revert(); clearTimeout(id); removeEventListener('scroll', rest); };
  }, [d, box]);

  const shots = c.months.map((m, i) => ({ ...m, i })).filter((m) => m.photo);
  return (
    <section id="journey" className="sec">
      <Reef side="l" extra="coral3" style={{ top: 0 }} /><Reef side="r" extra="coral2" style={{ top: 0 }} />
      <div ref={head} className="head rv"><h2>12 Months of Little Wonders</h2></div>
      <ol ref={list} className="months">
        <li className="trail" aria-hidden="true">
          <svg viewBox={`0 0 ${box[0]} ${box[1]}`}>
            <defs>
              <radialGradient id="bead" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor="#ffe6ef" /><stop offset="1" stopColor="#cf8fc4" /></radialGradient>
              <radialGradient id="bub" cx=".5" cy=".5" r=".5"><stop offset=".55" stopColor="#fff" stopOpacity=".18" /><stop offset=".88" stopColor="#b49cf5" stopOpacity=".8" /><stop offset="1" stopColor="#fff" stopOpacity=".95" /></radialGradient>
            </defs>
            <g opacity=".5">{beads.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="url(#bub)" />)}</g>
          </svg>
          <div className="tr-win"><svg viewBox={`0 0 ${box[0]} ${box[1]}`}>{beads.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? 'url(#bub)' : 'url(#bead)'} />)}</svg></div>
          <div ref={mer} className="guide"><Swimmer who="mermaid" first="dive" api={api} /></div>
        </li>
        {c.months.map((_, i) => <Month key={i} i={i} c={c} open={() => setView(shots.findIndex((s) => s.i === i))} />)}
      </ol>
      {view !== null && <Lightbox shots={shots} at={view} set={setView} name={c.baby.name} />}
    </section>
  );
}

function Lightbox({ shots, at, set, name }: { shots: { photo: string; i: number }[]; at: number; set: (n: number | null) => void; name: string }) {
  const ref = useRef<HTMLDialogElement>(null), touch = useRef(0);
  useEffect(() => { ref.current!.showModal(); }, []);
  const go = (n: number) => set((at + n + shots.length) % shots.length);
  const s = shots[at];
  return (
    <dialog ref={ref} className="lightbox" aria-label={label(s.i)} onClose={() => set(null)}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current!.close(); }}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 50 && shots.length > 1) go(dx < 0 ? 1 : -1); }}>
      <figure key={s.i}>
        <img src={s.photo} alt={`${name || 'Baby'}, ${label(s.i).toLowerCase()}`} />
        <figcaption>{label(s.i)}</figcaption>
      </figure>
      {shots.length > 1 && <><button className="lb prev" onClick={() => go(-1)} aria-label="Previous photo">‹</button><button className="lb next" onClick={() => go(1)} aria-label="Next photo">›</button></>}
      <button className="lb close" onClick={() => ref.current!.close()} aria-label="Close photo">×</button>
    </dialog>
  );
}
