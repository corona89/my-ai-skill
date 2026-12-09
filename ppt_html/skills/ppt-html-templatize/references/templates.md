# 템플릿 카탈로그 (생성물 — tools/bundle.mjs)

템플릿 20종. **템플릿 id 는 이 표의 값만 유효**하다(다른 이름은 build 가 실패). 최신 목록은 `node scripts/ppt-html.mjs templates --list` 가 정본이다(사용자/프로젝트 템플릿 포함).

- PPTX 위험: 정적 분석 기준 low/mid/high. `pptx: true` 덱에서 high 템플릿을 고르면 경고하고 대안을 제시한다.
- 구분: 자체(직접 제작) · 차용(MIT 출처의 값/코드 일부 사용, NOTICE 필수) · 참고(아이디어만 참고).

| id | 이름 | 용도 | 분위기 | 구분 | 기본 전환 | PPTX 위험 | 폰트 |
|---|---|---|---|---|---|---|---|
| `corporate-navy` | 코퍼레이트 네이비 | 기업 보고 · 경영 실적 · 이사회 보고 | 신뢰 · 단정 · 절제 | 참고 | fade | low | Pretendard Variable |
| `pitch-sunrise` | 피치 선라이즈 | 스타트업 피치덱 · 투자 제안 · 데모데이 | 에너지 · 낙관 · 대담 | 참고 | rise | high | SUIT Variable |
| `dev-terminal` | 데브 터미널 | 테크 발표 · 개발자 컨퍼런스 · 기술 공유회 | 개발자 · 정밀 · 다크 | 차용 | wipe | high | JetBrains Mono, Nanum Gothic Coding |
| `minimal-mono` | 미니멀 모노 | 디자인 리뷰 · 철학/원칙 발표 · 미니멀 키노트 | 여백 · 정적 · 모노톤 | 자체 | fade | low | Pretendard Variable |
| `neon-cyber` | 네온 사이버 | 게임·e스포츠 · 야간 행사 · 해커톤 오프닝 | 미래적 · 강렬 · 다크 네온 | 차용 | zoom | high | Orbitron, Do Hyeon, Noto Sans KR |
| `edu-pastel` | 에듀 파스텔 | 초중등 수업 · 교육 콘텐츠 · 키즈 프로그램 | 친근 · 밝음 · 놀이 | 참고 | slide | high | Jua, Gowun Dodum |
| `editorial-magazine` | 에디토리얼 매거진 | 브랜드 스토리 · 매거진형 리포트 · 문화 기획 | 문학적 · 고급 · 지면 | 차용 | fade | low | Noto Serif KR, Playfair Display, Pretendard Variable |
| `retro-pixel` | 레트로 픽셀 | 게임 커뮤니티 · 레트로 테마 행사 · 동아리 발표 | 8비트 · 장난스러움 · 향수 | 참고 | wipe | high | Galmuri11, Press Start 2P |
| `glass-aurora` | 글래스 오로라 | 제품 런칭 · 앱 소개 · 디자인 쇼케이스 | 몽환 · 세련 · 반투명 | 차용 | rise | high | Pretendard Variable, Syne |
| `brutal-block` | 브루탈 블록 | 크리에이티브 에이전시 · 해커톤 피치 · 캠페인 기획 | 거침 · 직설 · 고대비 | 차용 | slide | low | Black Han Sans, Noto Sans KR, Space Grotesk |
| `nordic-frost` | 노르딕 프로스트 | 컨설팅 · 전략 보고 · 기획안 리뷰 | 차분 · 북유럽 · 냉정 | 차용 | slide | low | IBM Plex Sans KR |
| `solar-paper` | 솔라 페이퍼 | 학술 발표 · 연구 세미나 · 논문 디펜스 | 학구적 · 따뜻한 종이 · 가독성 | 차용 | fade | high | Noto Serif KR, Noto Sans KR |
| `data-slate` | 데이터 슬레이트 | 데이터 리포트 · KPI 대시보드 · 월간 지표 리뷰 | 분석적 · 다크 · 수치 중심 | 자체 | fade | high | Gothic A1, JetBrains Mono |
| `stage-black` | 스테이지 블랙 | 컨퍼런스 강연 · 대형 무대 키노트 · 오프닝 연설 | 대형 타이포 · 무대 · 집중 | 차용 | zoom | low | Pretendard Variable |
| `warm-seminar` | 웜 세미나 | 사내 워크숍 · 교육 세미나 · 온보딩 | 따뜻 · 차분 · 친절 | 차용 | slide | low | Sunflower, Noto Sans KR |
| `pastel-mocha` | 파스텔 모카 | 크리에이티브 포트폴리오 · 디자인 리뷰 · 스튜디오 소개 | 부드러운 다크 · 파스텔 · 감성 | 차용 | rise | mid | Hahmlet, Pretendard Variable |
| `hanji-heritage` | 한지 헤리티지 | 문화·공공 행사 · 전통 예술 · 지역 축제 | 전통 · 단아 · 오방색 | 자체 | fade | mid | Song Myung, Gowun Batang |
| `eco-green` | 에코 그린 | ESG · 지속가능경영 보고 · 환경 캠페인 | 자연 · 건강 · 희망 | 자체 | rise | mid | Noto Sans KR |
| `care-teal` | 케어 틸 (고대비) | 헬스케어 · 공공기관 · 접근성 우선 발표 | 명료 · 신뢰 · 고대비(AA 이상) | 자체 | fade | mid | Pretendard Variable |
| `luxury-noir` | 럭셔리 누아르 | 프리미엄 브랜드 런칭 · VIP 초청 행사 · 갤러리 | 고급 · 고요 · 골드 | 차용 | fade | low | Cormorant Garamond, Nanum Myeongjo |

미리보기: `assets/templates/<id>/preview.html` (브라우저로 열기, `?export` 로 정지 나열).
