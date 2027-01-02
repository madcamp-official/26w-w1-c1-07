# 개발 환경

## 준비물

- Node.js 22 이상
- PostgreSQL 17 이상 (실행 중이어야 함)

## 처음 한 번

```bash
npm install
cp .env.example .env.local
createdb choroc_dev
npm run db:setup
```

로그인 정보를 되돌릴 수 없는 값으로 바꾸는 비밀키도 필요하다. `openssl rand -hex 32`로 만든 값을 `.env.local`의 `LOGIN_ID_SECRET=` 뒤에 넣는다. 나중에 바꾸면 전에 가입한 계정으로 로그인할 수 없다.

로그인하지 않아도 게스트로 쓸 수 있다. 로그인 화면의 `예시 계정으로 둘러보기`를 누르면 2026년의 기록과 완성된 서류가 채워진 게스트가 생긴다. 내용은 `lib/demo/data.json`에 있고, 누를 때마다 사본을 따로 만든다. 친구 24명과 그룹 3개도 들어 있으며, 가상 친구는 `lib/demo/neighbors.ts`에 적힌 한 벌을 모든 예시 계정이 함께 쓴다. 무엇을 저장하고 언제 지우는지는 [privacy.md](privacy.md)에 있다.

일기 분석에는 OpenAI 키가 필요하다. `.env.local`의 `OPENAI_API_KEY=` 뒤에 넣는다. `.env.local`은 GitHub에 올리지 않는다.

PostgreSQL에 사용자 이름과 비밀번호가 필요하면 `.env.local`의 주소를 `postgresql://이름:비밀번호@localhost:5432/choroc_dev` 형식으로 바꾼다.

## 로그인 준비

아이디와 비밀번호로 가입하기와 게스트 체험은 키 없이 쓸 수 있다. 키가 없어도 개발 서버의 로그인 화면에서 `시험용 사용자로 로그인`을 누르면 쓸 수 있다. 이 버튼과 API는 `npm run dev`에서만 작동한다.

**카카오**

