"""Cuts the original art sheets in public/mermaid/ into optimised WebP sprites in static/art/.
Run from the project root:  python tools/build_art.py   (needs pillow, numpy, opencv-python)
"""
import json, pathlib
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
from PIL import Image

SRC, OUT, PHOTOS = pathlib.Path('public/mermaid'), pathlib.Path('static/art'), pathlib.Path('static/photos')
for p in (OUT, PHOTOS): p.mkdir(parents=True, exist_ok=True)
sizes, holes = {}, {}

def load(name):
    return np.array(Image.open(next(SRC.glob(f'{name}*.png'))).convert('RGBA'))

def clean(arr, lo=46):
    """Drop the faint halo around the artwork, keep its soft edge."""
    out = arr.copy()
    out[..., 3] = np.clip((arr[..., 3].astype(float) - lo) * 255 / (247 - lo), 0, 255).astype('uint8')
    return out

def save(name, arr, maxw=None, q=86):
    im = Image.fromarray(arr)
    if maxw and im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(OUT / f'{name}.webp', quality=q, alpha_quality=92, method=5)
    sizes[name] = im.size

def trim(arr, t=10):
    ys, xs = np.where(arr[..., 3] > t)
    return arr[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def cut(sheet, box, join=9, lo=46):
    """Crop one sprite, keeping only the blobs whose bounding box lies inside `box`."""
    x, y, w, h = box
    m = cv2.dilate((sheet[..., 3] > 70).astype('uint8'), np.ones((join, join)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    keep = np.zeros(n, bool)
    for k in range(1, n):
        a, b, c, d = st[k][:4]
        keep[k] = a >= x - 4 and b >= y - 4 and a + c <= x + w + 4 and b + d <= y + h + 4
    out = clean(sheet, lo)
    out[..., 3] *= cv2.dilate(keep[lab].astype('uint8'), np.ones((3, 3)))
    return trim(out)

def soft(sheet, box, name, feather=22, maxw=None):
    """Glows and rays keep their faint alpha: a plain crop with feathered edges."""
    x, y, w, h = box
    c = sheet[y:y + h, x:x + w].copy()
    e = np.minimum(np.minimum(np.arange(h), np.arange(h)[::-1])[:, None], np.minimum(np.arange(w), np.arange(w)[::-1])[None])
    c[..., 3] = np.where(c[..., 3] < 6, 0, c[..., 3] * np.clip(e / feather, 0, 1))
    save(name, trim(c, 4), maxw)

def hole(name, arr, maxw):
    """Find the opening of a photo frame; write a mask slightly larger than it, so the photo tucks under the rim."""
    a = (arr[..., 3] < 120).astype('uint8')
    h, w = a.shape
    _, lab, st, _ = cv2.connectedComponentsWithStats(a, connectivity=4)
    m = (lab == lab[int(h * .47), w // 2]).astype('uint8')
    cnt, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    m = np.zeros_like(m); cv2.drawContours(m, [max(cnt, key=cv2.contourArea)], -1, 1, -1)
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    x, y, bw, bh = cv2.boundingRect(m)
    holes[name] = [round(v, 2) for v in (x / w * 100, y / h * 100, bw / w * 100, bh / h * 100)]
    mask = cv2.GaussianBlur(m[y:y + bh, x:x + bw] * 255, (0, 0), 1.2)
    save(f'{name}-hole', np.dstack([np.full_like(mask, 255)] * 3 + [mask]), 420, 80)
    save(name, arr, maxw)

def mermaids():
    s = load('Cute Mermaid Sticker Pose Set')
    for k, b in dict(hello=(13, 2, 390, 420), left=(431, 1, 439, 384), right=(881, 2, 454, 400), up=(1374, 2, 391, 440),
                     dive=(13, 433, 442, 435), sit=(491, 404, 316, 472), wave=(901, 409, 365, 462), nap=(1313, 451, 439, 424)).items():
        save(f'm-{k}', cut(s, b), q=90)
    save('sleeping', trim(clean(load('Sleeping Mermaid in a Pearl Shell'))), 1200)

def creatures():
    s = load('Kawaii Iridescent Fish Sticker Set')
    for k, b in dict(f1=(6, 12, 443, 384), f2=(458, 0, 414, 414), f3=(883, 13, 433, 356), f4=(1322, 12, 446, 400), f5=(0, 438, 426, 404),
                     f6=(446, 438, 413, 405), f7=(870, 460, 460, 357), f8=(1345, 453, 429, 401)).items(): save(k, cut(s, b), 300)
    s = load('Adorable Pastel Sea Turtles')
    for k, b in dict(front=(10, 41, 516, 331), left=(508, 21, 474, 398), right=(985, 31, 529, 374), up=(33, 436, 470, 526),
                     hello=(487, 443, 451, 507), nap=(969, 578, 560, 302)).items(): save(f't-{k}', cut(s, b), 380)
    s = load('Sparkling Pastel Jellyfish Friends')
    for i, b in enumerate([(39, 4, 465, 486), (511, 4, 476, 463), (1039, 5, 447, 479), (60, 501, 411, 511), (532, 483, 457, 532), (1059, 485, 438, 518)], 1):
        save(f'j{i}', cut(s, b), 320)
    s = load('Adorable Pastel Sea Creature Collection')
    for k, b in dict(octo1=(30, 2, 544, 483), horse1=(580, 0, 355, 496), crab1=(993, 49, 518, 422), octo2=(29, 523, 557, 488),
                     horse2=(597, 498, 356, 516), crab2=(996, 566, 524, 413)).items(): save(k, cut(s, b), 380)

def garden():
    s = load('Pastel Undersea Coral and Pearl Collection')
    for k, b in dict(coral1=(23, 12, 356, 285), coral2=(396, 11, 360, 285), coral3=(784, 17, 338, 278), weed=(1156, 10, 298, 289),
                     coral4=(13, 310, 338, 246), sprig=(372, 314, 279, 248), reef_l=(688, 271, 347, 292), reef_r=(1147, 187, 378, 386),
                     shell1=(9, 576, 283, 244), shell2=(301, 622, 209, 185), shell3=(522, 623, 208, 179), conch=(729, 601, 270, 210),
                     cone=(991, 610, 206, 207), shell4=(1190, 654, 168, 145), shell5=(1364, 676, 149, 119), pearl_m=(23, 853, 162, 157),
                     strand=(456, 877, 372, 102), star1=(830, 817, 212, 185), star2=(1053, 807, 218, 200), pearls=(1264, 834, 259, 169)).items():
        save(k, cut(s, b, 3))
    s = load('Iridescent Underwater Bubble Overlays')
    for k, b in dict(b1=(43, 23, 211, 193), b2=(308, 49, 122, 114)).items():
        x, y, w, h = b
        save(k, trim(s[y:y + h, x:x + w], 8), 200)
    soft(s, (690, 634, 412, 178), 'goldstars')
    soft(s, (10, 836, 400, 172), 'swirl1'); soft(s, (766, 790, 366, 210), 'swirl2')

def frames():
    s = load('Pastel Ocean Frame Collection')
    for i, b in enumerate([(17, 1, 514, 497), (549, 0, 457, 486), (1072, 0, 451, 481), (24, 505, 501, 488), (519, 495, 510, 510), (1056, 481, 467, 515)], 1):
        hole(f'frame{i}', cut(s, b, 5), None)
    hole('portrait', trim(clean(load('Iridescent Baroque Seashell Frame'), 60)), 1100)
    save('letter', trim(clean(load('Iridescent Mermaid Shell Frame'))), 1000)
    # taller stationery for the form: one repeat of the scalloped edge, nothing is stretched
    a = clean(load('Pearlescent Ocean Shell Invitation Frame')); y, d, n = 560, 456, 14
    top, bot = a[:y + d + n].copy(), a[y - n:].copy()
    k = np.linspace(0, 1, 2 * n)[:, None, None]
    top[-2 * n:] = (top[-2 * n:] * (1 - k) + bot[:2 * n] * k).astype('uint8')
    save('stationery', trim(np.vstack([top, bot[2 * n:]])), 1000)

def shells():
    box = (slice(0, 1064), slice(132, 1308))   # same crop for both, so they line up exactly
    closed, opened = clean(load('Ornate Pearlescent Seashell Treasure'))[box], clean(load('Ornate Iridescent Pearl Shell Shrine'))[box]
    save('shell-closed', closed, 1000); save('shell-open', opened, 1000)
    cx, cy, r = 724 - 132, 643, 149
    yy, xx = np.mgrid[:opened.shape[0], :opened.shape[1]]
    dist = np.hypot(xx - cx, yy - cy)
    pearl = opened.copy(); pearl[..., 3] = np.clip((r - dist) * 128, 0, 255).astype('uint8')
    # the cushion covers the pearl's lowest edge in the painting: continue the pearl's own colours down over it
    lo = cy + 84
    fill = np.repeat(cv2.GaussianBlur(pearl[lo - 6:lo - 5, :, :3], (0, 0), 9).astype(float), pearl.shape[0], 0)
    k = np.clip((yy - lo) / 65, 0, 1)[..., None] * .7
    fill = fill * (1 - k) + np.array([255, 232, 205]) * k
    k = np.clip((yy - lo + 22) / 22, 0, 1)[..., None]
    pearl[..., :3] = pearl[..., :3] * (1 - k) + fill * k
    save('shell-pearl', trim(pearl), 330)
    # the shell after the pearl has left: fill the gap and leave a warm glow
    m = (dist < r + 9).astype('uint8') * 255
    rgb = cv2.inpaint(opened[..., :3].copy(), m, 9, cv2.INPAINT_TELEA).astype(float)
    blur = cv2.GaussianBlur(rgb, (0, 0), 16)
    w = np.clip((r + 9 - dist) / 14, 0, 1)[..., None]
    rgb = rgb * (1 - w) + blur * w
    g = (np.exp(-(((xx - cx) / 190) ** 2 + ((yy - cy - 40) / 130) ** 2)) * .75)[..., None]
    rgb = rgb * (1 - g) + np.array([255, 240, 214]) * g
    empty = opened.copy(); empty[..., :3] = np.clip(rgb, 0, 255); save('shell-empty', empty, 1000)
    save('pearl', trim(clean(load('Iridescent Pearl Sphere Glow'), 60)), 900)
    save('count-shell', trim(clean(load('Iridescent Pearl Seashell Treasure'))), 560)

def big():
    save('one', trim(clean(load('Mermaid Pearl Number One'))), 720)
    save('cake', trim(clean(load('Pastel Mermaid First Birthday Cake'))), 900)
    save('palace', trim(clean(load('Opalescent Seashell Palace'))), 1200)
    save('chest', trim(clean(load('Enchanted Undersea Treasure Chest'))), 1000)

def scenes():
    for k, n in dict(garden='Dreamy Underwater Coral Garden', reef='Magical Pearl Reef Underwater Scene', paradise='Pearl Reef Underwater Paradise',
                     path='Enchanted Pearl Coral Pathway', cove='Dreamy Pastel Underwater Cove').items():
        im = Image.open(SRC / f'{n}.png').convert('RGB')
        im.save(OUT / f'{k}.webp', quality=80, method=5)
        small = cv2.GaussianBlur(np.array(im.resize((94, 167), Image.LANCZOS)), (0, 0), 5)
        Image.fromarray(small).save(OUT / f'{k}-blur.webp', quality=70)
        sizes[k] = im.size

def intro():
    """The opening scene: palace view, gold arch, princess poses, treasure shell, portal and light effects."""
    im = Image.open(SRC / 'Pearlescent Underwater Palace Reef.png').convert('RGB')
    im.save(OUT / 'kingdom.webp', quality=84, method=5); sizes['kingdom'] = im.size
    Image.fromarray(cv2.GaussianBlur(np.array(im.resize((94, 167), Image.LANCZOS)), (0, 0), 5)).save(OUT / 'kingdom-blur.webp', quality=70)
    save('arch', trim(clean(load('Mermaid Pearl Baroque Arch Border'), 30)))
    s = load('Six Sparkling Chibi Mermaid Poses')
    for i, k in enumerate(('right', 'left', 'curious')): save(f'p-{k}', biggest(s, (i % 2) * 768, (0, 330)[i // 2], 768, 340), 560, 90)
    pair = biggest(s, 768, 330, 768, 700, 9)     # these two nearly touch: part them where the row between is emptiest
    h = len(pair); cutrow = int(h * .42) + int((pair[int(h * .42):int(h * .54), :, 3] > 60).sum(1).argmin())
    save('p-point', biggest(pair[:cutrow], 0, 0, 9999, 9999, 3), 560, 90); save('p-magic', trim(pair[cutrow:], 40), 560, 90)
    save('p-reach', biggest(s, 0, 640, 768, 380), 560, 90)
    s = clean(load('Ornate Iridescent Seashell Pair'))
    a, b = trim(s[:, :870]), trim(s[:, 870:])   # same base on the same ground line: pad the closed one to match
    w = max(a.shape[1], b.shape[1]); h = max(a.shape[0], b.shape[0])
    for k, v in (('treasure-closed', a), ('treasure-open', b)):
        c = np.zeros((h, w, 4), 'uint8'); x = (w - v.shape[1]) // 2; c[h - v.shape[0]:, x:x + v.shape[1]] = v; save(k, c, 900, 90)
    save('name-pearl', trim(clean(load('Iridescent Pearl Sphere with Sparkling Highlights'), 60)), 860)
    s = load('Iridescent Magical Portal and Sparkle Trails')
    halo(s, (0, 0, 1000, 1024), 'portal', 900); halo(s, (1000, 240, 520, 330), 'trail-spiral'); halo(s, (1000, 690, 536, 334), 'trail-arc')
    s = load('Pearl Mermaid Reef Ornament Set')
    for k, x in (('corner2_l', 0), ('corner2_r', 768)): save(k, biggest(s, x, 360, 768, 664), 640)
    save('banner', trim(clean(load('Iridescent Pearl Filigree Banner'))), 1100)
    s = load('Luminous Underwater Light Effects Collection')
    for k, b in dict(rays=(0, 0, 768, 560), ring=(800, 20, 680, 560), caustic=(0, 600, 768, 424), burst=(768, 540, 768, 484)).items(): soft(s, b, f'fx-{k}', 30, 620)

def halo(sheet, box, name, maxw=None):
    """A glowing sprite with its own soft halo, without its neighbours or the sheet's haze."""
    x, y, w, h = box; c = sheet[y:y + h, x:x + w].copy(); a = c[..., 3]
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate((a > 90).astype('uint8'), np.ones((13, 13))))
    m = (lab == 1 + st[1:, 4].argmax()).astype('uint8')
    m = cv2.GaussianBlur(cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21))).astype('float32'), (0, 0), 6)
    c[..., 3] = (np.clip((a.astype(float) - 26) * 255 / 229, 0, 255) * m).astype('uint8'); save(name, trim(c, 5), maxw)

def biggest(sheet, x, y, w, h, join=9):
    """The largest sprite whose centre lies in the given cell."""
    m = cv2.dilate((sheet[..., 3] > 70).astype('uint8'), np.ones((join, join)))
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    k = max((k for k in range(1, n) if x <= cen[k][0] < x + w and y <= cen[k][1] < y + h), key=lambda k: st[k][4])
    out = clean(sheet); out[..., 3] *= cv2.dilate((lab == k).astype('uint8'), np.ones((3, 3)))
    return trim(out)

def photos():
    """Sample pictures only: replace the files in static/photos/ with the family's own."""
    p = load('Pearl-Adorned Baby Mermaid Princess'); w, h, top = 1174, 960, 46
    water = Image.open(SRC / 'Pearl Reef Underwater Paradise.png').convert('RGBA').crop((180, 380, 760, 855)).resize((w, h), Image.LANCZOS)
    water = Image.fromarray(cv2.GaussianBlur(np.array(water), (0, 0), 12))
    layer = Image.new('RGBA', (w, h)); layer.paste(Image.fromarray(clean(p)), (0, top))
    Image.alpha_composite(water, layer).convert('RGB').resize((960, 785), Image.LANCZOS).save(PHOTOS / 'baby.webp', quality=82, method=6)
    # month order, youngest first; the optional box trims app icons and white borders
    order = ['download (62)', 'download (60)', 'download (61)', 'h', 'hj', 'download (63)', 'gd', ('hh', (4, 8, 732, 838)), 'WondersKidsFashion', ('nh', (6, 5, 730, 870))]
    for i, n in enumerate(order, 1):
        n, box = n if isinstance(n, tuple) else (n, None)
        im = Image.open(SRC / f'pre/{n}.jpg').convert('RGB')
        (im.crop(box) if box else im).save(PHOTOS / f'month-{i:02d}.webp', quality=86, method=5)
    im = Image.open(SRC / 'Golden Sunset at The Kingsbury.png').convert('RGB'); im.thumbnail((1200, 1200), Image.LANCZOS); im.save(PHOTOS / 'venue.webp', quality=78, method=6)

if __name__ == '__main__':
    with ThreadPoolExecutor(6) as ex:
        for f in [ex.submit(j) for j in (mermaids, creatures, garden, frames, shells, big, scenes, intro, photos)]: f.result()
    icon = trim(clean(load('Cute Mermaid Sticker Pose Set'))[0:300, 13:403]); im = Image.fromarray(icon); im.thumbnail((96, 96)); im.save(OUT / 'icon.webp')
    pathlib.Path('src/art-sizes.json').write_text(json.dumps({'sizes': sizes, 'holes': holes}, indent=1, sort_keys=True))
    import phone_art; phone_art.main()
    print(len(sizes), 'sprites', sum(p.stat().st_size for p in OUT.glob('*')) // 1024, 'KB')
