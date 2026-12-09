# -*- coding: utf-8 -*-
"""템플릿 20종 정의. vars = :root CSS 변수 덮어쓰기, css = 추가 장식 규칙, anim = 역할별 애니메이션 프리셋."""

def T(**k): return k

def fam(*names): return ", ".join([f'"{n}"' for n in names] + ['"Malgun Gothic"', 'sans-serif'])
def serif(*names): return ", ".join([f'"{n}"' for n in names] + ['"Batang"', 'serif'])

THEMES = [
# 1 ───────────────────────────────────────────────
T(id="corporate-navy", name="코퍼레이트 네이비", name_en="Corporate Navy", use="기업 보고 · 경영 실적 · 이사회 보고", mood="신뢰 · 단정 · 절제",
  pack="business", fonts=["pretendard"], kind="참고",
  sources=["fs-presets"], source_note="frontend-slides 'Electric Studio' 의 분할 패널 아이디어만 참고. 색·코드는 자체 제작.",
  vars={"--bg": "#ffffff", "--slide-bg": "#ffffff", "--surface": "#f3f6fa", "--text": "#14213d", "--text-2": "#566479", "--accent": "#1f4e9c", "--accent-2": "#e8a33d", "--accent-3": "#2a9d8f",
        "--accent-ink": "#ffffff", "--border": "#d9e1ec", "--chart-4": "#9fb3cf", "--font-display": fam("Pretendard Variable"), "--font-body": fam("Pretendard Variable"),
        "--radius": "10px", "--radius-sm": "4px", "--card-bg": "#f3f6fa", "--card-border": "1px solid #d9e1ec", "--hero-bg": "#e8a33d", "--hero-radius": "0",
        "--rule": "6px solid #1f4e9c", "--ls-kicker": ".14em", "--transition": "fade", "--dur": ".7s",
        "--anim-kicker": "k-fade-right", "--anim-title": "k-fade-up", "--anim-body": "k-fade-up", "--anim-card": "k-fade-up", "--anim-chart": "k-grow-y", "--anim-quote": "k-fade-up", "--anim-deco": "k-wipe-up"},
  css="""
.slide[data-layout="cover"], .slide[data-layout="closing"] { --slide-bg: #14213d; --text: #ffffff; --text-2: #b8c4d9; --accent: #e8a33d; }
.slide[data-layout="cover"] .hero-shape { width: 520px; height: 1080px; top: 0; right: 0; background: #1f4e9c; }
.slide[data-layout="closing"] .hero-shape { width: 640px; height: 1080px; top: 0; right: 0; opacity: 1; background: #1f4e9c; }
.slide:not([data-layout="cover"]):not([data-layout="closing"])::after { content: ""; position: absolute; left: 0; top: 0; width: 100%; height: 14px; background: #1f4e9c; }
.title { border: 0; }
"""),
# 2 ───────────────────────────────────────────────
T(id="pitch-sunrise", name="피치 선라이즈", name_en="Pitch Sunrise", use="스타트업 피치덱 · 투자 제안 · 데모데이", mood="에너지 · 낙관 · 대담",
  pack="pitch", fonts=["suit"], kind="참고",
  sources=["fs-presets"], source_note="frontend-slides 'Bold Signal' 의 '대담한 색 카드 + 큰 숫자' 구성 아이디어만 참고. 팔레트·코드는 자체 제작.",
  vars={"--bg": "#fff7f0", "--slide-bg": "#fff7f0", "--surface": "#ffffff", "--text": "#2a1a14", "--text-2": "#7a5a4c", "--accent": "#d4380f", "--accent-2": "#ffb238", "--accent-3": "#7a3cff",
        "--accent-ink": "#ffffff", "--border": "#f3d9c8", "--chart-4": "#2a1a14", "--font-display": fam("SUIT Variable"), "--font-body": fam("SUIT Variable"), "--fw-display": "900", "--fw-title": "800",
        "--radius": "28px", "--card-bg": "#ffffff", "--card-border": "0", "--card-shadow": "0 18px 40px rgba(255,90,54,.14)", "--fs-hero": "136px", "--fs-kpi": "120px",
        "--hero-bg": "linear-gradient(135deg,#ff5a36,#ffb238)", "--transition": "rise", "--dur": ".75s",
        "--anim-kicker": "k-fade-right", "--anim-title": "k-rise", "--anim-body": "k-fade-up", "--anim-card": "k-pop", "--anim-chart": "k-grow-y", "--anim-quote": "k-zoom-in", "--anim-deco": "k-pop"},
  css="""
.slide[data-layout="cover"] { --slide-bg: linear-gradient(135deg,#c8400c 0%,#bf4a0b 55%,#b0500a 100%); --text: #fff; --text-2: #fff4ec; --accent: #fff; }
.slide[data-layout="cover"] .hero-shape { background: #fff; opacity: .16; }
.slide[data-layout="closing"] { --slide-bg: #2a1a14; --text: #fff; --text-2: #e7c9b8; }
.kpi { border-top: 8px solid var(--accent); }
"""),
# 3 ───────────────────────────────────────────────
T(id="dev-terminal", name="데브 터미널", name_en="Dev Terminal", use="테크 발표 · 개발자 컨퍼런스 · 기술 공유회", mood="개발자 · 정밀 · 다크",
  pack="tech", fonts=["jetbrains-mono", "nanum-gothic-coding"], kind="차용",
  sources=["dracula"], source_note="Dracula 공식 색상 스펙(MIT)의 색 값을 차용. 레이아웃·코드는 자체 제작. 이름에 'Dracula' 는 쓰지 않음.",
  vars={"--bg": "#282a36", "--slide-bg": "#282a36", "--surface": "#343746", "--text": "#f8f8f2", "--text-2": "#a7acc7", "--accent": "#50fa7b", "--accent-2": "#bd93f9", "--accent-3": "#ff79c6",
        "--accent-ink": "#282a36", "--border": "#44475a", "--chart-1": "#bd93f9", "--chart-2": "#ff79c6", "--chart-3": "#8be9fd", "--chart-4": "#ffb86c",
        "--font-display": '"JetBrains Mono", "Nanum Gothic Coding", monospace', "--font-body": '"Nanum Gothic Coding", "JetBrains Mono", monospace', "--fw-display": "800", "--fw-title": "700",
        "--ls-display": "-0.02em", "--kicker-transform": "none", "--ls-kicker": "0", "--fs-hero": "96px", "--fs-h2": "64px", "--fs-body": "38px", "--radius": "10px", "--radius-sm": "2px",
        "--card-bg": "#21222c", "--card-border": "1px solid #44475a", "--hero-bg": "#bd93f9", "--hero-radius": "18px",
        "--bg-pattern": "linear-gradient(rgba(248,248,242,.035) 1px, transparent 1px)", "--bg-pattern-size": "100% 6px", "--transition": "wipe", "--dur": ".7s", "--ease": "cubic-bezier(.2,.8,.2,1)",
        "--anim-kicker": "k-type", "--anim-title": "k-type", "--anim-body": "k-fade-right", "--anim-card": "k-fade-up", "--anim-chart": "k-grow-y", "--anim-quote": "k-type", "--anim-deco": "k-zoom-in"},
  css="""
.slide.is-active .title[data-anim] { animation-timing-function: steps(28, end); }
.title.hero::after { content: "▍"; color: var(--accent); animation: blink 1s steps(1) infinite; margin-left: 8px; }
@keyframes blink { 50% { opacity: 0; } }
.title:not(.hero):not(.xl)::before { content: "## "; color: var(--accent-2); }
.card::before { content: "● ● ●"; display: block; color: #6272a4; font-size: 22px; letter-spacing: 6px; margin: -16px 0 22px; }
.bullets li::before { content: ">"; width: auto; height: auto; background: none; color: var(--accent); transform: none; font-weight: 700; }
.toc .num { min-width: 150px; }
.toc .num::before { content: "0x"; color: #6272a4; font-size: .6em; }
.slide[data-layout="cover"] .hero-shape { width: 400px; height: 400px; top: 340px; }
@media (prefers-reduced-motion: reduce) { .title.hero::after { animation: none; } }
html.reduce-motion .title.hero::after { animation: none; }
"""),
# 4 ───────────────────────────────────────────────
T(id="minimal-mono", name="미니멀 모노", name_en="Minimal Mono", use="디자인 리뷰 · 철학/원칙 발표 · 미니멀 키노트", mood="여백 · 정적 · 모노톤",
  pack="design", fonts=["pretendard"], kind="자체",
  sources=[], source_note="자체 제작. (frontend-slides 의 'DO NOT USE: 의미 없는 그림자·글래스' 원칙만 일반 지침으로 참고)",
  vars={"--bg": "#fafafa", "--slide-bg": "#fafafa", "--surface": "#fafafa", "--text": "#111111", "--text-2": "#6b6b6b", "--accent": "#111111", "--accent-2": "#9a9a9a", "--accent-3": "#d4d4d4",
        "--accent-ink": "#fafafa", "--border": "#e2e2e2", "--chart-1": "#111111", "--chart-2": "#6b6b6b", "--chart-3": "#a3a3a3", "--chart-4": "#d4d4d4",
        "--font-display": fam("Pretendard Variable"), "--font-body": fam("Pretendard Variable"), "--fw-display": "700", "--fw-title": "600", "--fw-body": "300",
        "--pad-x": "200px", "--pad-y": "140px", "--radius": "0", "--radius-sm": "0", "--card-bg": "transparent", "--card-border": "0", "--card-pad": "40px 0 0",
        "--hero-bg": "transparent", "--hero-border": "2px solid #111", "--rule": "2px solid #111", "--transition": "fade", "--dur": ".9s", "--stagger": "120ms", "--dist": "24px",
        "--anim-kicker": "k-fade", "--anim-title": "k-fade-up", "--anim-body": "k-fade", "--anim-card": "k-fade", "--anim-chart": "k-grow-y", "--anim-quote": "k-fade", "--anim-deco": "k-fade"},
  css="""
.card { border-top: 2px solid #111 !important; }
.bullets li::before { width: 28px; height: 2px; border-radius: 0; background: #111; transform: translateY(-12px); }
.kicker { color: #6b6b6b; }
"""),
# 5 ───────────────────────────────────────────────
T(id="neon-cyber", name="네온 사이버", name_en="Neon Cyber", use="게임·e스포츠 · 야간 행사 · 해커톤 오프닝", mood="미래적 · 강렬 · 다크 네온",
  pack="event", fonts=["orbitron", "do-hyeon", "noto-sans-kr"], kind="차용",
  sources=["fs-presets"], source_note="frontend-slides 'Neon Cyber' 프리셋의 색 조합(딥 네이비 #0a0f1c · 시안 #00ffcc · 마젠타 #ff00aa)과 '네온 글로우·그리드' 시그니처를 차용(MIT). Fontshare 폰트(Clash Display/Satoshi)는 OFL 이 아니라 사용하지 않고 Orbitron/Do Hyeon 으로 대체.",
  vars={"--bg": "#0a0f1c", "--slide-bg": "#0a0f1c", "--surface": "#10182b", "--text": "#eafffb", "--text-2": "#8fa3c0", "--accent": "#00ffcc", "--accent-2": "#ff00aa", "--accent-3": "#ffe600",
        "--accent-ink": "#0a0f1c", "--border": "rgba(0,255,204,.28)", "--chart-4": "#5b6cff",
        "--font-display": '"Do Hyeon", "Orbitron", sans-serif', "--font-body": fam("Noto Sans KR"), "--fw-display": "400", "--fw-title": "400", "--ls-display": "0", "--fs-hero": "140px", "--fs-h2": "82px",
        "--radius": "4px", "--radius-sm": "2px", "--card-bg": "rgba(16,24,43,.85)", "--card-border": "1px solid rgba(0,255,204,.35)", "--card-shadow": "0 0 24px rgba(0,255,204,.18), inset 0 0 24px rgba(255,0,170,.08)",
        "--hero-bg": "transparent", "--hero-border": "6px solid #ff00aa", "--hero-shadow": "0 0 40px #ff00aa, inset 0 0 40px rgba(255,0,170,.6)",
        "--bg-pattern": "linear-gradient(rgba(0,255,204,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,204,.07) 1px, transparent 1px)", "--bg-pattern-size": "64px 64px",
        "--transition": "zoom", "--dur": ".7s",
        "--anim-kicker": "k-glitch", "--anim-title": "k-glitch", "--anim-body": "k-fade-left", "--anim-card": "k-zoom-in", "--anim-chart": "k-grow-y", "--anim-quote": "k-glitch", "--anim-deco": "k-zoom-in"},
  css="""
.title { text-shadow: 0 0 18px rgba(0,255,204,.55), 0 0 2px #fff; }
.kicker, .toc .num, .kpi .v { font-family: "Orbitron", "Do Hyeon", sans-serif; text-shadow: 0 0 14px currentColor; }
.kpi .v { color: var(--accent-2); }
.bar i { box-shadow: 0 0 18px currentColor; }
"""),
# 6 ───────────────────────────────────────────────
T(id="edu-pastel", name="에듀 파스텔", name_en="Edu Pastel", use="초중등 수업 · 교육 콘텐츠 · 키즈 프로그램", mood="친근 · 밝음 · 놀이",
  pack="edu", fonts=["jua", "gowun-dodum"], kind="참고",
  sources=["fs-presets"], source_note="frontend-slides 'Pastel Geometry'/'Split Pastel' 의 파스텔·둥근 카드 분위기만 참고. 색 값·코드 자체 제작.",
  vars={"--bg": "#fff9ee", "--slide-bg": "#fff9ee", "--surface": "#ffffff", "--text": "#3d3a4b", "--text-2": "#6f6a80", "--accent": "#ff7aa2", "--accent-2": "#5bb8f5", "--accent-3": "#ffc94d",
        "--accent-ink": "#2a2440", "--border": "#f0e2c8", "--chart-4": "#8fd694", "--font-display": '"Jua", "Gowun Dodum", sans-serif', "--font-body": fam("Gowun Dodum"),
        "--fw-display": "400", "--fw-title": "400", "--fw-strong": "400", "--ls-display": "0", "--kicker-transform": "none", "--ls-kicker": ".04em", "--fs-body": "42px",
        "--radius": "36px", "--radius-sm": "999px", "--card-bg": "#ffffff", "--card-border": "4px dashed #f6c9d6", "--hero-bg": "#ffc94d", "--hero-radius": "50%",
        "--bg-pattern": "radial-gradient(#f3dfbd 3px, transparent 3.5px)", "--bg-pattern-size": "48px 48px", "--transition": "slide", "--dur": ".8s",
        "--anim-kicker": "k-pop", "--anim-title": "k-drop", "--anim-body": "k-fade-up", "--anim-card": "k-pop", "--anim-chart": "k-grow-y", "--anim-quote": "k-pop", "--anim-deco": "k-drop"},
  css="""
.kpi .v { color: #c2185b; }
.kicker { display: inline-block; background: var(--accent-2); color: #2a2440; padding: 8px 26px; border-radius: 999px; }
.bullets li::before { width: 22px; height: 22px; background: var(--accent-3); border-radius: 50%; }
.cols .card:nth-child(2) { border-color: #bfe3fb; }
.toc .num { background: var(--accent); color: #2a2440; border-radius: 50%; min-width: 72px; height: 72px; display: inline-flex; align-items: center; justify-content: center; font-size: 34px; }
"""),
# 7 ───────────────────────────────────────────────
T(id="editorial-magazine", name="에디토리얼 매거진", name_en="Editorial Magazine", use="브랜드 스토리 · 매거진형 리포트 · 문화 기획", mood="문학적 · 고급 · 지면",
  pack="story", fonts=["noto-serif-kr", "playfair", "pretendard"], kind="차용",
  sources=["fs-presets"], source_note="frontend-slides 'Paper & Ink' 프리셋의 색(웜 크림 #faf9f7 · 차콜 #1a1a1a · 크림슨 #c41e3a)과 '드롭캡·풀쿼트·가는 가로선' 시그니처를 차용(MIT).",
  vars={"--bg": "#faf9f7", "--slide-bg": "#faf9f7", "--surface": "#f2efe9", "--text": "#1a1a1a", "--text-2": "#5a5550", "--accent": "#c41e3a", "--accent-2": "#1a1a1a", "--accent-3": "#b89b72",
        "--accent-ink": "#ffffff", "--border": "#d8d2c8", "--chart-1": "#1a1a1a", "--chart-2": "#c41e3a", "--chart-3": "#b89b72", "--chart-4": "#a39e97",
        "--font-display": serif("Playfair Display", "Noto Serif KR"), "--font-body": fam("Pretendard Variable"), "--fw-display": "900", "--fw-title": "900", "--ls-display": "-0.02em",
        "--radius": "0", "--radius-sm": "0", "--card-bg": "transparent", "--card-border": "0", "--card-pad": "36px 0 0", "--hero-bg": "#c41e3a", "--hero-radius": "0",
        "--rule": "1px solid #1a1a1a", "--transition": "fade", "--dur": ".9s",
        "--anim-kicker": "k-fade", "--anim-title": "k-wipe-up", "--anim-body": "k-fade-up", "--anim-card": "k-fade-up", "--anim-chart": "k-grow-y", "--anim-quote": "k-blur-in", "--anim-deco": "k-wipe-right"},
  css="""
.kicker { font-family: "Playfair Display", serif; font-style: italic; text-transform: none; letter-spacing: .02em; color: var(--accent); border-bottom: 1px solid #1a1a1a; padding-bottom: 14px; }
.card { border-top: 1px solid #1a1a1a !important; }
.cols { column-gap: 0; } .cols .card + .card { border-left: 1px solid #d8d2c8 !important; padding-left: 60px; }
.bullets li:first-child strong::first-letter { font-family: "Playfair Display", serif; font-size: 1.6em; color: var(--accent); }
.bullets li::before { display: none; }
.quote { font-style: italic; }
.hero-shape.pos-cover { width: 420px; height: 600px; top: 240px; }
"""),
# 8 ───────────────────────────────────────────────
T(id="retro-pixel", name="레트로 픽셀", name_en="Retro Pixel", use="게임 커뮤니티 · 레트로 테마 행사 · 동아리 발표", mood="8비트 · 장난스러움 · 향수",
  pack="event", fonts=["galmuri", "press-start"], kind="참고",
  sources=["hps-themes"], source_note="html-ppt-skill 'retro-tv' 의 스캔라인 아이디어만 참고. 픽셀 테두리·팔레트·코드는 자체 제작.",
  vars={"--bg": "#232946", "--slide-bg": "#232946", "--surface": "#2f3763", "--text": "#fffffe", "--text-2": "#b8c1ec", "--accent": "#ffd23f", "--accent-2": "#ff5d73", "--accent-3": "#3ee6a5",
        "--accent-ink": "#232946", "--border": "#fffffe", "--chart-4": "#7aa5ff", "--font-display": '"Galmuri11", "Press Start 2P", monospace', "--font-body": '"Galmuri11", monospace',
        "--fw-display": "700", "--fw-title": "700", "--ls-display": "0", "--fs-hero": "104px", "--fs-h2": "64px", "--fs-body": "36px", "--fs-kpi": "104px",
        "--radius": "0", "--radius-sm": "0", "--card-bg": "#2f3763", "--card-border": "6px solid #fffffe", "--card-shadow": "8px 8px 0 #121629",
        "--hero-bg": "#ffd23f", "--hero-radius": "0", "--hero-shadow": "12px 12px 0 #ff5d73",
        "--bg-pattern": "repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 2px, transparent 2px 5px)", "--bg-pattern-size": "auto",
        "--transition": "wipe", "--dur": ".6s", "--ease": "steps(6, end)",
        "--anim-kicker": "k-fade", "--anim-title": "k-pixel", "--anim-body": "k-fade-right", "--anim-card": "k-stamp", "--anim-chart": "k-grow-y", "--anim-quote": "k-type", "--anim-deco": "k-pop"},
  css="""
.kicker, .kpi .v, .toc .num { font-family: "Press Start 2P", "Galmuri11", monospace; }
.kicker { font-size: 24px; color: var(--accent-3); }
.bullets li::before { content: "▶"; width: auto; height: auto; background: none; color: var(--accent); transform: none; font-size: .7em; }
.title.hero { text-shadow: 6px 6px 0 #ff5d73; }
"""),
# 9 ───────────────────────────────────────────────
T(id="glass-aurora", name="글래스 오로라", name_en="Glass Aurora", use="제품 런칭 · 앱 소개 · 디자인 쇼케이스", mood="몽환 · 세련 · 반투명",
  pack="pitch", fonts=["pretendard", "syne"], kind="차용",
  sources=["hps-themes"], source_note="html-ppt-skill 'glassmorphism.css'(MIT)의 색(#0b1024 · #7dd3fc · #c084fc · #f0abfc)과 blur(28px)+saturate 유리 카드 값을 차용.",
  title="손끝에서 시작되는<br>새로운 정리 습관",
  vars={"--bg": "#0b1024", "--slide-bg": "radial-gradient(60% 60% at 18% 22%, rgba(125,211,252,.32), transparent 60%), radial-gradient(50% 55% at 82% 28%, rgba(192,132,252,.30), transparent 60%), radial-gradient(60% 60% at 60% 92%, rgba(240,171,252,.26), transparent 60%), #0b1024",
        "--surface": "rgba(255,255,255,.08)", "--text": "#f2f4ff", "--text-2": "#c3c8e6", "--accent": "#7dd3fc", "--accent-2": "#c084fc", "--accent-3": "#f0abfc", "--accent-ink": "#0b1024",
        "--border": "rgba(255,255,255,.18)", "--chart-4": "#86efac", "--font-display": fam("Pretendard Variable"), "--font-body": fam("Pretendard Variable"),
        "--radius": "30px", "--radius-sm": "14px", "--card-bg": "rgba(255,255,255,.08)", "--card-border": "1px solid rgba(255,255,255,.2)", "--card-blur": "blur(28px) saturate(170%)",
        "--card-shadow": "0 20px 60px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.12)",
        "--hero-bg": "linear-gradient(135deg,#7dd3fc,#c084fc 55%,#f0abfc)", "--hero-shadow": "0 0 120px rgba(192,132,252,.55)",
        "--transition": "rise", "--dur": ".9s",
        "--anim-kicker": "k-fade", "--anim-title": "k-blur-in", "--anim-body": "k-fade-up", "--anim-card": "k-zoom-in", "--anim-chart": "k-grow-y", "--anim-quote": "k-blur-in", "--anim-deco": "k-zoom-in"},
  css="""
.kicker { font-family: "Syne", "Pretendard Variable", sans-serif; letter-spacing: .3em; }
.hero-shape { filter: blur(2px); }
.slide[data-layout="cover"] .hero-shape { filter: blur(0); }
.kpi { text-align: left; }
.bar i { background: linear-gradient(180deg, var(--accent), var(--accent-2)); }
"""),
# 10 ──────────────────────────────────────────────
T(id="brutal-block", name="브루탈 블록", name_en="Brutal Block", use="크리에이티브 에이전시 · 해커톤 피치 · 캠페인 기획", mood="거침 · 직설 · 고대비",
  pack="design", fonts=["black-han-sans", "noto-sans-kr", "space-grotesk"], kind="차용",
  sources=["hps-themes"], source_note="html-ppt-skill 'neo-brutalism.css'(MIT)의 팔레트(#fffef0 · #ffd400 · #ff5ca8 · #3a7cff)와 '두꺼운 검은 테두리 + 하드 섀도' 값을 차용.",
  title="예쁘게 말고<br>분명하게",
  vars={"--bg": "#fffef0", "--slide-bg": "#fffef0", "--surface": "#ffffff", "--text": "#000000", "--text-2": "#222222", "--accent": "#e8308a", "--accent-2": "#ffd400", "--accent-3": "#3a7cff",
        "--accent-ink": "#000000", "--border": "#000000", "--chart-1": "#ffd400", "--chart-2": "#ff5ca8", "--chart-3": "#3a7cff", "--chart-4": "#000000",
        "--font-display": '"Black Han Sans", "Space Grotesk", sans-serif', "--font-body": fam("Noto Sans KR"), "--fw-display": "400", "--fw-title": "400", "--ls-display": "-0.01em", "--fs-hero": "150px",
        "--radius": "0", "--radius-sm": "0", "--border-w": "4px", "--card-bg": "#ffffff", "--card-border": "4px solid #000", "--card-shadow": "10px 10px 0 #000",
        "--hero-bg": "#ffd400", "--hero-radius": "0", "--hero-border": "6px solid #000", "--hero-shadow": "16px 16px 0 #000", "--rule": "10px solid #000",
        "--transition": "slide", "--dur": ".55s", "--ease": "cubic-bezier(.3,1.4,.5,1)",
        "--anim-kicker": "k-skew-in", "--anim-title": "k-stamp", "--anim-body": "k-skew-in", "--anim-card": "k-drop", "--anim-chart": "k-grow-y", "--anim-quote": "k-stamp", "--anim-deco": "k-stamp"},
  css="""
.kicker { display: inline-block; background: #000; color: #ffd400; padding: 10px 22px; transform: rotate(-2deg); font-family: "Space Grotesk", sans-serif; }
.tag { border: 3px solid #000; border-radius: 0; background: #ffd400; color: #000; }
.bar i { border: 4px solid #000; border-bottom: 0; }
.hero-shape.pos-cover { transform: rotate(8deg); }
.kpi .v { color: #000; -webkit-text-stroke: 0; }
"""),
# 11 ──────────────────────────────────────────────
T(id="nordic-frost", name="노르딕 프로스트", name_en="Nordic Frost", use="컨설팅 · 전략 보고 · 기획안 리뷰", mood="차분 · 북유럽 · 냉정",
  pack="workshop", fonts=["ibm-plex-sans-kr"], kind="차용",
  sources=["nord"], source_note="Nord 팔레트(MIT, nord0–nord15) 색 값을 차용. 레이아웃·코드 자체 제작.",
  title="전략을 문서로<br>정렬하는 법", 
  vars={"--bg": "#eceff4", "--slide-bg": "#eceff4", "--surface": "#e5e9f0", "--text": "#2e3440", "--text-2": "#4c566a", "--accent": "#4a6a94", "--accent-2": "#88c0d0", "--accent-3": "#a3be8c",
        "--accent-ink": "#eceff4", "--border": "#d8dee9", "--chart-1": "#5e81ac", "--chart-2": "#88c0d0", "--chart-3": "#a3be8c", "--chart-4": "#b48ead",
        "--font-display": fam("IBM Plex Sans KR"), "--font-body": fam("IBM Plex Sans KR"), "--fw-display": "700", "--fw-title": "600",
        "--radius": "16px", "--card-bg": "#e5e9f0", "--card-border": "1px solid #d8dee9", "--hero-bg": "#88c0d0", "--transition": "slide", "--dur": ".7s",
        "--anim-kicker": "k-fade-right", "--anim-title": "k-fade-up", "--anim-body": "k-fade-up", "--anim-card": "k-fade-up", "--anim-chart": "k-grow-y", "--anim-quote": "k-fade-up", "--anim-deco": "k-zoom-in"},
  css="""
.slide[data-layout="cover"], .slide[data-layout="closing"] { --slide-bg: #2e3440; --text: #eceff4; --text-2: #d8dee9; --accent: #88c0d0; }
.slide[data-layout="cover"] .hero-shape { background: #5e81ac; }
"""),
# 12 ──────────────────────────────────────────────
T(id="solar-paper", name="솔라 페이퍼", name_en="Solar Paper", use="학술 발표 · 연구 세미나 · 논문 디펜스", mood="학구적 · 따뜻한 종이 · 가독성",
  pack="research", fonts=["noto-serif-kr", "noto-sans-kr"], kind="차용",
  sources=["solarized"], source_note="Solarized(MIT) light 팔레트 값(base3 #fdf6e3 · base2 #eee8d5 · base02 #073642 · blue #268bd2 등)을 차용.",
  vars={"--bg": "#fdf6e3", "--slide-bg": "#fdf6e3", "--surface": "#eee8d5", "--text": "#073642", "--text-2": "#4d6168", "--accent": "#268bd2", "--accent-2": "#cb4b16", "--accent-3": "#859900",
        "--accent-ink": "#fdf6e3", "--border": "#ddd6c1", "--chart-1": "#268bd2", "--chart-2": "#2aa198", "--chart-3": "#859900", "--chart-4": "#6c71c4",
        "--font-display": serif("Noto Serif KR"), "--font-body": fam("Noto Sans KR"), "--fw-display": "900", "--fw-title": "700", "--fs-hero": "112px", "--fs-h2": "66px",
        "--radius": "6px", "--radius-sm": "2px", "--card-bg": "#eee8d5", "--card-border": "0", "--hero-bg": "transparent", "--hero-border": "4px solid #268bd2", "--hero-radius": "6px",
        "--rule": "4px solid #cb4b16", "--transition": "fade", "--dur": ".6s",
        "--anim-kicker": "k-fade", "--anim-title": "k-fade-up", "--anim-body": "k-fade", "--anim-card": "k-fade-up", "--anim-chart": "k-grow-y", "--anim-quote": "k-fade", "--anim-deco": "k-fade"},
  css="""
.card.callout::before { content: ""; display: block; height: 220px; margin-bottom: 24px; border-radius: 4px;
  background: repeating-linear-gradient(90deg, #93a1a1 0 2px, transparent 2px 60px), linear-gradient(transparent 70%, rgba(38,139,210,.25) 70%); }
.tag { background: transparent; color: var(--text-2); padding: 0; font-weight: 400; font-style: italic; }
.foot span:first-child::before { content: "§ "; }
"""),
# 13 ──────────────────────────────────────────────
T(id="data-slate", name="데이터 슬레이트", name_en="Data Slate", use="데이터 리포트 · KPI 대시보드 · 월간 지표 리뷰", mood="분석적 · 다크 · 수치 중심",
  pack="business", fonts=["gothic-a1", "jetbrains-mono"], kind="자체",
  sources=[], source_note="자체 제작.", title="숫자로 읽는<br>4분기 성과",
  vars={"--bg": "#0e1420", "--slide-bg": "#0e1420", "--surface": "#161e2e", "--text": "#e6edf7", "--text-2": "#8b9ab3", "--accent": "#3ddc97", "--accent-2": "#4aa3ff", "--accent-3": "#ffb547",
        "--accent-ink": "#0e1420", "--border": "#243049", "--chart-1": "#3ddc97", "--chart-2": "#4aa3ff", "--chart-3": "#ffb547", "--chart-4": "#ef6f6c",
        "--font-display": fam("Gothic A1"), "--font-body": fam("Gothic A1"), "--fw-display": "900", "--fw-title": "700", "--radius": "14px", "--card-bg": "#161e2e", "--card-border": "1px solid #243049",
        "--hero-bg": "#3ddc97", "--hero-radius": "14px", "--bg-pattern": "linear-gradient(#1a2335 1px, transparent 1px), linear-gradient(90deg, #1a2335 1px, transparent 1px)", "--bg-pattern-size": "120px 120px",
        "--transition": "fade", "--dur": ".7s",
        "--anim-kicker": "k-fade", "--anim-title": "k-fade-up", "--anim-body": "k-fade-up", "--anim-card": "k-fade-up", "--anim-chart": "k-grow-y", "--anim-quote": "k-fade-up", "--anim-deco": "k-grow-x"},
  css="""
.kpi .v, .toc .num { font-family: "JetBrains Mono", monospace; font-weight: 800; }
.kpi { border-left: 6px solid var(--accent); }
.kpis .kpi:nth-child(2) { border-color: var(--accent-2); } .kpis .kpi:nth-child(2) .v { color: var(--accent-2); }
.kpis .kpi:nth-child(3) { border-color: var(--accent-3); } .kpis .kpi:nth-child(3) .v { color: var(--accent-3); }
"""),
# 14 ──────────────────────────────────────────────
T(id="stage-black", name="스테이지 블랙", name_en="Stage Black", use="컨퍼런스 강연 · 대형 무대 키노트 · 오프닝 연설", mood="대형 타이포 · 무대 · 집중",
  pack="design", fonts=["pretendard"], kind="차용",
  sources=["reveal-black"], source_note="reveal.js black 테마(MIT)의 배경 #191919 · 본문 #fff · 강조 #42affa · 제목 굵기 600 · 중앙 정렬 구성을 차용. 폰트는 Source Sans Pro 대신 Pretendard.",
  title="생각을 바꾸는<br>18분", 
  vars={"--bg": "#191919", "--slide-bg": "#191919", "--surface": "#222222", "--text": "#ffffff", "--text-2": "#bdbdbd", "--accent": "#42affa", "--accent-2": "#ffffff", "--accent-3": "#7cc8ff",
        "--accent-ink": "#191919", "--border": "#333333", "--chart-4": "#666666", "--font-display": fam("Pretendard Variable"), "--font-body": fam("Pretendard Variable"),
        "--fw-display": "600", "--fw-title": "600", "--fs-hero": "160px", "--fs-h2": "84px", "--ls-display": "-0.02em", "--radius": "8px", "--card-bg": "#222222", "--card-border": "0",
        "--hero-bg": "#42affa", "--cover-align": "center", "--cover-text-align": "center", "--transition": "zoom", "--dur": ".8s",
        "--anim-kicker": "k-fade", "--anim-title": "k-zoom-in", "--anim-body": "k-fade-up", "--anim-card": "k-zoom-in", "--anim-chart": "k-grow-y", "--anim-quote": "k-zoom-in", "--anim-deco": "k-zoom-in"},
  css="""
.slide[data-layout="cover"] .hero-shape { width: 160px; height: 8px; border-radius: 0; right: auto; left: 880px; top: 820px; }
.slide[data-layout="cover"] .title, .slide[data-layout="cover"] .subtitle { max-width: none; }
.slide[data-layout="cover"] .meta { justify-content: center; }
.slide[data-layout="quote"] { align-items: center; text-align: center; } .quote .qmark { margin: 0 auto 20px; }
.slide[data-layout="closing"] .hero-shape { width: 300px; height: 300px; right: 810px; top: 120px; opacity: .25; }
"""),
# 15 ──────────────────────────────────────────────
T(id="warm-seminar", name="웜 세미나", name_en="Warm Seminar", use="사내 워크숍 · 교육 세미나 · 온보딩", mood="따뜻 · 차분 · 친절",
  pack="workshop", fonts=["sunflower", "noto-sans-kr"], kind="차용",
  sources=["marp-gaia"], source_note="Marp Core gaia 테마(MIT)의 색 변수($color-light #fff8e1 · $color-dark #455a64 · $color-primary #0288d1 · $color-secondary #81d4fa)와 '반전(invert) 표지' 구성을 차용.",
  vars={"--bg": "#fff8e1", "--slide-bg": "#fff8e1", "--surface": "#fff2c7", "--text": "#455a64", "--text-2": "#566a73", "--accent": "#0277bd", "--accent-2": "#81d4fa", "--accent-3": "#ffb300",
        "--accent-ink": "#ffffff", "--border": "#ecdcae", "--chart-4": "#90a4ae", "--font-display": '"Sunflower", "Noto Sans KR", sans-serif', "--font-body": fam("Noto Sans KR"),
        "--fw-display": "700", "--fw-title": "700", "--radius": "18px", "--card-bg": "#fff2c7", "--card-border": "0", "--hero-bg": "#81d4fa", "--transition": "slide", "--dur": ".7s",
        "--anim-kicker": "k-fade-right", "--anim-title": "k-fade-up", "--anim-body": "k-fade-up", "--anim-card": "k-fade-up", "--anim-chart": "k-grow-y", "--anim-quote": "k-fade-up", "--anim-deco": "k-pop"},
  css="""
.slide[data-layout="cover"], .slide[data-layout="closing"], .slide[data-layout="quote"] { --slide-bg: #455a64; --text: #fff8e1; --text-2: #cfd8dc; --accent: #81d4fa; }
.slide[data-layout="quote"] .hero-shape { background: #0288d1; }
"""),
# 16 ──────────────────────────────────────────────
T(id="pastel-mocha", name="파스텔 모카", name_en="Pastel Mocha", use="크리에이티브 포트폴리오 · 디자인 리뷰 · 스튜디오 소개", mood="부드러운 다크 · 파스텔 · 감성",
  pack="story", fonts=["hahmlet", "pretendard"], kind="차용",
  sources=["catppuccin"], source_note="Catppuccin palette(MIT)의 Mocha 색(base #1e1e2e · mauve #cba6f7 · pink #f5c2e7 · peach #fab387 · teal #94e2d5 등)을 차용.",
  title="작업실에서 보낸<br>열두 달", 
  vars={"--bg": "#1e1e2e", "--slide-bg": "#1e1e2e", "--surface": "#313244", "--text": "#cdd6f4", "--text-2": "#a6adc8", "--accent": "#cba6f7", "--accent-2": "#f5c2e7", "--accent-3": "#94e2d5",
        "--accent-ink": "#1e1e2e", "--border": "#45475a", "--chart-1": "#cba6f7", "--chart-2": "#fab387", "--chart-3": "#94e2d5", "--chart-4": "#89b4fa",
        "--font-display": serif("Hahmlet"), "--font-body": fam("Pretendard Variable"), "--fw-display": "700", "--fw-title": "700", "--ls-display": "-0.02em",
        "--radius": "28px", "--card-bg": "#181825", "--card-border": "1px solid #313244", "--hero-bg": "#f5c2e7", "--hero-radius": "42% 58% 60% 40% / 45% 45% 55% 55%",
        "--transition": "rise", "--dur": ".85s",
        "--anim-kicker": "k-fade", "--anim-title": "k-flip-up", "--anim-body": "k-fade-up", "--anim-card": "k-pop", "--anim-chart": "k-grow-y", "--anim-quote": "k-blur-in", "--anim-deco": "k-pop"},
  css="""
.kicker { color: var(--accent-3); }
.bullets li::before { border-radius: 50%; background: var(--accent-2); }
.kpi .v { color: var(--accent-2); }
"""),
# 17 ──────────────────────────────────────────────
T(id="hanji-heritage", name="한지 헤리티지", name_en="Hanji Heritage", use="문화·공공 행사 · 전통 예술 · 지역 축제", mood="전통 · 단아 · 오방색",
  pack="story", fonts=["song-myung", "gowun-batang"], kind="자체",
  sources=[], source_note="자체 제작(한지 질감은 SVG 노이즈 필터, 오방색 계열 팔레트 자체 선정).", title="천 년의 결,<br>오늘의 손끝",
  vars={"--bg": "#f3ead8", "--slide-bg": "#f3ead8", "--surface": "#ece0c7", "--text": "#1f1b16", "--text-2": "#5e5345", "--accent": "#b83b32", "--accent-2": "#2f4f86", "--accent-3": "#d9a521",
        "--accent-ink": "#f3ead8", "--border": "#d6c6a6", "--chart-1": "#b83b32", "--chart-2": "#2f4f86", "--chart-3": "#d9a521", "--chart-4": "#1f1b16",
        "--font-display": serif("Song Myung"), "--font-body": serif("Gowun Batang"), "--fw-display": "400", "--fw-title": "400", "--fw-strong": "700", "--ls-display": "0.02em", "--kicker-transform": "none",
        "--radius": "4px", "--radius-sm": "2px", "--card-bg": "rgba(255,250,240,.6)", "--card-border": "1px solid #d6c6a6", "--hero-bg": "#b83b32", "--hero-radius": "18px",
        "--bg-pattern": "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3'/><feColorMatrix values='0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .28  0 0 0 .22 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        "--bg-pattern-size": "300px 300px", "--transition": "fade", "--vt-dur": ".9s", "--dur": "1s", "--stagger": "140ms",
        "--anim-kicker": "k-fade", "--anim-title": "k-fade-down", "--anim-body": "k-fade", "--anim-card": "k-fade-up", "--anim-chart": "k-grow-y", "--anim-quote": "k-blur-in", "--anim-deco": "k-stamp"},
  css="""
.hero-shape.pos-cover { width: 300px; height: 300px; right: 220px; top: 330px; transform: rotate(-6deg); }
.hero-shape.pos-cover::after { content: "결"; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: "Song Myung", serif; font-size: 170px; color: #f3ead8; }
.kicker { color: var(--accent-2); border-left: 6px solid var(--accent); padding-left: 20px; }
.bullets li::before { width: 14px; height: 14px; border-radius: 0; transform: translateY(-6px) rotate(45deg); }
"""),
# 18 ──────────────────────────────────────────────
T(id="eco-green", name="에코 그린", name_en="Eco Green", use="ESG · 지속가능경영 보고 · 환경 캠페인", mood="자연 · 건강 · 희망",
  pack="esg", fonts=["noto-sans-kr"], kind="자체", sources=[], source_note="자체 제작.",
  vars={"--bg": "#f4f8f1", "--slide-bg": "#f4f8f1", "--surface": "#e6f0df", "--text": "#1d3b2a", "--text-2": "#4f6b58", "--accent": "#2e7d4f", "--accent-2": "#9cc63b", "--accent-3": "#f2b134",
        "--accent-ink": "#ffffff", "--border": "#cfe0c5", "--chart-4": "#6fb7a8", "--font-display": fam("Noto Sans KR"), "--font-body": fam("Noto Sans KR"), "--fw-display": "900", "--fw-title": "700",
        "--radius": "32px", "--card-bg": "#e6f0df", "--card-border": "0", "--hero-bg": "#9cc63b", "--hero-radius": "62% 38% 55% 45% / 48% 60% 40% 52%",
        "--transition": "rise", "--dur": ".85s",
        "--anim-kicker": "k-fade", "--anim-title": "k-rise", "--anim-body": "k-fade-up", "--anim-card": "k-rise", "--anim-chart": "k-grow-y", "--anim-quote": "k-fade-up", "--anim-deco": "k-pop"},
  css="""
.slide[data-layout="cover"] { --slide-bg: #1d3b2a; --text: #f4f8f1; --text-2: #c4dbc0; --accent: #9cc63b; }
.bullets li::before { border-radius: 50% 0; width: 22px; height: 22px; background: var(--accent-2); }
"""),
# 19 ──────────────────────────────────────────────
T(id="care-teal", name="케어 틸 (고대비)", name_en="Care Teal", use="헬스케어 · 공공기관 · 접근성 우선 발표", mood="명료 · 신뢰 · 고대비(AA 이상)",
  pack="health", fonts=["pretendard"], kind="자체", sources=["open-color"], source_note="자체 제작. 보조 색 후보 선정에 Open Color(MIT) 팔레트를 참고(값 직접 사용 안 함).",
  vars={"--bg": "#ffffff", "--slide-bg": "#ffffff", "--surface": "#eef7f6", "--text": "#0b2530", "--text-2": "#33505b", "--accent": "#00695c", "--accent-2": "#c2410c", "--accent-3": "#1d4ed8",
        "--accent-ink": "#ffffff", "--border": "#b9d6d2", "--chart-4": "#5b6b73", "--font-display": fam("Pretendard Variable"), "--font-body": fam("Pretendard Variable"), "--fw-body": "500",
        "--fs-body": "44px", "--fs-small": "30px", "--radius": "16px", "--card-bg": "#eef7f6", "--card-border": "2px solid #b9d6d2", "--hero-bg": "#00695c", "--hero-radius": "50%",
        "--transition": "fade", "--dur": ".45s", "--dist": "20px", "--stagger": "60ms",
        "--anim-kicker": "k-fade", "--anim-title": "k-fade", "--anim-body": "k-fade", "--anim-card": "k-fade", "--anim-chart": "k-grow-y", "--anim-quote": "k-fade", "--anim-deco": "k-fade"},
  css="""
.slide[data-layout="cover"] .hero-shape::after { content: "+"; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 360px; font-weight: 300; line-height: 1; }
.bullets li { color: #0b2530; } .bullets li span { color: #33505b; }
"""),
# 20 ──────────────────────────────────────────────
T(id="luxury-noir", name="럭셔리 누아르", name_en="Luxury Noir", use="프리미엄 브랜드 런칭 · VIP 초청 행사 · 갤러리", mood="고급 · 고요 · 골드",
  pack="story", fonts=["cormorant", "nanum-myeongjo"], kind="차용",
  sources=["fs-presets"], source_note="frontend-slides 'Dark Botanical' 프리셋의 색(#0f0f0f · #e8e4df · #9a9590 · #d4a574 · #c9b896 · #e8b4b8)과 '가는 세로선·이탤릭 시그니처' 아이디어를 차용(MIT).",
  title="빛을 담은<br>겨울 컬렉션",
  vars={"--bg": "#0f0f0f", "--slide-bg": "#0f0f0f", "--surface": "#171615", "--text": "#e8e4df", "--text-2": "#9a9590", "--accent": "#d4a574", "--accent-2": "#c9b896", "--accent-3": "#e8b4b8",
        "--accent-ink": "#0f0f0f", "--border": "#2b2825", "--chart-1": "#d4a574", "--chart-2": "#c9b896", "--chart-3": "#e8b4b8", "--chart-4": "#6f6a64",
        "--font-display": serif("Cormorant Garamond", "Nanum Myeongjo"), "--font-body": serif("Nanum Myeongjo"), "--fw-display": "700", "--fw-title": "700", "--fw-body": "400", "--ls-display": "0",
        "--ls-kicker": ".42em", "--radius": "0", "--radius-sm": "0", "--card-bg": "transparent", "--card-border": "1px solid #3a3530", "--hero-bg": "transparent", "--hero-border": "1px solid #d4a574",
        "--rule": "1px solid #d4a574", "--cover-align": "center", "--cover-text-align": "center", "--transition": "fade", "--vt-dur": "1s", "--dur": "1.2s", "--stagger": "160ms", "--dist": "28px",
        "--anim-kicker": "k-fade", "--anim-title": "k-blur-in", "--anim-body": "k-fade-up", "--anim-card": "k-fade", "--anim-chart": "k-grow-y", "--anim-quote": "k-blur-in", "--anim-deco": "k-fade"},
  css="""
.slide[data-layout="cover"] .hero-shape { width: 760px; height: 760px; right: 580px; top: 160px; }
.slide[data-layout="cover"] .title, .slide[data-layout="cover"] .subtitle { max-width: none; }
.slide[data-layout="cover"] .meta { justify-content: center; }
.slide::after { content: ""; position: absolute; left: 90px; top: 110px; bottom: 110px; width: 1px; background: #3a3530; }
.kicker { font-family: "Cormorant Garamond", serif; font-style: italic; }
.bullets li::before { width: 40px; height: 1px; border-radius: 0; background: var(--accent); transform: translateY(-14px); }
.title { font-style: normal; }
"""),
]
