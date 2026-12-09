---
description: 애니메이션 HTML 발표자료 만들기 (ppt-html-make 스킬)
---

<!-- installed-by: ppt-html-make (OpenCode 2.x 커맨드 형식: ~/.config/opencode/commands/ppt.md) -->
`ppt-html-make` 스킬을 skill 도구로 로드하고(id: ppt-html-make) 그 절차를 그대로 따라 발표자료를 만들어 줘.

요청: $ARGUMENTS

- 요청에 `template=<id>` 가 있으면 그 템플릿을 쓰고, 없으면 용도에 맞는 템플릿 3개를 추천한 뒤 1순위를 제안해.
- 파일 경로가 있으면 그 파일을 원고로 읽어.
- 결과는 ./ppt-out/ 아래 단일 HTML 로 만들고, 검증 결과와 함께 경로를 알려 줘.
