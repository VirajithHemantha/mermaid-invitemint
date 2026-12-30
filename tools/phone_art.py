"""Makes the lighter phone set, static/art/s/, from static/art/. Run after adding or changing a picture there."""
import pathlib
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ART = pathlib.Path('static/art'); OUT = ART / 's'
SCENES = {'kingdom', 'reef', 'path', 'garden', 'cove', 'paradise'}

def one(p):
    im = Image.open(p); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB'); w, h = im.size; to = OUT / p.name
    k = 1 if w < 200 or p.stem.endswith(('-blur', '-hole')) else 0.85 if p.stem in SCENES else 0.72 if w >= 800 else 0.8
    if k < 1: im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
    im.save(to, quality=74, alpha_quality=80, method=6)
    if to.stat().st_size >= p.stat().st_size: to.write_bytes(p.read_bytes())

def main():
    OUT.mkdir(exist_ok=True); files = list(ART.glob('*.webp'))
    with ThreadPoolExecutor(6) as ex: list(ex.map(one, files))
    kb = lambda d: sum(f.stat().st_size for f in d.glob('*.webp')) // 1024
    print(len(files), 'pictures', kb(ART), 'KB ->', kb(OUT), 'KB for phones')

if __name__ == '__main__': main()
