# -*- coding: utf-8 -*-
"""템플릿 20종의 theme.css / template.json / NOTICE / preview.html 과 index.json 을 생성한다.
사용: python3 _tools/build.py   (templates/ 에서 실행해도, 어디서 실행해도 됨)
"""
import json, re, os, sys, html
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from registry import FONTS, SOURCES
from content import PACKS
from themes import THEMES

LAYOUTS = [
  {"id": "cover", "name": "표지", "markup": "section.slide[data-layout=cover] > .hero-shape.pos-cover[data-morph=hero] + .kicker + h1.title.hero + p.subtitle + .meta"},
  {"id": "toc", "name": "목차", "markup": "section.slide[data-layout=toc] > .kicker + h2.title + ol.toc > li > span.num + span"},
  {"id": "content", "name": "본문", "markup": "section.slide[data-layout=content] > h2.title + .row > ul.bullets + aside.card.callout"},
  {"id": "two-col", "name": "2단 비교", "markup": "section.slide[data-layout=two-col] > h2.title + .cols > .card*2 (h3 + ul.bullets)"},
  {"id": "data", "name": "데이터·차트", "markup": "section.slide[data-layout=data] > h2.title + .kpis > .kpi.card*3 (.v[data-count] + .l) + .bars[data-anim=chart] > .bar[style=--v:NN]*N"},
  {"id": "quote", "name": "인용", "markup": "section.slide[data-layout=quote] > blockquote.quote + .cite"},
  {"id": "closing", "name": "마무리", "markup": "section.slide[data-layout=closing] > .hero-shape.pos-closing[data-morph=hero] + .kicker + h1.title.xl + p.subtitle"},
]

# 런타임 애니메이션 → dom-to-pptx 2.1.3 클래스 (03-pptx-export.md 의 '호환 서브셋')
PPTX_ANIM = {"k-fade": "fade-in", "k-fade-up": "fly-in to-up", "k-fade-down": "fly-in to-down", "k-fade-left": "fly-in to-left", "k-fade-right": "fly-in to-right",
  "k-zoom-in": "zoom-in", "k-pop": "zoom-in", "k-blur-in": "fade-in", "k-wipe-right": "wipe-in to-right", "k-wipe-up": "wipe-in to-up", "k-flip-up": "split-in horizontal",
  "k-glitch": "appear", "k-stamp": "zoom-in", "k-type": "wipe-in to-right", "k-grow-x": "wipe-in to-right", "k-grow-y": "wipe-in to-up", "k-drop": "bounce-in",
  "k-skew-in": "fly-in to-right", "k-pixel": "checkerboard-in", "k-rise": "fly-in to-up"}
PPTX_LOSSY = {"k-blur-in": "블러 없이 페이드", "k-glitch": "글리치 없이 즉시 표시", "k-type": "글자 단위가 아닌 와이프", "k-pop": "오버슈트 없는 확대", "k-stamp": "회전 없는 확대",
  "k-flip-up": "3D 회전 대신 분할", "k-pixel": "체커보드로 근사", "k-skew-in": "기울기 없이 날아오기"}
PPTX_TRANS = {"fade": "slide-transition-fade", "slide": "slide-transition-push", "rise": "slide-transition-cover", "zoom": "slide-transition-zoom", "wipe": "slide-transition-wipe", "none": ""}


