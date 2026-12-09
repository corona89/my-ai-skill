# -*- coding: utf-8 -*-
"""index.json + template.json 으로 gallery/index.html (20종 한눈 보기) 를 만든다. 사용: python3 _tools/gallery.py"""
import json, os, html
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
idx = json.load(open(os.path.join(ROOT, "index.json")))
RISK = {"low": "낮음", "mid": "중간", "high": "높음"}
cards = []
for n, t in enumerate(idx["templates"], 1):
    m = json.load(open(os.path.join(ROOT, t["id"], "template.json")))
    v = m["variables"]; sw = "".join(f'<i style="background:{html.escape(v.get(k, "#000"))}" title="{k}"></i>' for k in ("--bg", "--surface", "--text", "--accent", "--accent-2", "--accent-3"))
    risks = "".join(f'<li class="r-{r["level"]}">{html.escape(r["item"])}</li>' for r in m["pptx"]["risks"][:5]) or "<li class='r-low'>특이 위험 요소 없음</li>"
    src = ", ".join(f'<a href="{s["url"]}" target="_blank" rel="noopener">{html.escape(s["name"].split(" — ")[0])}</a> ({s["license"]})' for s in m["origin"]["sources"]) or "자체 제작"
    cards.append(f'''<article class="card" data-kind="{t['kind']}" data-risk="{t['pptx_risk']}">
  <a class="thumb" href="../{t['preview']}" target="_blank" rel="noopener" title="미리보기 덱 열기"><img src="../{t['screenshot']}" alt="{html.escape(t['name'])} 표지 미리보기" loading="lazy"></a>
  <div class="body"><div class="top"><span class="no">{n:02d}</span><code>{t['id']}</code><span class="kind k-{t['kind']}">{t['kind']}</span></div>
  <h2>{html.escape(t['name'])} <small>{html.escape(t['name_en'])}</small></h2>
  <p class="use">{html.escape(t['use'])}</p><p class="mood">{html.escape(t['mood'])} · 전환 <b>{t['transition']}</b> · 폰트 {html.escape(', '.join(t['fonts']))}</p>
  <div class="sw">{sw}</div>
  <p class="src">출처: {src}</p>
  <details><summary>PPTX 위험 <span class="badge b-{t['pptx_risk']}">{RISK[t['pptx_risk']]}</span> · 7개 레이아웃 보기</summary>
    <ul class="risks">{risks}</ul><p class="obs">LibreOffice 실측: {html.escape(m['pptx'].get('observed_libreoffice') or '-')}</p>
    <img src="../{t['id']}/preview-sheet.png" alt="{html.escape(t['name'])} 레이아웃 7종" loading="lazy">
    <p class="links"><a href="../{t['preview']}" target="_blank" rel="noopener">덱 열기</a> · <a href="../{t['meta']}" target="_blank" rel="noopener">template.json</a> · <a href="../{t['theme']}" target="_blank" rel="noopener">theme.css</a> · <a href="../{t['id']}/pptx-check.png" target="_blank" rel="noopener">PPTX 비교</a></p>
  </details></div>
</article>''')
page = f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ppt_html 디자인 템플릿 갤러리 ({len(cards)}종)</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>
 :root {{ color-scheme: dark; }} * {{ box-sizing: border-box; }}
 body {{ margin: 0; background: #111216; color: #e9eaee; font-family: "Pretendard Variable", "Noto Sans KR", "Malgun Gothic", sans-serif; }}
 header {{ padding: 40px 48px 16px; }} h1 {{ margin: 0 0 8px; font-size: 32px; }} header p {{ margin: 0; color: #9a9caa; }}
 .filters {{ display: flex; gap: 8px; flex-wrap: wrap; padding: 12px 48px 24px; }}
 .filters button {{ background: #1d1f26; color: #cfd1da; border: 1px solid #2c2f3a; padding: 8px 14px; border-radius: 999px; cursor: pointer; font: inherit; font-size: 14px; }}
 .filters button[aria-pressed="true"] {{ background: #e9eaee; color: #111216; }}
 main {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 24px; padding: 0 48px 64px; }}
 .card {{ background: #191a20; border: 1px solid #262833; border-radius: 16px; overflow: hidden; }}
 .card[hidden] {{ display: none; }}
 .thumb img {{ display: block; width: 100%; aspect-ratio: 16/9; object-fit: cover; }}
 .body {{ padding: 16px 18px 18px; }} .top {{ display: flex; gap: 10px; align-items: center; font-size: 13px; color: #9a9caa; }}
 code {{ color: #e9eaee; background: #262833; padding: 2px 8px; border-radius: 6px; }}
 .kind {{ margin-left: auto; padding: 2px 10px; border-radius: 999px; font-size: 12px; }} .k-차용 {{ background: #3a2f12; color: #ffd27a; }} .k-참고 {{ background: #12303a; color: #8fdcff; }} .k-자체 {{ background: #1f3320; color: #9be59f; }}
 h2 {{ font-size: 20px; margin: 10px 0 4px; }} h2 small {{ font-size: 13px; color: #8d90a0; font-weight: 400; }}
 .use {{ margin: 0; color: #cfd1da; font-size: 14px; }} .mood, .src, .obs {{ margin: 6px 0 0; color: #8d90a0; font-size: 13px; }} .src a, .links a {{ color: #9fc7ff; }}
 .sw {{ display: flex; gap: 6px; margin-top: 10px; }} .sw i {{ width: 26px; height: 26px; border-radius: 6px; border: 1px solid #ffffff22; }}
 details {{ margin-top: 12px; font-size: 13px; }} summary {{ cursor: pointer; color: #cfd1da; }} details img {{ width: 100%; margin-top: 10px; border-radius: 8px; }}
 .badge {{ padding: 1px 8px; border-radius: 999px; }} .b-low {{ background: #1f3320; color: #9be59f; }} .b-mid {{ background: #3a3312; color: #ffe07a; }} .b-high {{ background: #3a1616; color: #ff9b9b; }}
 .risks {{ margin: 8px 0 0; padding-left: 18px; color: #b8bac6; }} .r-high {{ color: #ff9b9b; }} .r-mid {{ color: #ffe07a; }}
 footer {{ padding: 0 48px 48px; color: #6f7280; font-size: 13px; }}
</style></head><body>
<header><h1>ppt_html 디자인 템플릿 {len(cards)}종</h1>
<p>1920×1080 고정 스테이지 · 공통 런타임(_runtime) + 테마 CSS 변수 교체 · 썸네일을 누르면 미리보기 덱이 열립니다(→ 다음, ← 이전, M 모션 줄이기). <a href="contact-sheet.png" style="color:#9fc7ff">contact sheet PNG</a> · <a href="../README.md" style="color:#9fc7ff">카탈로그</a></p></header>
<nav class="filters" aria-label="필터">
 <button data-f="all" aria-pressed="true">전체</button><button data-f="kind:차용">차용</button><button data-f="kind:참고">참고</button><button data-f="kind:자체">자체</button>
 <button data-f="risk:low">PPTX 위험 낮음</button><button data-f="risk:mid">중간</button><button data-f="risk:high">높음</button>
</nav>
<main>
{chr(10).join(cards)}
</main>
<footer>생성: _tools/gallery.py · 렌더·PPTX 실측: 2026-12-09 KST 헤드리스 Chrome / dom-to-pptx 2.1.3 / LibreOffice</footer>
<script>
document.querySelectorAll('.filters button').forEach(b => b.addEventListener('click', () => {{
  document.querySelectorAll('.filters button').forEach(x => x.setAttribute('aria-pressed', x === b)); const f = b.dataset.f;
  document.querySelectorAll('.card').forEach(c => {{ const [k, v] = f.split(':'); c.hidden = f !== 'all' && c.dataset[k] !== v; }});
}}));
</script>
</body></html>'''
os.makedirs(os.path.join(ROOT, "gallery"), exist_ok=True)
open(os.path.join(ROOT, "gallery", "index.html"), "w", encoding="utf8").write(page); print("gallery cards", len(cards))
