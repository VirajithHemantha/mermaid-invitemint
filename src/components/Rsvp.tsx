import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Config } from '../config';
import { burst, gsap, reduced, useSeen } from '../motion';
import { Art, follow, Reef, Swimmer, type Puppet } from './Art';

export function Rsvp({ c, guest, chime }: { c: Config; guest: string; chime: () => void }) {
  const ref = useSeen<HTMLDivElement>(0.05), thanks = useRef<HTMLDivElement>(null), chest = useRef<HTMLDivElement>(null), mer = useRef<HTMLDivElement>(null), api = useRef<Puppet>(null);
  const [name, setName] = useState(guest);
  const [going, setGoing] = useState<'yes' | 'no' | ''>('');
  const [guests, setGuests] = useState(1);
  const [wish, setWish] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  const max = c.rsvp.maxGuests || 10;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state === 'sending') return;
    if (!name.trim()) return setError('Please add your name.');
    if (!going) return setError('Please let us know if you can come.');
    setError(''); setState('sending');
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      // text/plain keeps this a simple request, which Google Apps Script needs. The reply is always checked.
      const res = await fetch(c.rsvp.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ name: name.trim(), attending: going, guests: going === 'yes' ? guests : 0, wish: wish.trim() }), signal: stop.signal });
      const out = await res.json();
      if (!res.ok || !out.ok) throw new Error(out.error || `HTTP ${res.status}`);
      setState('done');
    } catch (err) {
      console.error('RSVP failed:', err);
      setState('idle'); setError("Your RSVP didn't reach us. Please check your connection and try again.");
    } finally { clearTimeout(timer); }
  };

  useEffect(() => {
    if (state !== 'done') return;
    const el = thanks.current!;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    chime();
    if (reduced) { api.current?.pose('hello'); return; }
    const m = mer.current!, W = el.clientWidth, steer = follow(m, api), cy = el.clientHeight * 0.62;
    const ctx = gsap.context(() => {
      gsap.from('.ty-text', { autoAlpha: 0, y: 24, scale: 0.8, duration: 1, delay: 1.2, ease: 'back.out(1.6)' });
      gsap.to(chest.current!.querySelector('.chest-art'), { keyframes: { rotation: [0, -1.5, 1.5, -2, 2, 0], scale: [1, 1.01, 1.02, 1.03, 1.02, 1] }, duration: 0.9 });
      // up out of the chest, then happy loops
      gsap.timeline()
        .fromTo(m, { x: 0, y: el.clientHeight + 90, scale: 0.3, autoAlpha: 0 }, { y: cy, scale: 1, autoAlpha: 1, duration: 1.7, delay: 0.5, ease: 'power2.out', onUpdate: steer })
        .call(() => api.current?.pose('wave')).to(m, { y: cy - 8, duration: 1 })
        .to(m, { motionPath: { path: [{ x: 0, y: cy - 8 }, { x: W * 0.3, y: cy - 34 }, { x: W * 0.24, y: cy + 34 }, { x: 0, y: cy }, { x: -W * 0.3, y: cy - 34 }, { x: -W * 0.24, y: cy + 34 }, { x: 0, y: cy - 8 }], curviness: 1.3 }, duration: 8.5, repeat: -1, repeatDelay: 1, ease: 'sine.inOut', onUpdate: steer });
    }, el);
    const pop = (pearls: number) => () => { const r = chest.current!.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.4, { pearls, bubbles: 22, dust: 34, spread: r.width * 0.26, power: 1 }); };
    const ids = [setTimeout(pop(16), 650), setTimeout(pop(22), 1400), setTimeout(pop(12), 2500)];
    return () => { ctx.revert(); ids.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <section id="rsvp" className="sec">
      <Reef side="l" extra="coral3" style={{ top: 0 }} /><Reef side="r" extra="coral1" style={{ top: 0 }} />
      <div ref={ref} className="rsvp">
        {state === 'done' ? (
          <div className="thanks" ref={thanks} tabIndex={-1} role="status">
            <p className="ty-text">{going === 'yes' ? 'Sea You at the Party!' : <>We'll Miss You!<small>Thank you for letting us know.</small></>}</p>
            <div className="ty-mer" ref={mer}><Swimmer who="mermaid" first="hello" api={api} /></div>
          </div>
        ) : (
          <div className="paper">
            <Art n="stationery" className="paper-art" />
            <form onSubmit={submit} noValidate>
              <h2>Will You Make a Splash?</h2>
              <label className="field"><span>Your name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" required aria-invalid={!!error && !name.trim()} />
              </label>
              <fieldset>
                <legend>Will you be there?</legend>
                <div className="picks">
                  {([['yes', 'Attending', 'f1'], ['no', 'Unable to attend', 't-nap']] as const).map(([v, t, art]) => (
                    <label key={v} className={`pick ${going === v ? 'on' : ''}`}>
                      <input type="radio" name="attending" value={v} checked={going === v} onChange={() => { setGoing(v); setError(''); }} />
                      <Art n={art} /><b>{t}</b>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className={`field ${going === 'no' ? 'mute' : ''}`}><span id="gl">Number of guests</span>
                <div className="stepper" role="group" aria-labelledby="gl">
                  <button type="button" onClick={() => setGuests(Math.max(1, guests - 1))} disabled={guests <= 1 || going === 'no'} aria-label="Fewer guests">−</button>
                  <output aria-live="polite">{going === 'no' ? 0 : guests}</output>
                  <button type="button" onClick={() => setGuests(Math.min(max, guests + 1))} disabled={guests >= max || going === 'no'} aria-label="More guests">+</button>
                </div>
              </div>
              <label className="field"><span>A birthday wish <small>(optional)</small></span>
                <textarea rows={2} value={wish} onChange={(e) => setWish(e.target.value)} maxLength={500} />
              </label>
              {error && <p className="err" role="alert">{error}</p>}
              <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Count Me In!'}</button>
            </form>
          </div>
        )}
        <div className="chest" ref={chest}><span className="chest-glow" /><Art n="chest" className="chest-art" /></div>
      </div>
    </section>
  );
}
