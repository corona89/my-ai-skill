# -*- coding: utf-8 -*-
"""폰트·출처 레지스트리 (라이선스는 2026-12-09 KST 에 gh api / LICENSE 파일로 직접 확인)."""

GF = "https://fonts.googleapis.com/css2?family={}&display=swap"

FONTS = {
    # key: (CSS family 이름, CSS URL, 라이선스, 출처, 비고)
    "pretendard": ("Pretendard Variable", "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css",
                   "OFL-1.1", "https://github.com/orioncactus/pretendard", "GitHub API 는 NOASSERTION, LICENSE 본문이 SIL OFL 1.1 (확인)"),
    "suit": ("SUIT Variable", "https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/variable/woff2/SUIT-Variable.css", "OFL-1.1", "https://github.com/sun-typeface/SUIT", ""),
    "galmuri": ("Galmuri11", "https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css", "OFL-1.1", "https://github.com/quiple/galmuri", "픽셀 한글"),
    "noto-sans-kr": ("Noto Sans KR", GF.format("Noto+Sans+KR:wght@300;400;700;900"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/notosanskr", ""),
    "noto-serif-kr": ("Noto Serif KR", GF.format("Noto+Serif+KR:wght@400;700;900"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/notoserifkr", ""),
    "gowun-batang": ("Gowun Batang", GF.format("Gowun+Batang:wght@400;700"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/gowunbatang", ""),
    "gowun-dodum": ("Gowun Dodum", GF.format("Gowun+Dodum"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/gowundodum", ""),
    "jua": ("Jua", GF.format("Jua"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/jua", ""),
    "black-han-sans": ("Black Han Sans", GF.format("Black+Han+Sans"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/blackhansans", ""),
    "do-hyeon": ("Do Hyeon", GF.format("Do+Hyeon"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/dohyeon", ""),
    "nanum-myeongjo": ("Nanum Myeongjo", GF.format("Nanum+Myeongjo:wght@400;700;800"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/nanummyeongjo", ""),
    "ibm-plex-sans-kr": ("IBM Plex Sans KR", GF.format("IBM+Plex+Sans+KR:wght@300;400;600;700"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/ibmplexsanskr", "폰트 이름의 'Plex' 는 예약 폰트명(RFN) — 폰트를 수정·재배포할 때만 해당"),
    "hahmlet": ("Hahmlet", GF.format("Hahmlet:wght@300;400;700;900"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/hahmlet", ""),
    "gothic-a1": ("Gothic A1", GF.format("Gothic+A1:wght@300;400;700;900"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/gothica1", ""),
    "nanum-gothic-coding": ("Nanum Gothic Coding", GF.format("Nanum+Gothic+Coding:wght@400;700"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/nanumgothiccoding", ""),
    "jetbrains-mono": ("JetBrains Mono", GF.format("JetBrains+Mono:wght@400;700;800"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/jetbrainsmono", ""),
    "song-myung": ("Song Myung", GF.format("Song+Myung"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/songmyung", ""),
    "sunflower": ("Sunflower", GF.format("Sunflower:wght@300;500;700"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/sunflower", ""),
    "space-grotesk": ("Space Grotesk", GF.format("Space+Grotesk:wght@400;700"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/spacegrotesk", "라틴 전용"),
    "playfair": ("Playfair Display", GF.format("Playfair+Display:ital,wght@0,700;0,900;1,700"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/playfairdisplay", "라틴 전용"),
    "press-start": ("Press Start 2P", GF.format("Press+Start+2P"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/pressstart2p", "라틴 전용"),
    "orbitron": ("Orbitron", GF.format("Orbitron:wght@500;700;900"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/orbitron", "라틴 전용"),
    "cormorant": ("Cormorant Garamond", GF.format("Cormorant+Garamond:ital,wght@0,500;0,700;1,500"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/cormorantgaramond", "라틴 전용"),
    "syne": ("Syne", GF.format("Syne:wght@600;800"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/syne", "라틴 전용"),
    "bebas": ("Bebas Neue", GF.format("Bebas+Neue"), "OFL-1.1", "https://github.com/google/fonts/tree/main/ofl/bebasneue", "라틴 전용"),
}

SOURCES = {
    "reveal-black": {"name": "reveal.js — black 테마 (css/theme/black.scss)", "url": "https://github.com/hakimel/reveal.js/blob/master/css/theme/black.scss",
                     "license": "MIT", "copyright": "Copyright (C) 2011-2026 Hakim El Hattab, http://hakim.se, and reveal.js contributors"},
    "marp-gaia": {"name": "Marp Core — gaia 테마 (themes/gaia.scss)", "url": "https://github.com/marp-team/marp-core/blob/main/themes/gaia.scss",
                  "license": "MIT", "copyright": "Copyright (c) 2018 Marp team (marp-team@marp.app)"},
    "fs-presets": {"name": "frontend-slides — STYLE_PRESETS.md", "url": "https://github.com/zarazhangrui/frontend-slides/blob/main/STYLE_PRESETS.md",
                   "license": "MIT", "copyright": "Copyright (c) 2025 Zara Zhang"},
    "hps-themes": {"name": "html-ppt-skill — assets/themes/*.css", "url": "https://github.com/lewislulu/html-ppt-skill/tree/main/assets/themes",
                   "license": "MIT", "copyright": "Copyright (c) 2026 lewis <sudolewis@gmail.com>"},
    "catppuccin": {"name": "Catppuccin palette (Mocha)", "url": "https://github.com/catppuccin/palette/blob/main/palette.json",
                   "license": "MIT", "copyright": "Copyright (c) 2021 Catppuccin"},
    "nord": {"name": "Nord palette (src/nord.css)", "url": "https://github.com/nordtheme/nord/blob/develop/src/nord.css",
             "license": "MIT", "copyright": "Copyright (c) 2016-present Sven Greb <development@svengreb.de> (https://www.svengreb.de)"},
    "solarized": {"name": "Solarized palette (README 값)", "url": "https://github.com/altercation/solarized",
                  "license": "MIT", "copyright": "Copyright (c) 2011 Ethan Schoonover"},
    "dracula": {"name": "Dracula color spec", "url": "https://draculatheme.com/spec",
                "license": "MIT", "copyright": "Copyright (c) 2023 Dracula Theme (github.com/dracula/dracula-theme LICENSE)"},
    "open-color": {"name": "Open Color", "url": "https://github.com/yeun/open-color", "license": "MIT", "copyright": "Copyright (c) 2016 heeyeun"},
}
