# 내보내기 (PDF / PPTX)

## PDF
`PH export deck.html --pdf [-o deck.pdf]` — Chrome 인쇄(`@page 1920px 1080px`, 배경 포함). 슬라이드 1장 = 1페이지. Chrome 이 없으면 종료 코드 2(건너뜀).

## PPTX (옵트인, D-05)
**진행 전에 사용자에게 알릴 문구(그대로 써도 됨):**
> PPTX 는 HTML 을 근사 변환한 파일입니다. 입장 효과·전환은 가장 가까운 PowerPoint 효과로 바뀌고, 모프·블러·글로우·배경 패턴·카운트업 같은 HTML 전용 효과는 빠지거나 정지 이미지처럼 보일 수 있습니다. PowerPoint 에서의 재생은 아직 검증하지 않았습니다.

1. `PH export deck.html --pptx`
2. 종료 코드 2 + "dom-to-pptx 가 필요" → 사용자 동의를 받고 `--install-deps` 를 붙여 다시 실행. `dom-to-pptx@2.1.3` 을 **사용자 캐시**(Linux/macOS `~/.cache/ppt-html/`, Windows `%LOCALAPPDATA%\ppt-html\`, 환경변수 `PPT_HTML_CACHE` 로 변경 가능)에만 설치한다. 스킬 폴더·사용자 레포는 건드리지 않는다.
3. 결과 JSON 의 `animations_mapped`, `unmapped`, `page_errors` 를 보고한다.

PPTX 를 처음부터 염두에 둔 덱이면 deck.json 에 `"pptx": true` 를 넣고 `pptx_risk: low` 템플릿을 고른다.
