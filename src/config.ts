export interface Photo { photo: string; focus?: string }
export interface Config {
  baby: { name: string; photo: string; photoFocus?: string };
  event: { date: string; startTime: string; endTime: string; utcOffset: string };
  venue: { name: string; address: string; photo: string; photoFocus?: string; mapsUrl: string };
  months: Photo[];
  guestFallback: string;
  rsvp: { endpoint: string; maxGuests: number };
  music: { file: string; volume: number };
}

/** All personal details live in static/invitation.json; nothing is invented here. */
export async function loadConfig(): Promise<Config> {
  const res = await fetch('/invitation.json');
  if (!res.ok) throw new Error(`invitation.json: ${res.status}`);
  return res.json();
}

/** Personal links: https://your-site/?to=Aunty%20Nimali */
export function guestName(c: Config): { name: string; personal: boolean } {
  const p = new URLSearchParams(location.search);
  const name = (p.get('to') || p.get('guest') || '').trim().slice(0, 60);
  return { name: name || c.guestFallback || 'Guest', personal: !!name };
}

const time24 = /^([01]\d|2[0-3]):[0-5]\d$/;

export function eventInfo(c: Config) {
  const { date, startTime, endTime, utcOffset } = c.event;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date));
  const start = time24.test(startTime) ? startTime : '';
  const end = time24.test(endTime) ? endTime : '';
  const offset = /^[+-]\d{2}:\d{2}$/.test(utcOffset) ? utcOffset : '';
  const target = validDate ? new Date(`${date}T${start || '00:00'}:00${offset}`) : null;
  const part = (o: Intl.DateTimeFormatOptions) => new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', o);
  const dayText = validDate ? part({ day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const dateText = validDate ? `${part({ weekday: 'long' })}, ${dayText}` : '';
  const fmt = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  };
  const timeText = start ? fmt(start) + (end ? ` to ${fmt(end)}` : ' onwards') : '';
  return { date: validDate ? date : '', start, end, offset, target, dayText, dateText, timeText };
}

export function mapsLink(c: Config) {
  const { mapsUrl, name, address } = c.venue;
  if (/^https:\/\//.test(mapsUrl)) return mapsUrl;
  const q = [name, address].filter(Boolean).join(', ').replace(/\n/g, ', ');
  return address ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}` : '';
}

export function calendarLinks(c: Config) {
  const e = eventInfo(c);
  if (!e.date) return null;
  const title = c.baby.name ? `${c.baby.name}'s First Birthday` : 'First Birthday Celebration';
  const place = [c.venue.name, c.venue.address].filter(Boolean).join(', ').replace(/\n/g, ', ');
  const day = (d: string, add = 0) => {
    const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + add);
    return x.toISOString().slice(0, 10).replace(/-/g, '');
  };
  // With a UTC offset the moment is exact; without one it stays "local time at the party".
  const stamp = (t: string) => e.offset
    ? new Date(`${e.date}T${t}:00${e.offset}`).toISOString().replace(/[-:]|\.\d{3}/g, '')
    : `${day(e.date)}T${t.replace(':', '')}00`;
  const from = e.start ? stamp(e.start) : day(e.date);
  const to = e.start ? stamp(e.end && e.end > e.start ? e.end : e.start) : day(e.date, 1);

  const google = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${from}/${to}`, location: place });
  const esc = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  const kind = e.start ? '' : ';VALUE=DATE';
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Little Mermaid Birthday//EN', 'BEGIN:VEVENT',
    `UID:${e.date}-first-birthday@littlemermaid`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART${kind}:${from}`, ...(e.start && to === from ? [] : [`DTEND${kind}:${to}`]),
    `SUMMARY:${esc(title)}`, ...(place ? [`LOCATION:${esc(place)}`] : []), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return { google, ics };
}
