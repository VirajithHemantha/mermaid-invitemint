# Our Little Mermaid's Magical Kingdom

A mobile-first animated first-birthday invitation (React, Vite, GSAP).

```
npm install
npm run dev      # http://localhost:3000
npm run build
npm start        # serves dist/ and stores RSVPs
```

## Make it yours

Everything personal is in **`static/invitation.json`**. It currently holds **sample details** (Aaradhya, 20 February 2027, The Kingsbury).
Leave a value as `""` if you don't know it yet; the page shows a marked gap such as `[Venue Name]`.

| Field | Format |
| --- | --- |
| `event.date`, `startTime`, `endTime` | `2027-02-20`, `16:00` (24-hour). Leave `endTime` empty to show "4:00 PM onwards" |
| `event.utcOffset` | Party's time zone, e.g. `+05:30`, so the countdown is right for guests abroad |
| `baby.photo`, `months[].photo`, `venue.photo` | Put pictures in `static/photos/`, then write `/photos/file.jpg`. About 1000px wide is plenty |
| `photoFocus`, `focus` | Which part of the photo stays in view, e.g. `50% 30%` |
| `venue.address` | Use `\n` to start a new line |
| `venue.mapsUrl` | Optional Google Maps share link; otherwise directions search for the venue name and address |
| `music.file` | Optional, e.g. `/music.mp3`; empty plays the built-in lullaby |

**Guest names:** send each guest their own link, e.g. `https://your-site/?to=Aunty%20Nimali`.

**Months:** the journey shows one frame for every entry in `months`, so add or remove entries to change how many there are.

## RSVPs

- **Own server** (`npm start`) or local development: replies are saved to `data/rsvps.csv`.
- **Static hosting** (Vercel, Netlify): follow the steps in `google-apps-script/Code.gs` to save replies to a Google Sheet, then put its URL in `rsvp.endpoint`. Until then the form shows an error instead of pretending it worked.

## Folders

- `static/` is what gets published.
- Phones load lighter pictures from `static/art/s/`. After changing anything in `static/art/`, run `python tools/phone_art.py`.
- `public/mermaid/` holds the original art sheets. It is **not** published.
- `tools/build_art.py` cuts the sheets into the sprites in `static/art/`. It also rewrites the **sample** pictures `baby.webp` and `month-01` to `month-10` in `static/photos/`, so save the family's photos under other names.
- `src/warp.ts` makes the fins, tails, tentacles and seaweed move.
