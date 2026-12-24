import sys, json
from PIL import Image, ImageDraw
out, kol, uk, *nama = sys.argv[1:]; kol, uk = int(kol), int(uk); br = -(-len(nama) // kol); S = Image.new('RGB', (kol * uk, br * uk), (24, 110, 104))
for i, n in enumerate(nama):
    im = Image.open(n).convert('RGBA').resize((uk, uk), Image.LANCZOS); S.paste(im, ((i % kol) * uk, (i // kol) * uk), im)
    try:
        J = json.load(open(n.replace('.png', '.json')))['jejak']; d = ImageDraw.Draw(S); d.line([((i % kol) * uk + x * uk, (i // kol) * uk + y * uk) for x, y in J], fill=(255, 80, 40), width=2)
    except Exception as e: pass
S.save(out)
