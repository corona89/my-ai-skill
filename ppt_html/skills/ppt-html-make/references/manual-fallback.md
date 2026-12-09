# 수동 절차 (Node 18+ 를 쓸 수 없을 때)

스크립트 없이도 같은 덱을 만들 수 있다. 결과는 단일 파일이 아니라 **폴더(3~4파일)** 가 된다.

1. 출력 폴더 `./ppt-out/<slug>/` 를 만든다(이미 있으면 `-2`).
2. 파일 복사(셸 명령: macOS/Linux `cp`, Windows `Copy-Item`):
   - `<스킬 루트>/assets/templates/_runtime/deck.css` → `deck.css`
   - `<스킬 루트>/assets/templates/_runtime/deck.js` → `deck.js`
   - `<스킬 루트>/assets/templates/<템플릿 id>/theme.css` → `theme.css`
3. `<스킬 루트>/assets/templates/<템플릿 id>/preview.html` 을 `deck.html` 로 복사한 뒤:
   - `href="../_runtime/deck.css"` → `href="deck.css"`, `src="../_runtime/deck.js"` → `src="deck.js"` 로 바꾼다.
   - `<main id="stage"> … </main>` 안의 `<section class="slide" …>` 들을 내 내용으로 바꾼다. 구조는 `references/layouts.md` 계약을 그대로 따른다.
4. 확인: 브라우저로 열어 → 키로 넘겨 보고, 주소 끝에 `?export` 를 붙여 모든 슬라이드가 1920×1080 안에 들어오는지 본다.
5. 사용자에게 "Node 18 이상을 설치하면 단일 HTML·자동 검증·PDF 를 쓸 수 있다"고 안내한다.
