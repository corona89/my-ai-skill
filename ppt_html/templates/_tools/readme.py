# -*- coding: utf-8 -*-
"""templates/README.md 의 카탈로그·라이선스·PPTX 표를 index.json/template.json/_reports 로부터 생성. 사용: python3 _tools/readme.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
idx = json.load(open(os.path.join(ROOT, "index.json")))
M = {t["id"]: json.load(open(os.path.join(ROOT, t["id"], "template.json"))) for t in idx["templates"]}
R = json.load(open(os.path.join(ROOT, "_reports", "render-report.json")))
RK = {"low": "낮음", "mid": "중간", "high": "높음"}
def src_cell(m):
    s = m["origin"]["sources"]
    return "<br>".join(f'[{x["name"].split(" — ")[0].split(" (")[0]}]({x["url"]})' for x in s) or "—"
rows = []
for n, t in enumerate(idx["templates"], 1):
    m = M[t["id"]]; lic = ", ".join(m["license"]["upstream"]) or "—"
    top = ", ".join(r["item"] for r in m["pptx"]["risks"] if r["level"] in ("high", "mid")) or "특이 요소 없음"
    rows.append(f"| {n} | [`{t['id']}`]({t['id']}/preview.html) | {t['name']} | {t['use']} | {t['mood']} | {', '.join(t['fonts'])} | {t['transition']} | {src_cell(m)} | {lic} | **{t['kind']}** | {RK[t['pptx_risk']]} — {top} |")
obs = [f"| `{k}` | {RK[M[k]['pptx']['risk_level']]} | {M[k]['pptx']['tested']['pictures_static']} / {M[k]['pptx']['tested']['shapes_static']} | {', '.join(M[k]['pptx']['tested']['transitions'])} | {M[k]['pptx']['observed_libreoffice']} |" for k in M]
tot = lambda key: sum(len(v[key]) for v in R.values())
fonts = {}
for v in R.values():
    for f, x in v["fonts"].items(): fonts.setdefault(f, []).append(x["loaded"] > 0)
borrow = [t for t in idx["templates"] if t["kind"] == "차용"]; ref = [t for t in idx["templates"] if t["kind"] == "참고"]; own = [t for t in idx["templates"] if t["kind"] == "자체"]
from registry import FONTS, SOURCES
used_fonts = sorted({f for t in idx["templates"] for f in t["fonts"]})
fk = {v[0]: (k, v) for k, v in FONTS.items()}
font_rows = "\n".join(f"| {f} | {fk[f][1][2]} | [{fk[f][1][3].split('github.com/')[-1]}]({fk[f][1][3]}) | {fk[f][1][4] or ''} |" for f in used_fonts if f in fk)
src_rows = "\n".join(f"| {s['name']} | [{s['url'].split('//')[1][:60]}]({s['url']}) | {s['license']} | {s['copyright']} |" for s in SOURCES.values())
text = open(os.path.join(HERE, "README.template.md"), encoding="utf8").read()
text = text.replace("{{CATALOG}}", "\n".join(rows)).replace("{{OBSERVED}}", "\n".join(obs)).replace("{{FONTS}}", font_rows).replace("{{SOURCES}}", src_rows)
text = text.replace("{{BORROW}}", ", ".join(f"`{t['id']}`" for t in borrow)).replace("{{REF}}", ", ".join(f"`{t['id']}`" for t in ref)).replace("{{OWN}}", ", ".join(f"`{t['id']}`" for t in own))
text = text.replace("{{RENDER}}", f"콘솔 에러 {tot('console_errors')}건 · 페이지 에러 {tot('page_errors')}건 · 요청 실패(폰트 CDN 포함) {tot('failed_requests')}건 · HTTP 4xx/5xx {tot('http_errors')}건 · 오버플로 감지 {tot('overflow')}건 · 키보드 내비 정상 {sum(v['nav']['ok'] for v in R.values())}/20 · reduced-motion 즉시 전환 {sum(1 for v in R.values() if v['reduced_motion']['reduced'] and v['reduced_motion']['index'] == 1)}/20 · 웹폰트 {len(fonts)}종 모두 로드({sum(all(x) for x in fonts.values())}/{len(fonts)})")
open(os.path.join(ROOT, "README.md"), "w", encoding="utf8").write(text); print("README written")