# LibreOffice 로 연 dom-to-pptx 출력(정지 모드)을 HTML 스크린샷과 눈으로 비교한 결과 (2026-12-09 KST, PowerPoint 아님)
OBSERVED = {
 "corporate-navy": "거의 동일. 공통 이슈만 있음",
 "pitch-sunrise": "표지 그라디언트 배경·반투명 원 유지(그림으로 들어감). 공통 이슈만 있음",
 "dev-terminal": "스캔라인 패턴 사라짐, 깜빡이는 커서는 정지, 제목 앞 '## ' 의사요소 텍스트가 두 번 출력됨",
 "minimal-mono": "거의 동일",
 "neon-cyber": "격자 패턴이 슬라이드 하단의 청록 그라디언트 띠로 잘못 렌더됨, 텍스트 네온 글로우·링 글로우 사라짐(테두리만 남음)",
 "edu-pastel": "점 패턴 배경 사라짐. 나머지 유지",
 "editorial-magazine": "거의 동일",
 "retro-pixel": "제목 픽셀 그림자(text-shadow)·스캔라인 사라짐. 카드 하드 섀도 유지",
 "glass-aurora": "오로라 배경이 단색으로, 표지 그라디언트 오브 누락, 인용 슬라이드 오브가 검은 사각형으로, 유리 블러 사라짐 → PPTX 부적합",
 "brutal-block": "거의 동일(두꺼운 테두리·하드 섀도·회전 유지)",
 "nordic-frost": "거의 동일",
 "solar-paper": "콜아웃의 반복 그라디언트 도판이 근사 이미지로 바뀜, 꼬리말 '§ ' 의사요소가 두 번 출력됨",
 "data-slate": "격자 패턴이 하단 그라디언트 띠로 잘못 렌더됨",
 "stage-black": "거의 동일",
 "warm-seminar": "거의 동일",
 "pastel-mocha": "블롭(비대칭 모서리) 도형이 둥근 사각형으로 바뀜",
 "hanji-heritage": "한지 노이즈 질감 약해짐, 도장 회전은 유지",
 "eco-green": "블롭 도형이 둥근 사각형으로 바뀜",
 "care-teal": "거의 동일",
 "luxury-noir": "거의 동일",
}
COMMON_OBSERVED = ["제목·꼬리말처럼 텍스트 요소의 ::before 텍스트는 두 번 출력됨(인용 부호는 실제 요소로 바꿔 해결). 불릿 li::before·도형 ::after 는 1회로 정상",
  "막대 차트의 뒤쪽 막대가 짧아지거나 사라지는 현상(여러 템플릿에서 관찰, 원인 미확인)",
  "목차 행·콜아웃처럼 한쪽 테두리만 있는 요소와 위쪽만 둥근 막대는 그림(래스터)으로 들어감(텍스트는 별도 텍스트 상자로 유지)",
  "LibreOffice 렌더에서 숫자와 한글 사이에 공백이 생김(예: '2026 년') — 웹폰트 미설치 대체 렌더 영향으로 추정, PowerPoint 확인 필요"]

