---
description: 기존 HTML 덱의 디자인을 ppt-html 템플릿으로 추출 (ppt-html-templatize 스킬)
---

<!-- installed-by: ppt-html-make (OpenCode 2.x 커맨드 형식: ~/.config/opencode/commands/ppt-template.md) -->
`ppt-html-templatize` 스킬을 skill 도구로 로드하고(id: ppt-html-templatize) 그 절차(T0~T8)를 그대로 따라 줘.

대상 덱과 요청: $ARGUMENTS

- 먼저 `detect` 로 어댑터와 라이선스 힌트를 확인하고, 출처(본인 소유/허락 여부, 라이선스)를 한 번에 물어본 뒤 진행해. 확인 없이 `--attest`·`--kind 차용` 을 붙이지 마.
- 결과 템플릿은 ./.ppt-html/templates/<id>/ 에 두고, status(final/draft)·통과 수·표현 한계·NOTICE 여부와 `ppt-html-make` 에서 쓰는 법을 알려 줘.
