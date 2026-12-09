# 측정 → 테마 변수 매핑

## 측정(브라우저 안 `__ptMeasure`)
- 캔버스를 1920×1080 으로 정규화: `fit = min(1920/w, 1080/h)`, 비 16:9 는 경고 후 레터박스 기준.
- 텍스트: 가장 가까운 블록 조상 단위로 묶음(링크·code 등 인라인은 같은 블록, 인라인 색은 `inline_colors`).
  각 블록의 글꼴·크기·굵기·자간·대소문자 변환·정렬·색·위치, `in_li`/`in_quote`/`in_aside`/`in_foot`/`in_code` 플래그.
- 상자: 배경·테두리·반경·그림자가 있는 요소. 미디어: img/svg/canvas/video/iframe(값만, 파일은 안 옮김).
- 애니메이션: `getAnimations()` 첫 프레임(opacity·transform·clip-path·filter)과 duration/delay/easing.
- 반복 요소(모든 표본에 같은 텍스트 = 꼬리말·로고 문구)는 감지해 제외하고 브랜드 토큰 후보로 쓴다.

## 색
1. 면적 가중 색 수집 → OKLab 변환 → 결정적 군집(ΔE_OK < 0.04 병합).
2. 역할: 가장 넓은 배경 → `--bg`/`--slide-bg`, 본문 글자 최빈 → `--text`, 보조 글자 → `--text-2`,
   채도 높은 순 → `--accent`, `--accent-2`, `--accent-3`, 카드 배경 → `--surface`/`--card-bg`, 선 → `--border`.
3. `--chart-1..4` = accent 계열, `--accent-ink` = accent 위 대비 높은 글자색.
4. **WCAG 대비 보정**: text/bg ≥ 4.5, text-2/bg ≥ 4.5 가 되도록 OKLab 명도만 조정(보정 내역은 notes).

## 글꼴
- 측정한 family 를 `assets/font-registry.json` 의 OFL 폰트로 대체(별칭 표 + 분류: serif/sans/mono/display, 한글 지원).
- 원본 폰트 파일은 복사하지 않는다. CSS 는 https CDN 링크만.

## 크기·간격
- 제목/본문/작은 글자 크기는 **전역 배율 하나**로 런타임 범위에 맞춘다(비율 유지). 예: reveal 데모 ×0.80.
- `--pad-x/--pad-y` 는 텍스트 외곽 최소값의 최빈값을 범위 안으로 clamp. `--radius`·`--border-w`·`--shadow` 는 상자 최빈값.
- 가운데 정렬 덱(표본의 60% 이상에서 가장 큰 제목이 가운데) → 본문 레이아웃에 `justify/align center` layout_css.

## 우리 런타임 덱(`ours`)
CSS 변수를 직접 읽는다(가장 정확). `url()` 값(배경 패턴 SVG 등)은 보안 규칙상 `none` 으로 바꾸고 notes 에 남긴다.
