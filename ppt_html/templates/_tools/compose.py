# -*- coding: utf-8 -*-
"""render.js 결과(/tmp/tpl_render)로 템플릿별 preview.png·preview-sheet.png 와 갤러리 contact sheet 를 만든다.
사용: python3 _tools/compose.py [렌더폴더=/tmp/tpl_render]"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

def save_png(img, path, quantize=True):
    """PNG 용량 절감: 256색 팔레트(디더링)로 저장. quantize=False 면 RGB 그대로."""
    (img.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG) if quantize else img).save(path, optimize=True)
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = sys.argv[1] if len(sys.argv) > 1 else "/tmp/tpl_render"
index = json.load(open(os.path.join(ROOT, "index.json")))
def font(sz, bold=True):
    for p in ["/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc"]:
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()
NAMES = ["표지", "목차", "본문", "2단", "데이터", "인용", "마무리"]
thumbs = []
for t in index["templates"]:
    d = os.path.join(SRC, t["id"]); shots = [os.path.join(d, f"s{i}.png") for i in range(1, 8)]
    if not all(os.path.exists(s) for s in shots): print("skip", t["id"]); continue
    cover = Image.open(shots[0]).convert("RGB")
    save_png(cover.resize((1280, 720), Image.LANCZOS), os.path.join(ROOT, t["id"], "preview.png"))
    # 7 레이아웃 시트: 4×2 (마지막 칸은 정보 카드)
    tw, th, pad, lab = 480, 270, 16, 34
    sheet = Image.new("RGB", (4 * tw + 5 * pad, 2 * (th + lab) + 3 * pad), (24, 24, 28)); dr = ImageDraw.Draw(sheet)
    for i, s in enumerate(shots):
        x = pad + (i % 4) * (tw + pad); y = pad + (i // 4) * (th + lab + pad)
        sheet.paste(Image.open(s).convert("RGB").resize((tw, th), Image.LANCZOS), (x, y)); dr.text((x, y + th + 4), f"{i+1}. {NAMES[i]}", fill=(220, 220, 225), font=font(20))
    x = pad + 3 * (tw + pad); y = pad + (th + lab + pad)
    dr.rectangle([x, y, x + tw, y + th], fill=(36, 36, 42))
    dr.text((x + 20, y + 20), t["id"], fill=(255, 255, 255), font=font(28)); dr.text((x + 20, y + 64), t["name"], fill=(200, 200, 210), font=font(22))
    dr.text((x + 20, y + 104), t["use"][:24], fill=(170, 170, 180), font=font(18)); dr.text((x + 20, y + 136), f"전환: {t['transition']} · PPTX 위험: {t['pptx_risk']}", fill=(170, 170, 180), font=font(18))
    dr.text((x + 20, y + 168), f"구분: {t['kind']} · {', '.join(t['licenses'])}", fill=(170, 170, 180), font=font(18))
    save_png(sheet, os.path.join(ROOT, t["id"], "preview-sheet.png"))
    thumbs.append((t, cover.resize((448, 252), Image.LANCZOS)))
# 갤러리 contact sheet: 5열 × 4행
cols, tw, th, pad, lab = 5, 448, 252, 20, 58
rows = (len(thumbs) + cols - 1) // cols
W = cols * tw + (cols + 1) * pad; H = 110 + rows * (th + lab + pad) + pad
cs = Image.new("RGB", (W, H), (18, 18, 22)); dr = ImageDraw.Draw(cs)
dr.text((pad, 28), f"ppt_html 디자인 템플릿 {len(thumbs)}종 — 표지 미리보기 (1920×1080 고정 캔버스)", fill=(255, 255, 255), font=font(36))
for k, (t, im) in enumerate(thumbs):
    x = pad + (k % cols) * (tw + pad); y = 110 + (k // cols) * (th + lab + pad)
    cs.paste(im, (x, y)); dr.text((x, y + th + 6), f"{k+1:02d}  {t['id']}", fill=(240, 240, 245), font=font(22)); dr.text((x, y + th + 34), f"{t['name']} · {t['use'].split('·')[0].strip()}", fill=(160, 160, 170), font=font(17))
os.makedirs(os.path.join(ROOT, "gallery"), exist_ok=True)
save_png(cs, os.path.join(ROOT, "gallery", "contact-sheet.png"))
print("composed", len(thumbs), "contact", cs.size)
