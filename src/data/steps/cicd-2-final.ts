import type { CurriculumStep } from '@/types/curriculum'
import { jobOf } from '@/lib/workflow-sim'
import { CI_FILE, RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice, needsList, nodeSetupRules, runs, stepOf } from './cicd-shared'

const HEADER = `name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
    paths-ignore:
      - 'docs/**'
      - '**.md'

permissions:
  contents: read`

const BUILD_JOB = `  build:
    needs: test
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build`

export const cicd_2_final: CurriculumStep = {
  id: 'cicd-2-final',
  title: 'CI 심화 · 종합: PR 검사 파이프라인 (matrix + MySQL)',
  order: 2024,
  category: 'advanced',
  content: {
    mission:
      'Fastify + Prisma + MySQL 백엔드의 PR 검사를 완성하세요. `test` job 은 Node 20 · 22 matrix 로 돌고, MySQL 8 서비스 컨테이너(`study_test` DB)에 연결해 테스트합니다. 같은 PR 의 이전 실행은 취소하고, `build` 는 테스트가 모두 성공한 뒤에 실행합니다.',
    theory: `
      ## 서비스 컨테이너

      **\`services\` 는 job 이 실행되는 동안 옆에 띄워 두는 Docker 컨테이너입니다.** DB 테스트에 필요한 MySQL 을 러너에 설치하지 않고 컨테이너로 띄웁니다.

      \`\`\`yaml
      test:
        runs-on: ubuntu-latest
        services:
          mysql:
            image: mysql:8.0
            env:
              MYSQL_ROOT_PASSWORD: root
              MYSQL_DATABASE: study_test
            ports:
              - 3306:3306
            options: >-
              --health-cmd="mysqladmin ping"
              --health-interval=5s
              --health-timeout=5s
              --health-retries=10
        env:
          DATABASE_URL: mysql://root:root@127.0.0.1:3306/study_test
      \`\`\`

      | 키 | 뜻 |
      |---|---|
      | \`image\` | 띄울 Docker 이미지 |
      | \`env\` | 컨테이너 환경 변수. MySQL 이미지는 이 값으로 root 비밀번호와 DB 를 만듭니다 |
      | \`ports\` | \`러너 포트:컨테이너 포트\`. 러너에서 \`127.0.0.1:3306\` 으로 접속합니다 |
      | \`options\` | \`docker run\` 옵션. \`--health-cmd\` 로 준비됐는지 확인하는 명령을 줍니다 |

      - **health 검사가 없으면** MySQL 이 아직 켜지는 중일 때 테스트가 시작되어 \`ECONNREFUSED\` 로 실패할 수 있습니다. health 검사가 있으면 GitHub 가 컨테이너가 healthy 가 될 때까지 기다린 뒤 단계를 시작합니다.
      - \`>-\` 는 여러 줄을 한 줄로 이어 붙이는 YAML 문법입니다.
      - 서비스 컨테이너는 **리눅스 러너**에서만 됩니다. 그래서 이 job 의 matrix 는 Node 버전만 바꾸고 OS 는 ubuntu 로 둡니다.
      - 비밀번호 \`root\` 는 테스트 컨테이너 전용이라 그대로 적어도 됩니다. 실제 서버 비밀번호는 시크릿으로 둡니다.

      ## 테스트 DB 준비

      컨테이너의 DB 는 비어 있습니다. 테스트 전에 \`npx prisma db push\` 로 스키마를 만듭니다. \`DATABASE_URL\` 을 job 의 \`env\` 에 두면 모든 단계에서 같은 값을 씁니다.

      ## 묶음 2 정리

      | 설정 | 이 스텝에서 하는 일 |
      |---|---|
      | \`strategy.matrix\` | Node 20 · 22 두 번 테스트 |
      | \`services\` | MySQL 8 컨테이너 + health 검사 |
      | \`concurrency\` | 같은 PR 의 이전 실행 취소 |
      | \`needs\` | 테스트가 모두 성공하면 빌드 |
      | \`permissions\` | 읽기만 |
    `,
    objectives: [
      'services 로 MySQL 컨테이너를 띄우고 포트 · 환경 변수 설정하기',
      'health 검사가 필요한 이유 설명하기',
      '서비스 컨테이너가 리눅스 러너에서만 된다는 것 알기',
      'matrix · concurrency · needs 를 합쳐 PR 검사 파이프라인 만들기'
    ],
    exercise: `
1. 맨 위에 \`concurrency\` (\`group: ci-\${{ github.ref }}\`, \`cancel-in-progress: true\`) 를 적으세요.
2. \`test\` job 에 \`strategy.matrix.node: [20, 22]\` 를 적고 \`node-version\` 에 \`\${{ matrix.node }}\` 를 쓰세요.
3. \`test\` job 에 \`services.mysql\` (\`mysql:8.0\`, root 비밀번호 · \`study_test\` DB, 포트 3306, health 검사) 을 추가하세요.
4. \`test\` job 의 \`env\` 에 \`DATABASE_URL: mysql://root:root@127.0.0.1:3306/study_test\` 를 적고, \`npm test\` 전에 \`npx prisma db push\` 를 실행하세요.
    `.trim(),
    expectedOutput: 'PR: test 2개(Node 20 · 22) 성공 → build 성공 / test 실패: build 건너뜀 / 문서만 바뀐 PR: 실행 안 됨',
    localPractice: cicdLocalPractice(`1. 백엔드 저장소(Prisma 스키마 · DB 테스트가 있는 저장소)에 에디터의 \`ci.yml\` 을 넣고 PR 을 엽니다.
2. \`test (20)\` job 로그의 \`Initialize containers\` 단계에서 \`mysql\` 컨테이너가 \`healthy\` 가 될 때까지 기다리는 것을 볼 수 있습니다.
3. 같은 PR 에 커밋을 연달아 push 하면 이전 실행이 Cancelled 로 바뀝니다.`),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'ci.yml',
      path: CI_FILE,
      language: 'yaml',
      content: `${HEADER}

# TODO: 같은 브랜치 · PR 의 이전 실행을 취소하세요.

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    # TODO: Node 20 · 22 matrix
    # TODO: services 로 MySQL 8 컨테이너(study_test DB, 포트 3306, health 검사)를 띄우세요.
    # TODO: env 에 DATABASE_URL 을 적으세요.
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      # TODO: 테스트 전에 스키마를 만드세요 (npx prisma db push).
      - run: npm test

${BUILD_JOB}
`
    }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    workflow: {
      kind: 'workflow',
      file: CI_FILE,
      scenarios: [
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main', changedFiles: ['src/routes/user.ts'] }, expect: { triggered: true, jobs: { test: { status: 'success', instances: 2 }, build: 'success' } } },
        { scenario: { name: 'test 실패', event: 'pull_request', baseRef: 'main', changedFiles: ['src/routes/user.ts'], failJobs: ['test'] }, expect: { jobs: { test: { status: 'failure', instances: 2 }, build: 'skipped' } } },
        { scenario: { name: '문서만 바뀐 PR', event: 'pull_request', baseRef: 'main', changedFiles: ['docs/api.md'] }, expect: { triggered: false } },
        { scenario: { name: 'main 에 push', event: 'push', ref: 'refs/heads/main' }, expect: { triggered: true, jobs: { test: { status: 'success', instances: 2 }, build: 'success' } } }
      ],
      rules: [
        RUNS_ON_RULE,
        {
          message: '워크플로 맨 위 concurrency 에 group 과 cancel-in-progress: true 를 적으세요.',
          check: (wf) => {
            const concurrency = wf.raw.concurrency as Record<string, unknown> | undefined
            return typeof concurrency === 'object' && concurrency !== null && Boolean(concurrency.group) && concurrency['cancel-in-progress'] === true
          }
        },
        {
          message: 'test job 의 node-version 에 ${{ matrix.node }} 를 쓰세요.',
          check: (wf) => {
            const setup = (jobOf(wf, 'test').steps ?? []).find((step) => String(step.uses ?? '').startsWith('actions/setup-node'))
            return /\$\{\{\s*matrix\.node\s*\}\}/.test(String(setup?.with?.['node-version'] ?? ''))
          }
        },
        {
          message: 'test job 의 services 에 mysql 컨테이너(image: mysql:8…)를 추가하세요.',
          check: (wf) => /^mysql:8/.test(String(jobOf(wf, 'test').services?.mysql?.image ?? ''))
        },
        {
          message: 'mysql 서비스의 env 에 MYSQL_ROOT_PASSWORD 와 MYSQL_DATABASE: study_test 를 적으세요.',
          check: (wf) => {
            const env = (jobOf(wf, 'test').services?.mysql?.env ?? {}) as Record<string, unknown>
            return Boolean(env.MYSQL_ROOT_PASSWORD) && String(env.MYSQL_DATABASE) === 'study_test'
          }
        },
        {
          message: 'mysql 서비스에 ports: 3306:3306 을 적으세요.',
          check: (wf) => {
            const ports = jobOf(wf, 'test').services?.mysql?.ports
            return Array.isArray(ports) && ports.map(String).some((port) => port.replace(/\s/g, '') === '3306:3306')
          }
        },
        {
          message: 'mysql 서비스의 options 에 --health-cmd 를 넣어 준비될 때까지 기다리게 하세요.',
          check: (wf) => /--health-cmd/.test(String(jobOf(wf, 'test').services?.mysql?.options ?? ''))
        },
        {
          message: 'test job 의 env.DATABASE_URL 은 mysql://…/study_test 로 끝나야 합니다.',
          check: (wf) => /^mysql:\/\/.+\/study_test$/.test(String(jobOf(wf, 'test').env?.DATABASE_URL ?? ''))
        },
        ...nodeSetupRules('test'),
        {
          message: 'test job 에서 npm test 전에 npx prisma db push 를 실행하세요.',
          check: (wf) => {
            const steps = jobOf(wf, 'test').steps ?? []
            const push = steps.findIndex(runs('npx prisma db push'))
            return push >= 0 && push < steps.findIndex(runs('npm test'))
          }
        },
        {
          message: 'build 는 needs: test 로 테스트가 끝난 뒤에 실행하고 npm run build 를 실행하세요.',
          check: (wf) => needsList(jobOf(wf, 'build')).includes('test') && Boolean(stepOf(jobOf(wf, 'build'), runs('npm run build')))
        },
        {
          message: '모든 job 에 timeout-minutes 를 적으세요.',
          check: (wf) => Object.values(wf.jobs).every((job) => typeof job['timeout-minutes'] === 'number')
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`strategy` · `services` · `env` 는 모두 test job 안에 `runs-on` 과 같은 깊이로 씁니다. `ports` 는 `- 3306:3306` 처럼 목록으로 씁니다. matrix 에 os 를 넣지 마세요(서비스 컨테이너는 리눅스에서만 됩니다).'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- main 으로 PR · main 에 push → test 2개(Node 20 · 22) 성공 → build 성공
- test 실패 → build 건너뜀
- 문서만 바뀐 PR → 실행 안 됨`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# .github/workflows/ci.yml
${HEADER}

concurrency:
  group: ci-\${{ github.ref }}
  cancel-in-progress: true

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    strategy:
      matrix:
        node: [20, 22]
    services:
      mysql:
        image: mysql:8.0
        env:
          MYSQL_ROOT_PASSWORD: root
          MYSQL_DATABASE: study_test
        ports:
          - 3306:3306
        options: >-
          --health-cmd="mysqladmin ping"
          --health-interval=5s
          --health-timeout=5s
          --health-retries=10
    env:
      DATABASE_URL: mysql://root:root@127.0.0.1:3306/study_test
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: \${{ matrix.node }}
          cache: npm
      - run: npm ci
      - run: npx prisma db push
      - run: npm test

${BUILD_JOB}
`
    }
  ]
}
