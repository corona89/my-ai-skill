# 수동 절차 (Node 또는 Chrome 이 없을 때)

## Chrome 없음
`TZ extract` 가 정적 모드로 동작한다(종료 코드 2): HTML 의 `<style>` 안 CSS 사용자 정의 변수(`--*`, `url()` 등 위험 값 제외)만 읽어 초안을 만든다(computed style·레이아웃·모션 미측정). 변수를 쓰지 않는 덱이면 거의 비어 있으므로 기본값 위주가 된다.
결과는 항상 `draft`, 신뢰도 low. "렌더 비교 미검증"을 보고에 명시하고 Chrome/Edge 설치를 권한다.

## Node 없음
1. 원본 덱을 브라우저로 열고 개발자 도구로 배경·본문·강조 색, 제목/본문 글꼴과 크기를 적는다.
2. 내장 템플릿 하나(`assets/templates/<비슷한 id>/`)의 `theme.css` 를 복사해 변수 값만 바꾼다(원본 CSS 를 붙여 넣지 않는다).
3. `template.json` 의 id·name·use·mood·origin(kind) 을 고친다. 차용이면 NOTICE 를 `assets/notice-templates/` 를 참고해 쓴다.
4. 폴더를 `./.ppt-html/templates/<id>/` 에 둔다. 검증은 Node 를 설치한 뒤 `TZ verify`.
