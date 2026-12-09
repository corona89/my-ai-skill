# -*- coding: utf-8 -*-
"""export_pptx.js 결과를 분석: 슬라이드별 도형/그림/텍스트 수, 전환·애니메이션 XML, 의사요소 텍스트 누락,
LibreOffice 렌더 vs HTML 스크린샷 비교 이미지(<id>/pptx-check.png), template.json 의 pptx.tested 갱신.
사용: python3 _tools/analyze_pptx.py [pptx폴더=/tmp/tpl_pptx] [렌더폴더=/tmp/tpl_render]"""
import json, os, re, sys, zipfile, subprocess, glob, shutil
from PIL import Image, ImageDraw, ImageFont

def save_png(img, path, quantize=True):
    """PNG 용량 절감: 256색 팔레트(디더링)로 저장. quantize=False 면 RGB 그대로."""
    (img.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG) if quantize else img).save(path, optimize=True)
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PX = sys.argv[1] if len(sys.argv) > 1 else "/tmp/tpl_pptx"; RD = sys.argv[2] if len(sys.argv) > 2 else "/tmp/tpl_render"
index = json.load(open(os.path.join(ROOT, "index.json")))
exp = json.load(open(os.path.join(PX, "export-report.json")))
F = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
font = lambda s: ImageFont.truetype(F, s) if os.path.exists(F) else ImageFont.load_default()
PSEUDO_TEXT = {"dev-terminal": ["● ● ●", "##", "0x"], "hanji-heritage": ["결"], "care-teal": ["+"], "solar-paper": ["§"], "retro-pixel": ["▶"]}
summary = {}
def stats(path):
    z = zipfile.ZipFile(path); names = sorted([n for n in z.namelist() if re.match(r"ppt/slides/slide\d+\.xml$", n)], key=lambda n: int(re.findall(r"\d+", n)[0]))
    out = []
    for n in names:
        x = z.read(n).decode("utf8")
        out.append({"sp": len(re.findall(r"<p:sp>", x)), "pic": len(re.findall(r"<p:pic>", x)), "txt": len(re.findall(r"<a:t>", x)),
                    "transition": (re.search(r"<p:transition[^>]*>\s*<p:(\w+)", x) or [None, None])[1],
                    "entr": x.count('presetClass="entr"'), "exit": x.count('presetClass="exit"'),
                    "text": "".join(re.findall(r"<a:t>([^<]*)</a:t>", x))})
    return out
for t in index["templates"]:
    tid = t["id"]; e = exp.get(tid)
    if not e: continue
    a = stats(e["anim"]["file"]); s = stats(e["static"]["file"])
    alltext = "".join(x["text"] for x in s)
    missing = [p for p in PSEUDO_TEXT.get(tid, []) if p not in alltext] + (["“(인용 부호)"] if "“" not in alltext else [])
    # LibreOffice 렌더 (static)
    tmp = f"/tmp/tpl_lo/{tid}"; shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    subprocess.run(["timeout", "120", "soffice", "--headless", "--convert-to", "pdf", "--outdir", tmp, e["static"]["file"]], capture_output=True)
    pdf = glob.glob(tmp + "/*.pdf"); rendered = False
    if pdf:
        subprocess.run(["pdftoppm", "-r", "36", "-png", pdf[0], tmp + "/p"], capture_output=True)
        pages = sorted(glob.glob(tmp + "/p-*.png")); rendered = len(pages) == 7
        pick = [0, 2, 4, 5]; tw, th, pad, lab = 400, 225, 12, 26
        img = Image.new("RGB", (4 * tw + 5 * pad + 120, 2 * th + 3 * pad), (24, 24, 28)); dr = ImageDraw.Draw(img)
        dr.text((pad, pad + th // 2 - 12), "HTML", fill=(255, 255, 255), font=font(22)); dr.text((pad, 2 * pad + th + th // 2 - 12), "PPTX\n(LibreOffice)", fill=(255, 210, 120), font=font(18))
        for k, i in enumerate(pick):
            x = 120 + pad + k * (tw + pad)
            img.paste(Image.open(f"{RD}/{tid}/s{i+1}.png").convert("RGB").resize((tw, th), Image.LANCZOS), (x, pad))
            if i < len(pages): img.paste(Image.open(pages[i]).convert("RGB").resize((tw, th), Image.LANCZOS), (x, 2 * pad + th))
        save_png(img, os.path.join(ROOT, tid, "pptx-check.png"))
    tested = {"tool": "dom-to-pptx 2.1.3 (헤드리스 Chrome, 2026-12-09 KST)", "slides": len(s),
              "pictures_static": sum(x["pic"] for x in s), "shapes_static": sum(x["sp"] for x in s), "text_runs": sum(x["txt"] for x in s),
              "pictures_per_slide": [x["pic"] for x in s],
              "transitions": sorted({x["transition"] for x in a if x["transition"]}), "entrance_effects": sum(x["entr"] for x in a), "exit_effects": sum(x["exit"] for x in a),
              "missing_pseudo_text": missing, "libreoffice_render": "OK (7쪽)" if rendered else "실패", "compare_image": "pptx-check.png" if pdf else None,
              "export_errors": e["anim"]["errors"] + e["static"]["errors"], "bytes": e["anim"]["bytes"]}
    mp = os.path.join(ROOT, tid, "template.json"); m = json.load(open(mp)); m["pptx"]["tested"] = tested; json.dump(m, open(mp, "w"), ensure_ascii=False, indent=2)
    summary[tid] = tested
    print(tid, tested["pictures_per_slide"], tested["transitions"], tested["entrance_effects"], "missing", missing, tested["libreoffice_render"])
json.dump(summary, open(os.path.join(PX, "analyze.json"), "w"), ensure_ascii=False, indent=2)
