import { art } from './art';

/** Quietly fetches the rest of the invitation while the guest is still enjoying the opening. */
const keep: HTMLImageElement[] = []; // held so the browser keeps them ready

/** Resolves when every picture matching `sel` can be painted, or after `max` ms at the latest. */
export function painted(sel: string, max: number): Promise<unknown> {
  const all = [...document.querySelectorAll<HTMLImageElement>(sel)].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); });
  return Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, max))]);
}

/** Painted view behind each section, see TRIP in Stage.tsx. */
const VIEW: Record<string, string> = { hero: 'reef', invitation: 'paradise', journey: 'path', countdown: 'cove', details: 'garden' };

let started = false;
export async function preloadRest() {
  if (started || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  started = true;
  // in the order the guest will meet them, four at a time, behind anything more urgent
  const urls = new Set<string>([art('reef'), ...['m-right', 'm-left', 'm-hello', 'm-wave', 'f5', 'f6', 'f8'].map(art)]);
  for (const s of document.querySelectorAll<HTMLElement>('main > *')) {
    if (VIEW[s.id]) urls.add(art(VIEW[s.id]));
    s.querySelectorAll<HTMLElement>('img, .photo, [data-sprite]').forEach((e) => {
      const hole = e.classList.contains('photo') && /url\("?([^")]+)/.exec(e.style.maskImage || e.style.webkitMaskImage);
      const u = e.dataset.sprite ? art(e.dataset.sprite) : hole ? hole[1] : e.getAttribute('src');
      if (u) urls.add(u);
    });
  }
  const queue = [...urls];
  const worker = async () => {
    for (let u = queue.shift(); u; u = queue.shift()) await new Promise<void>((ok) => {
      const i = new Image(); i.decoding = 'async'; i.fetchPriority = 'low'; i.onload = i.onerror = () => ok(); i.src = u!; keep.push(i);
    });
  };
  await Promise.all([1, 2, 3, 4].map(worker));
}
