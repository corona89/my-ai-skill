# 출처 · 라이선스 규칙 (SKILL_SPEC §8.9)

## 분류
| kind | 조건 | 결과물 |
|---|---|---|
| 자체 | `--attest`: 사용자가 본인(조직) 소유 또는 허락을 확인 | 템플릿 + compare.png |
| 차용 | `--kind 차용 --license <MIT·Apache-2.0·CC0-1.0·BSD>` + 출처 이름 | 템플릿 + `NOTICE`(저작권 행·라이선스 전문 템플릿) + compare.png |
| 참고 | 그 밖(불명·비허용·미확인) — **강제** | 템플릿(값만). compare.png 는 작업 폴더에만 |

`detect` 의 `license`(HTML·로컬 CSS 주석의 라이선스 문구, 입력 폴더에서 위로 4단계까지의 LICENSE/COPYING 파일)는 **힌트일 뿐**이다. 라이선스는 사용자에게 확인한다.

## 자동 검사
- **브랜드 토큰**: 원본 title·generator(ppt-html 생성기는 제외)·도메인·이메일·반복 꼬리말 단어가 id/name/name_en/use/mood 에 있으면 생성 거부.
- **20자 연속 일치**: 자체가 아닌 경우 theme.css·template.json·preview.html 에 원본 HTML/CSS 와 20자 이상 연속 일치가 있으면 실패.
- **provenance.json**: 입력 파일의 SHA-256 과 어댑터·분류·일시만. 경로·URL·제목은 넣지 않는다(출처 URL 은 차용일 때 NOTICE 에만).
- 로고·이미지·폰트 파일은 옮기지 않는다. 미디어는 위치·크기만 측정한다.

## 사용자에게 알릴 것
- 디자인 "느낌"을 옮겨도 원본 저작권이 사라지지 않는다. 상표·로고·고유 일러스트는 쓰지 않는다.
- 차용 템플릿을 배포하면 NOTICE 를 함께 둔다.
