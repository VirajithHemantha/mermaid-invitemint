// Stores each RSVP as a row in data/rsvps.csv (opens directly in Excel / Google Sheets).
import { appendFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';

const FILE = path.resolve(process.env.RSVP_FILE || 'data/rsvps.csv');
const cell = (v) => {
  let s = String(v ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t]/.test(s)) s = `'${s}`; // stop spreadsheets running guest text as a formula
  return `"${s.replace(/"/g, '""')}"`;
};

export function validate(body) {
  const name = String(body?.name ?? '').trim().slice(0, 80);
  if (!name) return { error: 'Please add your name.' };
  if (!['yes', 'no'].includes(body.attending)) return { error: 'Please choose whether you can attend.' };
  const guests = body.attending === 'yes' ? Math.trunc(Number(body.guests)) : 0;
  if (body.attending === 'yes' && !(guests >= 1 && guests <= 50)) return { error: 'Please check the number of guests.' };
  return { name, attending: body.attending, guests, wish: String(body.wish ?? '').trim().slice(0, 500) };
}

export async function handleRsvp(req, res) {
  const send = (code, data) => {
    res.writeHead(code, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };
  if (req.method !== 'POST') return send(405, { ok: false, error: 'POST only' });
  try {
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 10_000) return send(413, { ok: false, error: 'Too long' });
    }
    let body;
    try { body = JSON.parse(raw); } catch { return send(400, { ok: false, error: 'Invalid request' }); }
    const r = validate(body);
    if (r.error) return send(400, { ok: false, error: r.error });
    await mkdir(path.dirname(FILE), { recursive: true });
    const isNew = await access(FILE).then(() => false, () => true);
    const row = [new Date().toISOString(), r.name, r.attending, r.guests, r.wish].map(cell).join(',') + '\n';
    await appendFile(FILE, (isNew ? '\ufeffReceived,Name,Attending,Guests,Birthday wish\n' : '') + row, 'utf8');
    send(200, { ok: true });
  } catch (e) {
    console.error('RSVP could not be saved:', e);
    send(500, { ok: false, error: 'Could not save' });
  }
}