def detect_risks(t):
    v = t["vars"]; css = t.get("css", ""); allv = " ".join(v.values()) + "\n" + css
    static_css = re.sub(r"@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}", "", css)
    R = []
    def add(level, item, where, effect): R.append({"level": level, "item": item, "where": where, "effect": effect})
    gwhere = [k for k, val in v.items() if "gradient(" in val] + (["추가 CSS"] if "gradient(" in static_css else [])
    if gwhere: add("high" if any(w in ("--slide-bg", "--bg-pattern", "--hero-bg") for w in gwhere) or "추가 CSS" in gwhere else "mid",
                   "그라디언트", ", ".join(gwhere), "네이티브 채우기 불가 → 그림(래스터)으로 들어가거나 단색으로 바뀜, 편집 불가")
    if v.get("--card-blur", "none") != "none" or "backdrop-filter" in static_css: add("high", "backdrop-filter", "--card-blur(.card)", "PPTX 미지원 → 유리 효과 사라지고 반투명 채우기만 남음")
    if "mix-blend-mode" in static_css or v.get("--bg-pattern-blend", "normal") != "normal": add("high", "mix-blend-mode", "추가 CSS", "PPTX 미지원 → 혼합 효과 사라짐")
    if "clip-path" in static_css: add("mid", "clip-path(정적)", "추가 CSS", "도형 자르기 미지원 → 그림 처리")
    if "text-shadow" in static_css: add("mid", "text-shadow/글로우", "제목·숫자", "텍스트 그림자·네온 글로우 대부분 사라짐")
    shadows = [val for k, val in v.items() if "shadow" in k and val not in ("none", "0")] + re.findall(r"box-shadow:\s*([^;]+);", static_css)
    for s in shadows:
        complex_ = ("inset" in s) or (s.count(",") - s.count("rgba(") * 3 > 0) or bool(re.search(r"\b0 0 \d+px", s))
        if complex_: add("mid", "복잡한 box-shadow", s[:60], "다중/inset/글로우 그림자 → 단순 그림자 하나로 근사되거나 제거"); break
    else:
        if shadows: add("low", "box-shadow(단순)", shadows[0][:60], "단일 외부 그림자 — 근사 가능(확인 필요)")
    if "filter: blur" in static_css or "filter:blur" in static_css: add("mid", "filter: blur", "추가 CSS", "블러 → 래스터화 또는 제거")
    if "url(\"data:image/svg" in allv: add("mid", "SVG 데이터 URI 배경(노이즈)", "--bg-pattern", "그림으로 들어감(타일 반복은 큰 이미지로 고정)")
    elif v.get("--bg-pattern", "none") != "none": add("mid", "CSS 패턴 배경", "--bg-pattern", "패턴은 누락되거나 엉뚱한 그라디언트 띠로 렌더될 수 있음(실측: 격자 패턴 → 하단 색 띠)")
    if "/" in v.get("--hero-radius", "") or "%" in v.get("--hero-radius", "") and v.get("--hero-radius") not in ("50%",): add("mid", "비대칭 border-radius(블롭)", "--hero-radius", "자유곡선 → 그림 또는 둥근 사각형으로 근사")
    if "dashed" in allv: add("low", "점선 테두리", "--card-border", "PPTX 대시 스타일로 근사(모양 차이 가능)")
    if re.search(r"rotate\(", static_css): add("low", "정적 회전(transform: rotate)", "추가 CSS", "도형 회전으로 변환되는지 확인 필요")
    if "infinite" in static_css: add("low", "무한 반복 애니메이션", "추가 CSS", "PPTX 로 변환 안 됨(정지)")
    if re.search(r"::(before|after)\s*\{[^}]*content:\s*\"[^\"]+\"", static_css): add("mid", "의사요소 텍스트 장식(::before/::after)", "추가 CSS", "텍스트로 옮겨지지만 중복·위치 어긋남 가능(실측 참고)")
    if "steps(" in v.get("--ease", ""): add("low", "steps() 이징", "--ease", "PPTX 애니메이션은 부드러운 곡선으로 재생")
    lossy = sorted({PPTX_LOSSY[a] for k, a in v.items() if k.startswith("--anim-") and a in PPTX_LOSSY})
    if lossy: add("low", "애니메이션 근사 변환", "--anim-*", "; ".join(lossy))
    order = {"high": 3, "mid": 2, "low": 1}
    lvl = max([order[r["level"]] for r in R] or [0])
    return {0: "low", 1: "low", 2: "mid", 3: "high"}[lvl], R

COMMON_RISKS = ["웹폰트: PPTX 를 여는 PC 에 폰트가 없으면 대체 폰트로 렌더(줄바꿈·폭 변화). 배포 시 폰트 설치 또는 임베딩 확인 필요",
  "의사요소(::before/::after) 텍스트는 dom-to-pptx 가 텍스트로 옮기지만 중복 출력될 수 있음(실측: 인용 부호가 두 번 나와 런타임은 실제 요소 .qmark 로 바꿈)",
  "모프(data-morph, View Transitions)·카운트업·단계 공개는 PPTX 네이티브 대응 없음(모프는 p159:morph 후처리 과제)"]

