import type { CurriculumStep } from '@/types/curriculum'
import { jobOf } from '@/lib/workflow-sim'
import { CI_FILE, RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice, nodeSetupRules, runs, stepOf, uses } from './cicd-shared'

export const cicd_1_final: CurriculumStep = {
  id: 'cicd-1-final',
  title: 'CI 기초 · 종합: 이 프로젝트의 CI',
  order: 2015,
  category: 'advanced',
  content: {
    mission:
      '이 학습 앱과 같은 프로젝트(Vite + Vitest)의 CI 를 완성하세요. `test` job 은 `npm test`, `build` job 은 `npm run build`(타입 검사 + 빌드)를 실행합니다. 권한은 읽기만, 같은 브랜치의 이전 실행은 취소, job 마다 시간 제한을 둡니다.',
    theory: `
      ## 이 스텝에서 추가하는 설정

      묶음 1 에서 배운 것에 실제 프로젝트에서 거의 항상 넣는 설정 세 가지를 더합니다.

      ### permissions

      **\`permissions\` 는 워크플로 안에서 쓰는 \`GITHUB_TOKEN\` 이 저장소에 할 수 있는 일을 정합니다.**

      \`GITHUB_TOKEN\` 은 GitHub 가 실행마다 자동으로 만들어 주는 인증 토큰입니다. 테스트 · 빌드만 하는 CI 는 코드를 읽기만 하면 되므로 읽기 권한만 줍니다. 워크플로 안의 액션이 공격당해도 저장소를 바꿀 수 없게 됩니다.

      \`\`\`yaml
      permissions:
        contents: read
      \`\`\`

      워크플로 맨 위(\`on\` 과 같은 깊이)에 쓰면 모든 job 에 적용됩니다.

      ### concurrency

      **\`concurrency\` 는 같은 그룹 이름을 가진 실행이 동시에 하나만 돌게 하는 설정입니다.**

      \`\`\`yaml
      concurrency:
        group: ci-\${{ github.ref }}
        cancel-in-progress: true
      \`\`\`

      - \`\${{ ... }}\` 는 **표현식**입니다. 실행할 때 값으로 바뀝니다. \`github.ref\` 는 실행한 브랜치(\`refs/heads/main\`)나 PR(\`refs/pull/12/merge\`)입니다.
      - 같은 PR 에 커밋을 연달아 push 하면, \`cancel-in-progress: true\` 때문에 이전 실행이 취소되고 마지막 커밋만 검사합니다.

      ### timeout-minutes

      **\`timeout-minutes\` 는 job 이 이 시간(분)을 넘기면 강제로 실패시키는 설정입니다.** 기본값은 360분(6시간)입니다. 테스트가 멈춰서 끝나지 않을 때 사용 시간을 낭비하지 않도록 짧게 정합니다.

      \`\`\`yaml
      jobs:
        test:
          runs-on: ubuntu-latest
          timeout-minutes: 10
      \`\`\`

      ## 이 앱의 실제 CI

      이 학습 앱 저장소의 \`.github/workflows/ci.yml\` 도 같은 구조입니다: \`test\` job(\`npm test\`)과 \`build\` job(\`npm run build\` = \`vue-tsc\` 타입 검사 + \`vite build\`)이 동시에 돌고, \`permissions\` · \`concurrency\` · \`timeout-minutes\` 를 씁니다.
    `,
    objectives: [
      'permissions 로 GITHUB_TOKEN 권한을 줄이는 이유 설명하기',
      'concurrency 의 group · cancel-in-progress 설명하기',
      'timeout-minutes 를 짧게 두는 이유 설명하기',
      '테스트 · 빌드 CI 를 처음부터 작성하기'
    ],
    exercise: `
1. \`on\`: \`main\` 에 push, \`main\` 으로 가는 PR. 문서(\`docs/**\`, \`**.md\`)만 바뀐 PR 은 건너뜁니다.
2. 워크플로 맨 위에 \`permissions: contents: read\` 와 \`concurrency\` (\`group\` · \`cancel-in-progress: true\`) 를 적으세요.
3. \`test\` job: checkout → setup-node(Node 22, \`cache: npm\`) → \`npm ci\` → \`npm test\`.
4. \`build\` job: 같은 준비 → \`npm run build\`. \`test\` 와 동시에 실행합니다.
5. 두 job 모두 \`timeout-minutes: 10\`.
    `.trim(),
    expectedOutput: 'PR · main push 에서 test · build 성공, 문서만 바뀐 PR · dev push 는 실행 안 됨',
    localPractice: cicdLocalPractice(
      `1. 에디터의 \`ci.yml\` 을 내 저장소에 넣고 PR 을 엽니다.
2. PR 에 커밋을 두 번 연달아 push 합니다 → Actions 탭에서 첫 실행이 **Cancelled** 로 바뀝니다.
3. job 로그 맨 위 \`Set up job\` 을 열면 \`GITHUB_TOKEN Permissions\` 에 \`Contents: read\` 만 나옵니다.`,
      `### 병합 전에 검사 통과를 필수로 만들기 (선택)

Settings → Branches(또는 Rules) → main 에 규칙 추가 → **Require status checks to pass** 에서 \`test\` · \`build\` 를 고르면, 두 job 이 성공해야 PR 을 병합할 수 있습니다.`
    ),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'ci.yml',
      path: CI_FILE,
      language: 'yaml',
      content: `name: CI

# TODO: main 에 push · main 으로 PR 에서 실행하고, 문서만 바뀐 PR 은 건너뛰세요.

# TODO: GITHUB_TOKEN 권한을 읽기만으로 줄이세요.

# TODO: 같은 브랜치 · PR 의 이전 실행을 취소하세요.

# TODO: test 와 build job 을 만드세요. 둘 다 timeout-minutes: 10.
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
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main', changedFiles: ['src/app.ts'] }, expect: { triggered: true, jobs: { test: 'success', build: 'success' } } },
        { scenario: { name: 'main 에 push', event: 'push', ref: 'refs/heads/main', changedFiles: ['src/app.ts'] }, expect: { triggered: true, jobs: { test: 'success', build: 'success' } } },
        { scenario: { name: '문서만 바뀐 PR', event: 'pull_request', baseRef: 'main', changedFiles: ['README.md', 'docs/guide.md'] }, expect: { triggered: false } },
        { scenario: { name: 'dev 에 push', event: 'push', ref: 'refs/heads/dev' }, expect: { triggered: false } },
        { scenario: { name: 'test 실패', event: 'pull_request', baseRef: 'main', failJobs: ['test'] }, expect: { jobs: { test: 'failure', build: 'success' } } }
      ],
      rules: [
        RUNS_ON_RULE,
        {
          message: '워크플로 맨 위에 permissions: contents: read 를 적으세요.',
          check: (wf) => {
            const permissions = wf.raw.permissions as Record<string, unknown> | undefined
            return typeof permissions === 'object' && permissions !== null && permissions.contents === 'read'
          }
        },
        {
          message: '워크플로 맨 위에 concurrency 의 group 과 cancel-in-progress 를 적으세요.',
          check: (wf) => {
            const concurrency = wf.raw.concurrency as Record<string, unknown> | undefined
            return typeof concurrency === 'object' && concurrency !== null && Boolean(concurrency.group) && concurrency['cancel-in-progress'] !== undefined
          }
        },
        {
          message: '모든 job 에 timeout-minutes 를 적으세요.',
          check: (wf) => Object.values(wf.jobs).every((job) => typeof job['timeout-minutes'] === 'number')
        },
        ...nodeSetupRules('test'),
        ...nodeSetupRules('build'),
        {
          message: 'test · build job 의 setup-node 에 cache: npm 을 적으세요.',
          check: (wf) => ['test', 'build'].every((id) => stepOf(jobOf(wf, id), uses('actions/setup-node'))?.with?.cache === 'npm')
        },
        {
          message: 'test job 에서 npm test 를 실행하세요.',
          check: (wf) => Boolean(stepOf(jobOf(wf, 'test'), runs('npm test')))
        },
        {
          message: 'build job 에서 npm run build 를 실행하세요.',
          check: (wf) => Boolean(stepOf(jobOf(wf, 'build'), runs('npm run build')))
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`permissions` · `concurrency` 는 `on` · `jobs` 와 같은 깊이(맨 왼쪽)에 씁니다. `timeout-minutes` 는 job 안에 `runs-on` 과 같은 깊이로 씁니다. test 와 build 는 동시에 돌아야 하므로 needs 를 쓰지 않습니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- main 으로 PR · main 에 push → test · build 성공
- 문서만 바뀐 PR · dev 에 push → 실행 안 됨
- test 실패 → build 는 그대로 성공 (서로 기다리지 않음)`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
    paths-ignore:
      - 'docs/**'
      - '**.md'

permissions:
  contents: read

concurrency:
  group: ci-\${{ github.ref }}
  cancel-in-progress: true

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test

  build:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
`
    }
  ]
}
