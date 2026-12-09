# -*- coding: utf-8 -*-
"""템플릿 id 로 '무의존 단일 HTML' 을 만든다: 공통 런타임 CSS/JS 와 theme.css 를 <style>/<script> 로 인라인.
사용:
  python3 _tools/inline.py <template-id> <out.html> [--slides slides.html] [--title "제목"]
  --slides : <section class="slide" ...> 들만 담은 HTML 조각. 없으면 그 템플릿의 미리보기 덱 슬라이드를 사용.
웹폰트는 CDN <link> 로 남는다(오프라인 발표가 필요하면 폰트 CSS/파일을 별도로 내려받아 인라인할 것)."""
import json, os, re, sys, argparse
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
ap = argparse.ArgumentParser(); ap.add_argument("id"); ap.add_argument("out"); ap.add_argument("--slides"); ap.add_argument("--title")
a = ap.parse_args()
index = json.load(open(os.path.join(ROOT, "index.json")))
if a.id not in {t["id"] for t in index["templates"]}: sys.exit(f"unknown template id: {a.id} (index.json 참고)")
d = os.path.join(ROOT, a.id); src = open(os.path.join(d, "preview.html"), encoding="utf8").read()
css_rt = open(os.path.join(ROOT, "_runtime", "deck.css"), encoding="utf8").read(); css_th = open(os.path.join(d, "theme.css"), encoding="utf8").read()
js_rt = open(os.path.join(ROOT, "_runtime", "deck.js"), encoding="utf8").read()
out = src.replace('<link rel="stylesheet" href="../_runtime/deck.css">', "<style>\n" + css_rt + "\n</style>")
out = out.replace('<link rel="stylesheet" href="theme.css">', "<style>\n" + css_th + "\n</style>")
out = out.replace('<script src="../_runtime/deck.js"></script>', "<script>\n" + js_rt + "\n</script>")
if a.slides:
    frag = open(a.slides, encoding="utf8").read()
    out = re.sub(r'(<main id="stage">)(.*?)(</main>)', lambda m: m.group(1) + "\n" + frag + "\n" + m.group(3), out, flags=re.S)
if a.title: out = re.sub(r"<title>.*?</title>", f"<title>{a.title}</title>", out)
assert "../_runtime" not in out and 'href="theme.css"' not in out
open(a.out, "w", encoding="utf8").write(out); print("wrote", a.out, len(out.encode()), "bytes")
