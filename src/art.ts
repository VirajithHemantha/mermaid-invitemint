/** Phones get their own lighter copies of the artwork (tools/phone_art.py). The query matches index.html and index.css. */
export const small = matchMedia('(max-width: 600px)').matches;
export const art = (n: string) => `/art/${small ? 's/' : ''}${n}.webp`;
