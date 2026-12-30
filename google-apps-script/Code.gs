/**
 * RSVP → Google Sheet, for static hosting (Vercel, Netlify, GitHub Pages…).
 * 1. Create a new Google Sheet → Extensions → Apps Script → paste this file.
 * 2. Deploy → New deployment → Web app. Execute as: Me. Who has access: Anyone.
 * 3. Put the /exec URL in static/invitation.json → rsvp.endpoint
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents);
    var name = String(d.name || '').trim().slice(0, 80);
    if (!name || (d.attending !== 'yes' && d.attending !== 'no')) return reply({ ok: false, error: 'Missing details' });
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(['Received', 'Name', 'Attending', 'Guests', 'Birthday wish']);
    var guests = d.attending === 'yes' ? Math.max(1, Math.min(50, Number(d.guests) || 1)) : 0;
    sheet.appendRow([new Date(), safe(name), d.attending, guests, safe(String(d.wish || '').slice(0, 500))]);
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
function safe(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