def css_for(t):
    src = [SOURCES[s] for s in t["sources"]]
    head = [f"/* ppt_html 템플릿: {t['id']} — {t['name']} ({t['name_en']})", f" * 용도: {t['use']} / 분위기: {t['mood']}",
            f" * 구분: {t['kind']} — {t['source_note']}"]
    for s in src: head.append(f" * 출처: {s['name']} <{s['url']}> ({s['license']}) {s['copyright']}")
    head.append(" * 사용: _runtime/deck.css 다음에 이 파일을 로드. :root 변수만 바꾸면 색·폰트·간격·모서리·배경·모션 성격이 바뀐다. */")
    body = ":root {\n" + "\n".join(f"  {k}: {val};" for k, val in t["vars"].items()) + "\n}\n"
    return "\n".join(head) + "\n" + body + t.get("css", "").strip() + "\n"

def notice_for(t):
    if not t["sources"] and t["kind"] == "자체": return None
    lines = [f"NOTICE — {t['id']} ({t['name']})", "", f"구분: {t['kind']}", t["source_note"], ""]
    for s in t["sources"]:
        lic = SOURCES[s]
        lines += [f"- {lic['name']}", f"  {lic['url']}", f"  License: {lic['license']}", f"  {lic['copyright']}", ""]
    if t["kind"] == "차용":
        lines += ["위 출처의 색 값·스타일 수치 일부를 차용했습니다. MIT 라이선스 조건에 따라 저작권 고지와 아래 허가 문구를 유지합니다.", "",
                  "Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the \"Software\"), "
                  "to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, "
                  "and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: "
                  "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. "
                  "THE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.", ""]
    elif t["kind"] == "참고":
        lines += ["코드나 값을 복사하지 않고 분위기·구성 아이디어만 참고해 자체 제작했습니다(고지는 투명성을 위한 것).", ""]
    lines += ["폰트(모두 SIL Open Font License 1.1, CDN 링크로만 사용·재배포 안 함):"]
    for f in t["fonts"]:
        fam_, url, lic, srcu, note = FONTS[f]; lines.append(f"- {fam_} — {lic} — {srcu}" + (f" ({note})" if note else ""))
    return "\n".join(lines) + "\n"

def esc(s): return s  # 콘텐츠는 내부 정의(신뢰) — <br> 허용

