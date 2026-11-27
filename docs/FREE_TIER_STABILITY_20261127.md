# 무료 한도 안정화 점검 — 2026-11-27 KST

## 확인된 근거

- Gmail의 Render 2026-11-01 메일: swimtech-api가 속한 workspace의 무료 실행시간
  750시간 중 720시간 사용 경고. **현재 월 사용량을 의미하지 않는다.**
- Cloudflare 2026-11-20 메일: 계정의 D1 일일 읽기 5,000,000행 초과.
  메일상 재개 시점은 11-21 00:00 UTC. 데이터 삭제 경고가 아닌 일시적 연산 차단이다.
- Cloudflare 2026-11-21 메일: 최근 24시간 Worker CPU 초과 100회 이상.
  계정 알림에는 개별 Worker 이름이 없다.
- 제한 관련 메일 검색에서 Vercel/Neon/Supabase/Upstash의 해당 기간 경고는 발견하지
  못했다. 메일 미발견을 실제 사용량 여유나 무장애의 증명으로 보지 않는다.
- 이번 단발 점검에서 SwimMate /landing, backend /api/ping, /api/ready 모두 200.
  readiness schema revision: 20260909_11. 전체 사용자 흐름 정상의 증명은 아니다.

## 이번 변경

1. GitHub keep-warm workflow의 실행 중단을 확인했다. 소스에서도 14분 예약을 제거하고
   수동 점검만 남겼다. Render 유휴 절전을 허용하며 콜드스타트 지연을 감수한다.
2. 공통 apiFetch는 429/502/503/504를 임시 한도·서버 문제로 안내한다.
   인증 401 처리와 구분하며 저장 요청을 자동 재시도하지 않는다.
3. HTTP 200이어도 JSON 대신 HTML 시작 화면이 왔다면 성공으로 간주하지 않는다.
   실제 저장 여부가 불명확하므로 재저장 전 확인을 안내한다.
4. 유료 전환·데이터 삭제·DB 정리 실행·외부 서비스 이전은 하지 않았다.

주의: 직접 fetch를 호출하는 페이지에는 공통 apiFetch 개선이 자동 적용되지 않는다.
전역 fetch를 가로채지 않으며 입력 보존을 새로 구현했다는 뜻도 아니다.

## 남은 확인

- Render dashboard에서 이번 월 실행시간, workspace 내 다른 무료 인스턴스, bandwidth와
  build 사용량을 확인해야 한다. 월 한도 소진으로 이미 중단됐다면 코드 수정만으로
  즉시 복구되지는 않는다.
- 외부 Uptime 모니터 등 다른 keep-alive가 있는지 계정 차원의 확인이 필요하다.
- life-quiz는 별도 Git 저장소이며 Cloudflare의 life-quiz / life-quiz-ingest Worker와
  life-quiz-db를 사용한다. 로컬 코드의 페이지별 집계 COUNT/GROUP BY와 공개 콘텐츠
  조회는 점검 후보일 뿐, 실제 초과 원인으로 확정하지 않는다.
- Wrangler 4.105.0 인증 만료를 확인했다. 사용자 재로그인 후 읽기 전용 insights로
  Worker별 CPU와 D1 rows-read 상위 쿼리를 확인하고 수정 범위를 정해야 한다.
- 현재 운영 대시보드 사용량, Cloudflare 실시간 복구, 전체 서비스 무중단은 미검증이다.

참고: https://render.com/docs/free
참고: https://developers.cloudflare.com/d1/observability/find-expensive-queries/
