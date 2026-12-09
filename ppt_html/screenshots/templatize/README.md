# 역방향 템플릿화 시연 (2026-12-09 KST)

재현: `node ppt_html/tools/templatize-demo.mjs --reveal <reveal.js 패키지 폴더>` (reveal.js 는 `npm pack reveal.js` 로 받은 6.0.2, MIT).

| 파일 | 내용 |
|---|---|
| `a-1-source-hanji-heritage.png` | (a) 원본: ppt-html-make 샘플 원고 + 내장 `hanji-heritage` 로 만든 덱 9장 |
| `a-2-compare.png` | (a) 원본 / 추출 템플릿 parity / 차이 히트맵 (축소본) |
| `a-3-rebuilt-paper-seal.png` | (a) 추출 템플릿 `paper-seal`(자체) 로 같은 원고 재빌드 — **final 8/9** |
| `a-4-template-preview-sheet.png` | (a) 추출 템플릿 미리보기(한국어 기본 콘텐츠 7장) |
| `a-report.md` | (a) 검증 보고서 |
| `b-1-source-reveal-demo.png` | (b) 원본: reveal.js 6.0.2 `demo.html`(black 테마, 960×700, 41장) 표본 12장 |
| `b-2-compare.png` | (b) 비교(축소본) |
| `b-3-rebuilt-charcoal-sky.png` | (b) 추출 템플릿 `charcoal-sky`(차용, MIT) 로 우리 샘플 원고 빌드 — **draft 1/12** |
| `b-4-template-preview-sheet.png` | (b) 추출 템플릿 미리보기 |
| `b-report.md`, `b-NOTICE.txt` | (b) 검증 보고서, 차용 고지(MIT 전문) |

(b) 가 draft 인 이유: reveal 데모는 코드 하이라이트·iframe·이미지/동영상 배경·auto-animate·`r-fit-text` 처럼 7개 레이아웃으로 표현할 수 없는 슬라이드가 대부분이고,
960×700 비 16:9 캔버스라 텍스트 상자 위치(M3)가 어긋난다. 색(M1)은 12쌍 중 9쌍 통과, 배경 ΔE 는 전부 ≤ 0.04. 합격선을 낮추지 않고 draft 로 둠.
원본 스크린샷(b-1, b-2)은 MIT 저작물(reveal.js 데모)의 화면이며 `b-NOTICE.txt` 의 고지를 따른다.