def preview_for(t):
    p = dict(PACKS[t["pack"]]); p.update({k: t[k] for k in ("title",) if k in t})
    links = "\n".join(f'<link rel="stylesheet" href="{html.escape(FONTS[f][1])}">' for f in t["fonts"])
    foot = f'<div class="foot"><span>{p["short"]}</span><span data-page></span></div>'
    toc = "".join(f'<li data-anim="body" style="--i:{i+2}"><span class="num">{i+1:02d}</span><span>{x}</span></li>' for i, x in enumerate(p["toc"]))
    bul = "".join(f'<li data-anim="body" style="--i:{i+1}"><div><strong>{a}</strong> <span>— {b}</span></div></li>' for i, (a, b) in enumerate(p["bullets"]))
    def col(c, i): return f'<div class="card" data-anim="card" style="--i:{i}"><h3>{c[0]}</h3><ul class="bullets">' + "".join(f"<li>{x}</li>" for x in c[1]) + "</ul></div>"
    kpis = "".join(f'<div class="kpi card" data-anim="card" style="--i:{i+1}"><div class="v" data-count="{v}" data-suffix="{s}">{v}{s}</div><div class="l">{l}</div></div>' for i, (v, s, l) in enumerate(p["kpis"]))
    bars = "".join(f'<div class="bar" style="--v:{v};--j:{i}"><i></i><b>{l}</b></div>' for i, (l, v) in enumerate(p["bars"]))
    return f'''<!doctype html>
<html lang="ko" data-template="{t['id']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t['name']} ({t['id']}) — 미리보기 덱</title>
<!-- 생성: _tools/build.py · 런타임 _runtime/deck.css+deck.js + 테마 theme.css · 키: → ␣ 다음 / ← 이전 / F 전체화면 / M 모션 줄이기 · ?export 정지 모드 -->
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
{links}
<link rel="stylesheet" href="../_runtime/deck.css">
<link rel="stylesheet" href="theme.css">
</head>
<body>
<div id="viewport"><main id="stage">

<section class="slide" data-layout="cover" aria-label="표지">
  <div class="hero-shape pos-cover" data-morph="hero" data-anim="deco" style="--i:0"></div>
  <div class="kicker" data-anim="kicker" style="--i:0">{p['kicker']}</div>
  <h1 class="title hero" data-anim="title" style="--i:1">{p['title']}</h1>
  <p class="subtitle" data-anim="body" style="--i:2">{p['subtitle']}</p>
  <div class="meta" data-anim="body" style="--i:3"><span><b>발표</b> {p['who']}</span><span>2026. 12. 09</span></div>
</section>

<section class="slide" data-layout="toc" aria-label="목차">
  <div class="hero-shape pos-toc" data-morph="hero" aria-hidden="true"></div>
  <div class="kicker" data-anim="kicker" style="--i:0">Contents</div>
  <h2 class="title" data-anim="title" style="--i:1">오늘 다룰 이야기</h2>
  <ol class="toc">{toc}</ol>
  {foot}
</section>

<section class="slide" data-layout="content" aria-label="본문">
  <h2 class="title" data-anim="title" style="--i:0">{p['h_content']}</h2>
  <div class="row">
    <ul class="bullets">{bul}</ul>
    <aside class="card callout" data-anim="card" style="--i:5"><span class="tag">{p['callout_tag']}</span><p class="lead">{p['callout']}</p></aside>
  </div>
  {foot}
</section>

<section class="slide" data-layout="two-col" aria-label="2단 비교">
  <h2 class="title" data-anim="title" style="--i:0">{p['h_two']}</h2>
  <div class="cols">{col(p['colA'], 1)}{col(p['colB'], 2)}</div>
  {foot}
</section>

<section class="slide" data-layout="data" aria-label="데이터와 차트">
  <h2 class="title" data-anim="title" style="--i:0">{p['h_data']}</h2>
  <div class="kpis">{kpis}</div>
  <div class="bars" data-anim="chart" role="img" aria-label="{p['h_data']} 막대 차트">{bars}</div>
  {foot}
</section>

<section class="slide" data-layout="quote" aria-label="인용">
  <div class="hero-shape pos-quote" data-morph="hero" aria-hidden="true"></div>
  <blockquote class="quote" data-anim="quote" style="--i:0"><span class="qmark" aria-hidden="true">“</span>{p['quote']}</blockquote>
  <div class="cite" data-anim="body" style="--i:3">{p['cite']}</div>
  {foot}
</section>

<section class="slide" data-layout="closing" aria-label="마무리">
  <div class="hero-shape pos-closing" data-morph="hero" aria-hidden="true"></div>
  <div class="kicker" data-anim="kicker" style="--i:0">Thank you</div>
  <h1 class="title xl" data-anim="title" style="--i:1">{p['closing']}</h1>
  <p class="subtitle" data-anim="body" style="--i:2">{p['contact']}</p>
</section>

</main></div>
<div id="progress" aria-hidden="true"></div>
<div id="status" role="status" aria-live="polite"></div>
<script src="../_runtime/deck.js"></script>
</body>
</html>
'''