1. [카카오 개발자 사이트](https://developers.kakao.com)에서 앱을 만들고 `카카오 로그인`을 켠다.
2. `앱 > 플랫폼 키 > REST API 키`에서 Redirect URI에 `http://localhost:3000/api/auth/kakao/callback`을 등록한다.
3. 같은 화면의 REST API 키와 클라이언트 시크릿을 `.env.local`의 `KAKAO_REST_API_KEY`, `KAKAO_CLIENT_SECRET`에 넣는다.

동의항목은 설정하지 않아도 된다. 초록은 카카오 회원번호만 받는다.

**전화번호(Firebase)**

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트와 웹 앱을 만든다.
2. `Authentication > Sign-in method`에서 `전화`를 켠다.
3. 같은 화면의 `테스트용 전화번호`에 가상의 번호(예: `+82 10-0000-0000`)와 6자리 번호를 등록한다. 개발 서버에서는 이 번호만 쓸 수 있고 문자는 오지 않는다. `이 번호로 문자를 보낼 수 없습니다`가 나오면 이 번호의 등록과 `설정 > SMS 지역 정책`의 대한민국 허용을 확인한다.
4. 웹 앱의 설정값 `apiKey`, `authDomain`, `projectId`를 `.env.local`의 `NEXT_PUBLIC_FIREBASE_`로 시작하는 칸에 넣고 개발 서버를 다시 켠다.

**배포할 때**

- `APP_URL`을 실제 주소로 바꾸고, 그 주소의 Redirect URI를 카카오에 추가한다.
- 실제 문자를 보내려면 Firebase를 Blaze 요금제로 바꾸고, `Authentication > 설정 > SMS 지역 정책`에서 대한민국만 허용하고(새 프로젝트는 모든 지역이 막혀 있다), 실제 도메인을 승인된 도메인에 추가한다.
- `NEXT_PUBLIC_`으로 시작하는 값은 빌드할 때 코드에 들어간다. 배포 서버에 먼저 넣고 빌드한다.
- 문자를 대량으로 요청하는 공격에 대비해 예산 알림을 켠다.
- 약관과 처리방침의 문구는 `lib/terms.ts`에 있다. 배포하기 전에 `docs/privacy.md` 끝의 빈칸을 채운다.

## 서버 배포

https://choroc.madcamp-kaist.org 는 KAIST 서버(Ubuntu 24.04)에서 실행한다. 방문자의 요청은 Cloudflare 터널을 거쳐 서버로 들어온다. 서버에 접속하려면 KAIST VPN을 켜야 한다.

| 파일 | 하는 일 |
|---|---|
| `deploy/setup.sh` | 새 서버에서 DB, 계정, 서비스, 백업을 한 번 준비한다 |
| `deploy/connect.sh` | `.env.local`의 키를 서버로 옮기고 도메인을 연결한 뒤 배포한다. 키를 바꿨을 때도 쓴다 |
| `deploy/deploy.sh` | 서버의 `choroc-deploy` 명령. GitHub의 main을 받아 빌드하고, 열리지 않으면 이전 버전으로 되돌린다 |
| `deploy/backup.sh` | 매일 새벽 4시에 DB를 백업하고 7일 동안 보관한다 |

- main에 병합해도 저절로 배포되지 않는다. 서버에서 `choroc-deploy`를 실행한다.
- 서버의 설정은 `/etc/choroc/env`에 있다. 새 환경 변수를 추가하면 여기에도 넣는다.
- 공개 서버는 `AI_*_MODEL`을 모두 `gpt-6.2-sol`로 둔다. 모델은 이 파일을 고친 뒤 `sudo systemctl restart choroc`으로 바꾸며, `connect.sh`는 모델을 바꾸지 않는다.

## 명령어

| 명령어 | 하는 일 |
|---|---|
| `npm run dev` | 개발 서버 실행 (http://localhost:3000) |
| `npm run db:migrate` | 새로 추가한 SQL 파일을 DB에 적용 |
| `npm run db:setup` | 위와 같고, 시험용 사용자도 추가 |
| `psql choroc_dev` | DB에 직접 접속해 SQL 실행 |
| `npm run lint` | 코드 규칙 검사 |
| `npm run typecheck` | 타입 오류 검사 |
| `npm run build` | 배포용으로 만들어지는지 확인 |

## 폴더

| 위치 | 내용 |
|---|---|
| `app/` | 화면과 API. 폴더 이름이 주소가 된다 |
| `app/components/` | 화면 부품 |
| `app/paper/` | 디자인. 방과 나무, 둘러보기는 `scenes.css`, 일기장과 책장은 `book.css`, 서가와 내 서류는 `archive.css`에 있고 그림도 여기에 둔다 |
| `lib/three/` | 3D 나무와 숲. 나무 모델은 `tree.ts`, 화면별 장면은 `scenes.ts`에 있다 |
| `app/api/` | 브라우저의 요청을 받는 API |
| `lib/` | 여러 곳에서 함께 쓰는 코드. 첫 줄이 `import "server-only"`인 파일은 서버에서만 쓴다 |
| `lib/api-client.ts` | 화면에서 API를 부르는 함수. 화면 코드는 `fetch`를 직접 쓰지 않고 이 함수를 쓴다 |
| `lib/export/` | 문서와 기록을 워드, 한글(HWPX), PDF로 만드는 코드. 내용은 `blocks.ts`의 한 가지 형태로 만들고 형식만 나눈다 |
| `lib/files/` | 올린 파일의 형식을 검사하고 글을 꺼내는 코드 |
| `lib/forms/` | 사용자가 올린 지원서 양식의 빈칸을 찾고 채우는 코드 |
| `lib/*-rules.ts` | 화면과 서버가 함께 쓰는 규칙. 성장 단계, 날짜, 친구 수 제한 등 |
| `proxy.ts` | 모든 요청이 먼저 지나는 곳. 로그인하지 않은 접근을 막는다 |
| `lib/menu.ts` | 메뉴에 보일 화면의 목록 |
| `lib/ai/` | AI에게 보내는 지시문과 답을 검사하는 코드 |
| `db/migrations/` | 표를 만들고 바꾸는 SQL 파일. 이름순으로 한 번씩만 실행 |
| `scripts/` | 개발용 명령 |

## DB를 바꿀 때

1. `db/migrations/`에 `002_create_diaries.sql`처럼 번호를 이어 새 파일을 만든다.
2. `npm run db:migrate`로 적용한다.
3. 이미 GitHub에 올린 파일은 고치지 않고, 새 파일을 추가해 바꾼다. 한 번 적용한 파일은 다시 실행하지 않으므로 팀원의 DB와 달라지기 때문이다.

## 디자인 인계

1차와 2차 디자인은 모두 적용했다. 2차 요청은 [수정 지시서](design-request-2.md)에 있다.

[인계 문서](design-handoff.md)에 맡길 범위와 고치면 안 되는 파일을 적었다. 전달할 묶음은 아래 명령으로 다시 만들며, `handoff/` 폴더는 GitHub에 올리지 않는다.

```bash
bash scripts/pack-design.sh
```
