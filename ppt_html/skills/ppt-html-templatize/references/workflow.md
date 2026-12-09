# 워크플로우 상세 (T0~T8)

`TZ` = `node <스킬 루트>/scripts/templatize.mjs`. 모든 명령은 JSON 을 stdout 으로 낸다.

| 단계 | 명령 | 주체 | 산출(작업 폴더 `<work>`) |
|---|---|---|---|
| T0 출처 확인 | `TZ detect <deck>` → 사용자 질문 | 모델 | 답 → `--attest` / `--kind 차용 …` / (없음=참고) |
| T1 감지 | `detect` | 스크립트 | `adapter`, `slides`, `license`(라이선스 힌트), `aspect` |
| T2 렌더 | `extract` | 스크립트(Chrome) | `src-shots/NN.png` (최대 12장 층화 표본) |
| T3 측정 | `extract` | 스크립트 | `extract.json` (슬라이드별 bg·texts·boxes·media·anims) |
| T4 초안 | `extract` | 스크립트 | `tokens.json`, `layout-map.json`, `motion.json` |
| T5 해석 | `propose …` → 모델 편집 | 모델 | `template-spec.json` |
| T6 생성 | `generate [--force]` | 스크립트 | `<out>/<id>/{theme.css,template.json,preview.html,provenance.json,NOTICE?}` + `<out>/index.json` |
| T7 검증 | `verify` | 스크립트 | `<work>/{parity.html,verify.json,compare.png}`, `<out>/<id>/{report.md,preview.png,preview-sheet.png,compare.png(참고 제외)}` + template.json 의 status·verify |
| T8 보고 | — | 모델 | 최종 메시지 |

`run` = extract → propose → generate → verify, verify 가 미달이면 `applyHints`(배경색·넘침 보정) 후 재생성(최대 `--rounds 3`).

## 기본 경로
- `--work` 기본 `./.ppt-html/work/<입력 파일 SHA-256 앞 6자리>`
- `--out` 기본 `./.ppt-html/templates` — ppt-html-make 가 템플릿 해석 시 자동으로 읽는 프로젝트 로컬 폴더.
- 작업 폴더에는 원본 스크린샷·parity 덱(원본 문구 포함)이 있으므로 **공유·커밋하지 않는다**(`.ppt-html/work` 를 .gitignore 에).

## 상태 값
- `final`: 통과 쌍 ≥ 70% + M6(대비) OK + 넘침 0.
- `draft`: 그 외, 또는 Chrome 없이 정적 추출만 한 경우. `template.json` 의 `status`/`verify` 에 기록되고 ppt-html-make 의 템플릿 목록에도 표시된다.

## 다시 만들기
spec 을 고친 뒤 `TZ generate --force && TZ verify`. id 를 바꾸면 새 폴더가 생긴다(이전 폴더는 직접 지운다).