def meta_for(t, risk_level, risks):
    v = t["vars"]
    anim = {k.replace("--anim-", ""): v[k].replace("k-", "") for k in v if k.startswith("--anim-")}
    return {
      "id": t["id"], "name": t["name"], "name_en": t["name_en"], "version": "0.1.0", "use": t["use"], "mood": t["mood"],
      "origin": {"kind": t["kind"], "note": t["source_note"],
                 "sources": [{"name": SOURCES[s]["name"], "url": SOURCES[s]["url"], "license": SOURCES[s]["license"], "copyright": SOURCES[s]["copyright"]} for s in t["sources"]]},
      "license": {"template": "MIT (corona89/my-ai-skill 레포 LICENSE, 2026-12-09 추가) — 자체 제작분", "upstream": sorted({SOURCES[s]["license"] for s in t["sources"]}),
                  "notice_file": "NOTICE" if (t["sources"] or t["kind"] != "자체") else None},
      "fonts": [{"family": FONTS[f][0], "css": FONTS[f][1], "license": FONTS[f][2], "source": FONTS[f][3]} for f in t["fonts"]],
      "variables": v,
      "animation": {"roles": anim, "transition": v.get("--transition", "fade"), "duration": v.get("--dur", ".8s"), "easing": v.get("--ease", "cubic-bezier(.16,1,.3,1)"),
                    "stagger": v.get("--stagger", "90ms"), "morph": "data-morph=\"hero\" (표지→목차, 인용→마무리)",
                    "pptx_map": {r: PPTX_ANIM.get("k-" + a, "fade-in") for r, a in anim.items()}, "pptx_transition": PPTX_TRANS.get(v.get("--transition", "fade"), "")},
      "layouts": [{"id": l["id"], "name": l["name"]} for l in LAYOUTS],
      "pptx": {"risk_level": risk_level, "risks": risks, "common": COMMON_RISKS, "observed_libreoffice": OBSERVED.get(t["id"]), "observed_common": COMMON_OBSERVED, "tested": None},
      "files": {"theme": "theme.css", "preview": "preview.html", "screenshot": "preview.png", "sheet": "preview-sheet.png", "notice": "NOTICE"},
    }

def main():
    index = {"schema": "ppt_html.templates/v0.1", "generated": "2026-12-09 KST", "runtime": {"css": "_runtime/deck.css", "js": "_runtime/deck.js"},
             "layouts": LAYOUTS, "anim_names": sorted(PPTX_ANIM.keys()), "pptx_anim_map": PPTX_ANIM, "pptx_transition_map": PPTX_TRANS, "templates": []}
    for t in THEMES:
        d = os.path.join(ROOT, t["id"]); os.makedirs(d, exist_ok=True)
        lvl, risks = detect_risks(t)
        open(os.path.join(d, "theme.css"), "w").write(css_for(t))
        open(os.path.join(d, "preview.html"), "w").write(preview_for(t))
        mpath = os.path.join(d, "template.json")
        meta = meta_for(t, lvl, risks)
        if os.path.exists(mpath):  # 렌더/내보내기 실측 결과는 보존
            old = json.load(open(mpath)); meta["pptx"]["tested"] = old.get("pptx", {}).get("tested"); 
            if "render" in old: meta["render"] = old["render"]
        json.dump(meta, open(mpath, "w"), ensure_ascii=False, indent=2)
        n = notice_for(t)
        if n: open(os.path.join(d, "NOTICE"), "w").write(n)
        elif os.path.exists(os.path.join(d, "NOTICE")): os.remove(os.path.join(d, "NOTICE"))
        index["templates"].append({"id": t["id"], "name": t["name"], "name_en": t["name_en"], "use": t["use"], "mood": t["mood"], "kind": t["kind"],
            "licenses": sorted({SOURCES[s]["license"] for s in t["sources"]}) or ["자체"], "fonts": [FONTS[f][0] for f in t["fonts"]],
            "transition": t["vars"].get("--transition", "fade"), "pptx_risk": lvl, "path": t["id"] + "/",
            "theme": t["id"] + "/theme.css", "meta": t["id"] + "/template.json", "preview": t["id"] + "/preview.html", "screenshot": t["id"] + "/preview.png"})
    json.dump(index, open(os.path.join(ROOT, "index.json"), "w"), ensure_ascii=False, indent=2)
    print("built", len(THEMES))

if __name__ == "__main__": main()
