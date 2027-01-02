# 초록 실행 설명서

내 컴퓨터에서 초록을 켜고 직접 써 보기까지의 순서다. 위에서부터 차례로 따라 하면 된다.

- 처음 한 번은 1~5단계를 모두 한다. 다음부터는 [다시 켤 때](#다시-켤-때)만 보면 된다.
- **키가 하나도 없어도 켜진다.** AI 기능과 카카오, 전화번호 로그인만 나중에 추가하면 된다.
- 기록은 각자의 컴퓨터에 따로 저장된다. 서로의 일기나 친구 코드는 상대 컴퓨터에서 보이지 않는다.

## 1. 프로그램 설치

필요한 것은 Git, Node.js, PostgreSQL이다.

### macOS

[Homebrew](https://brew.sh/ko/)가 없으면 먼저 설치한다. 그다음 터미널에서 한 줄씩 실행한다.

```bash
brew install git node@24 postgresql@18
```

```bash
echo 'export PATH="$(brew --prefix)/opt/node@24/bin:$(brew --prefix)/opt/postgresql@18/bin:$PATH"' >> ~/.zshrc
```

```bash
brew services start postgresql@18
```

**터미널을 닫고 새로 연다.** 그래야 방금 설치한 명령어를 쓸 수 있다.

### Windows

아래 세 가지를 내려받아 설치한다. 설정은 기본값 그대로 둔다.

1. [Git](https://git-scm.com/download/win)
2. [Node.js](https://nodejs.org/ko/download) 24 LTS
3. [PostgreSQL](https://www.postgresql.org/download/windows/) 18. 설치 중에 정하는 **비밀번호를 기억해 둔다.** 마지막에 나오는 Stack Builder는 취소해도 된다.

이후의 명령은 시작 메뉴에서 **Git Bash**를 열어 실행한다. PostgreSQL 명령어를 쓸 수 있게 한 번만 아래를 실행하고, Git Bash를 닫았다가 새로 연다.

```bash
echo 'export PATH="/c/Program Files/PostgreSQL/18/bin:$PATH"' >> ~/.bashrc
```

### 확인

```bash
node -v
```

```bash
psql --version
```

`v22` 이상, `17` 이상의 숫자가 나오면 된다.

## 2. 코드 받기

```bash
git clone https://github.com/madcamp-official/26w-w1-c1-07.git
```

```bash
cd 26w-w1-c1-07
```

```bash
npm install
```

이미 받아 둔 폴더가 있으면 그 폴더에서 `git switch main`, `git pull`, `npm install`을 차례로 실행한다.

`npm warn EBADENGINE`은 Node.js 22를 쓸 때 나오는 안내이며 무시해도 된다.

## 3. 설정 파일 만들기

```bash
cp .env.example .env.local
```

로그인 정보를 보호하는 비밀키를 만들어 넣는다. 아래 한 줄이 `.env.local`에 자동으로 적는다.

```bash
node -e 'const fs=require("fs"),f=".env.local";fs.writeFileSync(f,fs.readFileSync(f,"utf8").replace(/^LOGIN_ID_SECRET=\s*$/m,"LOGIN_ID_SECRET="+require("crypto").randomBytes(32).toString("hex")+"\n"))'
```

**Windows만:** `.env.local`을 메모장이나 VS Code로 열어 `DATABASE_URL` 줄을 아래처럼 바꾼다. `비밀번호`에는 PostgreSQL을 설치할 때 정한 값을 넣는다.

```
DATABASE_URL=postgresql://postgres:비밀번호@localhost:5432/choroc_dev
```

비밀번호에 `@`, `#`, `/`, `:` 같은 기호가 있으면 주소가 깨진다. `@`는 `%40`, `#`은 `%23`, `/`는 `%2F`, `:`은 `%3A`로 바꿔 적는다.

> `.env.local`에는 비밀 값이 들어 있다. GitHub, 단체 채팅방, 화면 캡처에 올리지 않는다.

## 4. 데이터베이스 만들기

**macOS**

```bash
createdb choroc_dev
```

**Windows** (비밀번호를 물으면 설치할 때 정한 값을 입력한다. 입력해도 화면에는 보이지 않는다.)

```bash
createdb -U postgres choroc_dev
```

그다음 둘 다 아래를 실행한다.

```bash
npm run db:setup
```

`17개를 적용했습니다.`와 `시험용 사용자를 준비했습니다.`가 나오면 된다. 숫자는 나중에 늘어날 수 있다.

## 5. 켜기

```bash
npm run dev
```

1. `Ready`가 나오면 브라우저에서 <http://localhost:3000>을 연다.
2. 로그인 화면 아래의 **시험용 사용자로 로그인 (개발용)**을 누른다.
3. 내 방이 나오면 성공이다.

끌 때는 터미널에서 `Ctrl + C`를 누른다. 켜 둔 동안 이 터미널 창은 닫지 않는다.

## 6. AI와 로그인 연결하기 (선택)

유진에게 값을 **1:1로 안전하게** 받아 `.env.local`의 `=` 뒤에 붙여 넣는다. 저장한 뒤 서버를 껐다가 다시 켜야 적용된다.

| 쓰고 싶은 기능 | 채울 칸 | 비어 있으면 |
|---|---|---|
| 일기에서 활동 찾기, 문서 쓰기, 추천 | `OPENAI_API_KEY` | 일기는 저장되고 `활동을 찾지 못했습니다`가 나온다 |
| 카카오 로그인 | `KAKAO_REST_API_KEY`, `KAKAO_CLIENT_SECRET` | `카카오 로그인은 아직 준비 중입니다`가 나온다 |
| 전화번호 로그인 | `NEXT_PUBLIC_FIREBASE_`로 시작하는 3칸 | `전화번호 로그인은 아직 준비 중입니다`가 나온다 |

- OpenAI 키를 쓰면 **키 주인에게 요금이 나온다.** 직접 만든 키를 넣어도 된다.
- 카카오 로그인은 주소가 정확히 `http://localhost:3000`일 때만 된다.
- 전화번호 로그인에서는 실제 번호를 쓸 수 없고 문자도 오지 않는다. Firebase에 등록한 **테스트용 전화번호와 인증번호**를 유진에게 받아 쓴다.
- `LOGIN_ID_SECRET`은 3단계에서 만든 내 값을 그대로 쓴다. 서로 같을 필요가 없다.

## 7. 확인할 것

### 키 없이

- [ ] 내 방에서 일기장을 눌러 일기를 쓰고 저장한다. 책이 책장에 꽂힌다.
- [ ] 새로고침해도 일기가 남아 있다. 수정과 삭제도 된다.
- [ ] 책장에서 연도를 바꾸면 책 12권이 새로 꽂힌다.
- [ ] 나무를 누르면 나무 앞으로 다가가고, `한 걸음 물러서기`를 누르면 방으로 돌아온다.
- [ ] 창문을 누르면 둘러보기로 나간다.

### 친구, 응원, 그룹 (혼자서 두 사람 역할 하기)

1. 지금 창은 시험용 사용자로 로그인한 채 둔다.
2. **시크릿 창**(크롬은 `Ctrl` 또는 `Cmd` + `Shift` + `N`)에서 <http://localhost:3000>을 열고 **게스트로 시작하기**를 누른다. 두 번째 사람이 된다.
3. 시크릿 창에서 둘러보기의 하늘을 눌러 `내 친구 코드`를 복사한다.
4. 처음 창에서 둘러보기의 하늘을 누르고 그 코드를 넣는다.

- [ ] 친구의 나무가 숲에 나타난다.
- [ ] 물뿌리개를 누르고 친구의 나무를 누르면 응원이 간다. 같은 날 한 번 더 하면 막힌다.
- [ ] 시크릿 창의 나무 화면에 받은 응원이 보인다.
- [ ] 한쪽에서 새 그룹을 만들고, 다른 쪽에서 그룹 코드로 들어가면 2명이 된다.

시크릿 창을 모두 닫으면 그 게스트로는 다시 들어갈 수 없다. 게스트는 일기 저장 10번, 문서 만들기 3번까지만 할 수 있다.

### AI 키를 넣은 뒤

- [ ] 활동이 담긴 일기를 저장하면 잠시 뒤 찾은 활동이 메모지로 붙는다. `수집하기`를 누르면 모은 활동에 들어간다.

내 방의 서류첩을 누르면 서가로 간다. 모니터는 활동 지원, 서류꽂이는 내 서류다.

## 다시 켤 때

프로젝트 폴더에서 실행한다.

```bash
npm run dev
```

다른 사람이 바꾼 내용을 받을 때는 먼저 아래를 차례로 실행한다.

```bash
git switch main
```

```bash
git pull
```

```bash
npm install
```

```bash
npm run db:migrate
```

코드를 고칠 때는 `main`에서 바로 고치지 말고 `git switch -c feat/이름`으로 새 브랜치를 만든다.

## 안 될 때

| 보이는 내용 | 해결 |
|---|---|
| `command not found: psql`, `createdb`, `node` | 터미널을 새로 연다. 그래도 같으면 1단계의 `echo` 줄을 다시 실행하고 새로 연다 |
| `ECONNREFUSED` | PostgreSQL이 꺼져 있다. macOS는 `brew services restart postgresql@18`, Windows는 `서비스` 앱에서 `postgresql`로 시작하는 항목을 시작한다 |
| `database "choroc_dev" does not exist` | 4단계의 `createdb`를 실행한다 |
| `database "choroc_dev" already exists` | 이미 만들어져 있다. `npm run db:setup`으로 넘어간다 |
| `password authentication failed` | `.env.local`의 `DATABASE_URL`에 적은 비밀번호를 확인한다 |
| `DATABASE_URL이 없습니다` 또는 `.env.local: not found` | 3단계를 다시 한다. 프로젝트 폴더에서 실행했는지도 확인한다 |
| `npm run db:setup을 먼저 실행해 주세요` | 4단계의 `npm run db:setup`을 실행한다 |
| 주소가 `localhost:3001`로 나온다 | 3000번을 다른 프로그램이 쓰고 있다. 먼저 켜 둔 서버를 끄고 다시 켠다 |
| 카카오에서 `KOE006` 오류 | 접속 주소가 `http://localhost:3000`인지 확인한다 |
| 나무가 입체가 아니라 그림으로 나온다 | 브라우저 설정에서 `하드웨어 가속`(그래픽 가속)을 켠다 |
| `.env.local`을 고쳤는데 그대로다 | `Ctrl + C`로 끄고 `npm run dev`를 다시 실행한다 |

해결되지 않으면 터미널에 나온 오류를 유진에게 보낸다. 보내기 전에 비밀번호나 키가 섞여 있지 않은지 확인한다.

### 기록을 모두 지우고 처음부터

내 컴퓨터의 일기와 계정이 **모두 지워지며 되돌릴 수 없다.** 서버를 끈 뒤 실행한다. Windows는 `dropdb`와 `createdb` 뒤에 `-U postgres`를 붙인다.

```bash
dropdb choroc_dev
```

```bash
createdb choroc_dev
```

```bash
npm run db:setup
```

---

더 자세한 명령어와 폴더 설명은 [개발 안내](development.md)에 있다.
