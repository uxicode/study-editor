import type { CurriculumStep } from '@/types/curriculum'

const WORKFLOW_ANSWER = `name: test

on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      mysql:
        image: mysql:8.4
        env:
          MYSQL_ROOT_PASSWORD: test
          MYSQL_DATABASE: study_test
        ports:
          - 3306:3306
        options: >-
          --health-cmd="mysqladmin ping -h 127.0.0.1 -ptest"
          --health-interval=5s
          --health-timeout=5s
          --health-retries=20

    env:
      DATABASE_URL: mysql://root:test@127.0.0.1:3306/study_test

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npx prisma db push
      - run: npx vitest run
`

export const test_5_final: CurriculumStep = {
  id: 'test-5-final',
  title: '고급 · 종합: CI 에서 테스트 돌리기 (GitHub Actions + MySQL)',
  order: 1045,
  category: 'advanced',
  content: {
    mission:
      '`.github/workflows/test.yml` 을 완성하세요. push · PR 마다 MySQL 컨테이너를 띄우고, 테스트 DB(`study_test`)에 테이블을 만든 뒤 `npx vitest run` 을 실행합니다.',
    theory: `
      ## CI

      **CI(지속적 통합)는 코드를 올릴 때마다 정해진 검사(테스트 등)를 자동으로 실행하는 것입니다.**
      내 컴퓨터에서만 돌리는 테스트는 잊고 안 돌리면 그만이지만, CI 는 모든 push · PR 에서 빠짐없이 돌립니다.

      **GitHub Actions** 는 GitHub 저장소의 \`.github/workflows/*.yml\` 파일을 읽어 그 내용대로 실행합니다. 공개 저장소는 무료입니다.

      ## 워크플로 구조

      | 키 | 뜻 |
      |---|---|
      | \`on\` | 언제 실행할지 (\`push\`, \`pull_request\`) |
      | \`jobs.<이름>.runs-on\` | 실행할 가상 머신 (\`ubuntu-latest\`) |
      | \`services\` | 작업 동안 같이 띄울 컨테이너 (DB 등) |
      | \`env\` | 모든 단계에 들어갈 환경 변수 |
      | \`steps\` | 차례로 실행할 명령 |

      ## MySQL 서비스 컨테이너

      \`\`\`yaml
      services:
        mysql:
          image: mysql:8.4
          env:
            MYSQL_ROOT_PASSWORD: test
            MYSQL_DATABASE: study_test
          ports:
            - 3306:3306
          options: >-
            --health-cmd="mysqladmin ping -h 127.0.0.1 -ptest"
            --health-interval=5s
            --health-timeout=5s
            --health-retries=20
      \`\`\`

      - \`MYSQL_DATABASE\`: 컨테이너가 켜질 때 이 이름의 DB 를 만들어 둡니다. 로컬에서 Workbench 로 \`CREATE DATABASE\` 하던 일입니다.
      - **\`--health-cmd\`**: MySQL 이 접속을 받을 준비가 될 때까지 다음 단계를 기다리게 합니다. 없으면 MySQL 이 켜지는 중에 테스트가 시작돼 연결 오류로 실패합니다.
      - CI 의 비밀번호 \`test\` 는 작업이 끝나면 사라지는 컨테이너의 것이라 파일에 적어도 됩니다. **실제 서버의 비밀번호는 절대 적지 않습니다.**

      ## DATABASE_URL 과 .env.test

      \`.env.test\` 에는 내 비밀번호가 들어 있어서 저장소에 올리지 않습니다(\`.gitignore\`).
      CI 에서는 워크플로의 \`env\` 로 \`DATABASE_URL\` 을 넣습니다.

      묶음 4 의 \`vitest.config.ts\` 는 \`config({ path: '.env.test' }).parsed\` 를 씁니다. 파일이 없으면 \`undefined\` 가 되므로, CI 에서는 워크플로의 \`DATABASE_URL\` 이 그대로 쓰입니다.

      ## 단계 순서

      1. \`actions/checkout\`: 저장소 코드 받기
      2. \`actions/setup-node\`: Node 설치 (\`cache: npm\` 으로 설치 속도 향상)
      3. \`npm ci\`: \`package-lock.json\` 그대로 설치
      4. **\`npx prisma db push\`**: 빈 \`study_test\` 에 스키마대로 테이블 만들기
      5. **\`npx vitest run\`**: 테스트 실행. 하나라도 실패하면 이 작업이 ❌ 가 되고, PR 화면에 표시됩니다.

      ## 채점 방식

      GitHub Actions 는 이 앱에서 실행할 수 없어서 **파일 모양을 검사**합니다. 아래 실습으로 실제 저장소에서 돌려 보세요.
    `,
    objectives: [
      'CI 가 무엇이고 왜 쓰는지 설명하기',
      'GitHub Actions 워크플로의 on · jobs · services · steps 구조 이해하기',
      'MySQL 서비스 컨테이너와 health check 설정하기',
      'CI 에서 DATABASE_URL 을 넣고 prisma db push → vitest run 순서로 실행하기'
    ],
    exercise: `
1. \`services\` 에 \`mysql:8.4\` 컨테이너를 추가하세요. \`MYSQL_DATABASE: study_test\`, 포트 \`3306:3306\`, \`--health-cmd\` 를 넣습니다.
2. 작업 \`env\` 에 \`DATABASE_URL: mysql://root:<비밀번호>@127.0.0.1:3306/study_test\` 를 넣으세요.
3. \`steps\` 의 끝에 \`npx prisma db push\` 와 \`npx vitest run\` 을 차례로 추가하세요.
    `.trim(),
    expectedOutput: 'services.mysql + health check + DATABASE_URL + prisma db push → vitest run',
    localPractice: `묶음 4 실습 폴더(\`db-test-practice\`)를 GitHub 저장소로 올려서 실제로 돌려 봅니다.

### 1. .gitignore 확인

\`\`\`
node_modules
.env
.env.test
coverage
\`\`\`

\`.env.test\` 에는 내 비밀번호가 있으므로 반드시 넣습니다.

### 2. 워크플로 파일 만들기

에디터의 내용을 \`.github/workflows/test.yml\` 로 저장합니다. 폴더 이름의 \`.\` 을 빠뜨리지 마세요.

### 3. 저장소에 올리기

GitHub 에서 새 저장소를 만든 뒤, 화면에 나오는 \`git remote add origin ...\` 명령을 따라 push 합니다.

\`\`\`bash
git init
git add .
git commit -m "테스트와 CI 추가"
git branch -M main
git remote add origin <내 저장소 주소>
git push -u origin main
\`\`\`

### 4. 결과 보기

저장소의 **Actions** 탭에서 \`test\` 작업을 누르면 단계별 로그가 보입니다. \`npx vitest run\` 단계에 로컬과 같은 결과가 나옵니다.

### 5. 일부러 실패시켜 보기

구현 파일에 버그를 넣고 PR 을 만들어 보세요. PR 화면에 ❌ 표시와 함께 어떤 테스트가 실패했는지 나옵니다.`,
    localPracticeKind: 'node'
  },
  initialFiles: [
    {
      name: 'test.yml',
      path: '.github/workflows/test.yml',
      language: 'markdown',
      content: `name: test

on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest

    # TODO: MySQL 서비스 컨테이너 (테스트 DB 이름, 포트, 준비될 때까지 기다리는 health check)

    # TODO: 테스트가 연결할 DB 주소 환경 변수

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      # TODO: 테스트 DB 에 테이블 만들기
      # TODO: 테스트 실행
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      { type: 'regex', target: '.github/workflows/test.yml', pattern: /^\s*services\s*:\s*\n\s+mysql\s*:/m, message: 'services 아래에 mysql 컨테이너를 추가하세요.' },
      { type: 'regex', target: '.github/workflows/test.yml', pattern: /image\s*:\s*["']?mysql:8/, message: 'mysql 컨테이너의 image 는 mysql:8.x 로 정하세요.' },
      { type: 'regex', target: '.github/workflows/test.yml', pattern: /MYSQL_DATABASE\s*:\s*["']?study_test\b/, message: 'MYSQL_DATABASE: study_test 로 테스트 DB 를 만들어 두세요.' },
      { type: 'regex', target: '.github/workflows/test.yml', pattern: /--health-cmd/, message: 'MySQL 이 준비될 때까지 기다리도록 --health-cmd 를 넣으세요.' },
      {
        type: 'regex',
        target: '.github/workflows/test.yml',
        pattern: /DATABASE_URL\s*:\s*["']?mysql:\/\/root:[^@\s]+@(127\.0\.0\.1|localhost):3306\/study_test/,
        message: 'env 에 DATABASE_URL: mysql://root:<비밀번호>@127.0.0.1:3306/study_test 를 넣으세요.'
      },
      {
        type: 'regex',
        target: '.github/workflows/test.yml',
        pattern: /run\s*:[\s\S]*npx prisma db push[\s\S]*npx vitest run/,
        message: 'npx prisma db push 로 테이블을 만든 뒤 npx vitest run 을 실행하세요.'
      }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: '이론의 `services` 예시를 `runs-on` 아래에 그대로 넣고, 그 아래에 `env: DATABASE_URL: ...` 를 두세요. 비밀번호는 `MYSQL_ROOT_PASSWORD` 와 같아야 합니다.'
    },
    {
      level: 2,
      content: 'YAML 은 들여쓰기로 구조를 나눕니다. `services` · `env` · `steps` 는 모두 `runs-on` 과 같은 깊이(공백 4칸)입니다. 탭 문자는 쓰면 안 됩니다.'
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# .github/workflows/test.yml
${WORKFLOW_ANSWER}`
    }
  ]
}
