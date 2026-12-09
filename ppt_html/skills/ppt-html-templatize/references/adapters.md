# 어댑터

| 어댑터 | 감지 | 슬라이드 이동 | 신뢰도 |
|---|---|---|---|
| ours | `#stage .slide[data-layout]` | `?export` 로 열고 슬라이드별 활성화, CSS 변수 직접 읽기 | 높음 |
| reveal | `window.Reveal` / `.reveal .slides` | `Reveal.isReady` 대기, transition none·controls/progress 끔, fragment 모두 표시, `Reveal.slide(h, v)` | 중간 |
| generic | 그 외(`section`, `.slide`, 큰 고정 크기 div 휴리스틱) | 모든 슬라이드가 DOM 에 있다고 보고 스크롤 | 낮음 |
| marp / slidev | 마커 감지 | **v1 은 generic 으로 처리 + 경고**(구조 확인 전) | 낮음 |

- 슬라이드를 못 찾거나 엉뚱한 요소를 잡으면 사용자와 확인해 `--selector "<CSS>"` 로 지정.
- 비 16:9(예: reveal 기본 960×700)는 경고 후 레터박스로 정규화 측정. 정확도가 떨어질 수 있음을 report 에 적는다.
- 다크/라이트 이중 테마는 기본 light 로 측정, `--dark` 로 다크 버전을 따로 추출(id 에 `-dark` 권장).
- 원격 CDN 에 의존하는 덱은 네트워크가 필요하다. 오프라인이면 폰트·스크립트가 빠진 상태로 측정될 수 있다.
