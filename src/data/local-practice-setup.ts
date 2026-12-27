/**
 * 모든 스텝의 "로컬 MySQL로 직접 해보기" 섹션 위에 공통으로 붙는 준비 안내.
 * 터미널 없이 MySQL 공식 설치 프로그램 + MySQL Workbench 로 실습하는 방법이다.
 */
export const LOCAL_PRACTICE_SETUP = `
### 1. MySQL 서버 설치 (처음 한 번만)

1. 브라우저에서 **dev.mysql.com/downloads** → **MySQL Community Server** 로 들어갑니다.
2. 운영체제를 고르고 설치 파일을 받습니다. 맥은 **DMG Archive** 중 내 칩에 맞는 것(Apple 칩이면 ARM, 인텔이면 x86)을 고릅니다. 로그인 화면이 나오면 아래쪽 **No thanks, just start my download** 를 누르면 됩니다.
3. 설치 중 **root 비밀번호**를 정하는 화면이 나옵니다. 실습용이니 기억하기 쉬운 값으로 정하고 꼭 적어 두세요.
4. 설치가 끝나면 서버는 컴퓨터를 켤 때마다 **자동으로 켜지도록** 등록됩니다. 설치 직후 접속이 안 되면 **컴퓨터를 한 번 재시동**하세요.
5. 예전 버전은 맥 **시스템 설정** 에 MySQL 항목이 생겨 거기서 켜고 껐지만, 최신 버전에는 이 항목이 없을 수 있습니다. 없어도 정상입니다.

> **이미 MySQL 이 깔려 있다면 주의하세요.** Homebrew · Docker 등으로 예전에 설치한 MySQL 이 있으면 두 서버가 같은 3306 포트를 두고 부딪혀 둘 다 켜지지 않을 수 있습니다. 하나만 켜 두세요. (예: Homebrew 로 깐 MySQL 은 \`brew services stop mysql\` 로 끕니다. 데이터는 지워지지 않습니다)

### 2. MySQL Workbench 설치와 접속

1. 같은 다운로드 페이지에서 **MySQL Workbench** 를 받아 설치합니다.
2. Workbench 를 열면 홈 화면에 **Local instance 3306** 상자가 보입니다. 클릭해서 접속합니다.
3. 상자가 없으면 **MySQL Connections** 옆 **+** 를 눌러 직접 만듭니다: Hostname \`127.0.0.1\`, Port \`3306\`, Username \`root\`.

**비밀번호는 상황에 따라 다르게 나옵니다**

| 상자를 클릭했을 때 | 뜻 | 할 일 |
|---|---|---|
| 비밀번호를 묻는 창이 뜸 | 정상 | 1단계 설치 때 정한 root 비밀번호를 넣습니다. **Save password in keychain** 을 체크하면 다음부터 묻지 않습니다 |
| 아무것도 묻지 않고 바로 열림 | 비밀번호가 이미 저장되어 있거나, root 비밀번호가 비어 있음 (예: Homebrew 로 설치한 경우) | 그대로 쓰면 됩니다 |
| \`Access denied for user 'root'@'localhost'\` | 비밀번호가 틀림 | 상자를 **오른쪽 클릭 → Edit Connection** → Password 의 **Clear** 를 누른 뒤 다시 접속해 올바른 비밀번호를 넣습니다 |
| \`Could not connect, server may not be running\` · \`Can't connect to MySQL server\` | 서버가 꺼져 있음 | 컴퓨터를 재시동합니다. 그래도 안 되면 다른 방법으로 깐 MySQL 이 함께 있는지 확인하고 하나만 켜 둡니다 (1단계 주의 참고) |

**실습용 데이터베이스 만들기 (처음 한 번만)**

접속하면 화면이 이렇게 나뉩니다.

| 위치 | 이름 | 하는 일 |
|---|---|---|
| 왼쪽 | **Navigator** (SCHEMAS 목록) | 데이터베이스 · 테이블 목록 |
| 가운데 큰 빈칸 | **Query 1** 탭 (SQL 편집기) | **SQL 을 입력하는 곳** |
| 아래 | **Output** · Result Grid | 실행 결과 · 에러 |

1. 가운데 **Query 1** 빈칸을 클릭하고 아래 두 줄을 붙여 넣습니다. Query 1 탭이 없으면 메뉴 **File → New Query Tab** (맥 Cmd + T, 윈도우 Ctrl + T) 으로 엽니다.

\`\`\`sql
CREATE DATABASE IF NOT EXISTS study;
USE study;
\`\`\`

2. 편집기 바로 위 도구 막대의 **번개 모양(⚡) 아이콘**을 누르거나 Cmd + Shift + Enter (윈도우 Ctrl + Shift + Enter) 로 실행합니다.
3. 아래 **Output** 창에 초록색 체크 두 줄이 나오면 성공입니다.
4. 왼쪽 **SCHEMAS** 글자 옆 **새로고침(↻) 아이콘**을 누르면 목록에 \`study\` 가 나타납니다.

> 이후 모든 실습은 이 \`study\` 데이터베이스에서 합니다. Workbench 를 새로 열 때마다 \`USE study;\` 를 먼저 실행하거나, 왼쪽 SCHEMAS 에서 \`study\` 를 더블클릭해 굵게 표시되게 하세요.

### 3. 실행하는 법

SQL 은 모두 가운데 **Query 탭 (SQL 편집기)** 에 입력합니다.

| 하고 싶은 일 | 도구 막대 아이콘 | 맥 | 윈도우 |
|---|---|---|---|
| 커서가 있는 문장 하나만 실행 | 번개 + 커서 모양 | Cmd + Enter | Ctrl + Enter |
| 편집기 안의 전체 실행 (드래그로 선택했으면 선택한 부분만) | 번개 모양 ⚡ | Cmd + Shift + Enter | Ctrl + Shift + Enter |

- SELECT 결과는 아래 **Result Grid** 에 표로 나옵니다.
- 에러와 "몇 행이 바뀌었는지"(예: \`1 row(s) affected\`, \`0 row(s) affected\`)는 맨 아래 **Output** 창에 나옵니다.
- 실습 예제에 "세션 A → 세션 B → 세션 A" 처럼 순서가 있으면 **한 문장씩** 실행하세요. 전체 실행을 하면 순서가 섞입니다.

### 4. 세션 두 개 만들기 (트랜잭션 · 잠금 실습용)

실습 예제의 "세션 A", "세션 B" 는 MySQL 에 **따로 접속한 두 사람**이라는 뜻입니다.

1. 지금 열린 접속 탭을 **세션 A** 로 씁니다.
2. 왼쪽 위 **집 모양(홈) 아이콘**을 눌러 홈 화면으로 돌아간 뒤, **같은 Local instance 3306 상자를 한 번 더** 클릭합니다.
3. 화면 위쪽에 접속 탭이 두 개 생깁니다. 새로 생긴 탭이 **세션 B** 입니다. 여기서도 \`USE study;\` 를 먼저 실행하세요.
4. 정말 두 세션인지 확인하려면 두 탭에서 각각 \`SELECT CONNECTION_ID();\` 를 실행해 보세요. **숫자가 다르면** 세션이 두 개입니다.

> 한 접속 탭 안에서 **+** 로 여는 쿼리 탭은 세션이 하나로 공유될 수 있습니다. 세션 A/B 실습에는 꼭 위 방법(접속을 두 번 열기)을 쓰세요.

### 5. 자주 만나는 상황

| 상황 | 뜻 | 할 일 |
|---|---|---|
| SQL 을 입력했는데 아무 반응이 없음 | 아직 실행하지 않았거나, 결과가 나오는 **Output** 창이 닫혀 있음 | 번개(⚡) 아이콘 또는 Cmd + Shift + Enter 로 실행합니다. 그래도 안 보이면 메뉴 **View → Panels → Show Output Area** 로 Output 창을 엽니다 |
| 실행 표시가 멈추지 않고 계속 돌아감 | 다른 세션이 잡은 **잠금을 기다리는 중** | 다른 세션 탭에서 \`COMMIT;\` 또는 \`ROLLBACK;\` 을 실행하면 풀립니다 |
| \`Error Code: 1205. Lock wait timeout exceeded\` | 50초 동안 기다리다 포기함 | 다른 세션을 먼저 끝내고 다시 실행 |
| \`Error Code: 1175\` (safe update mode) | 기본키 조건 없는 UPDATE · DELETE 를 Workbench 가 막음 | Settings(Preferences) → **SQL Editor** → **Safe Updates** 체크 해제 후 다시 접속 |
| \`Error Code: 1046. No database selected\` | 사용할 데이터베이스를 고르지 않음 | \`USE study;\` 실행 |

- Workbench 는 기본으로 **자동 커밋**이 켜져 있습니다. 실습처럼 \`START TRANSACTION;\` 으로 시작하면 \`COMMIT;\` / \`ROLLBACK;\` 할 때까지 하나로 묶이므로 따로 설정을 바꿀 필요는 없습니다.
- Node · Prisma 로 실행하는 실습은 프로젝트의 \`.env\` 파일에 연결 주소를 적어 둡니다: \`DATABASE_URL="mysql://root:내비밀번호@127.0.0.1:3306/study"\`. \`npx prisma db push\` 같은 명령은 Cursor · VS Code 의 내장 터미널에서 실행하고, 결과로 생긴 데이터는 Workbench 에서 확인하면 편합니다.
`.trim()
