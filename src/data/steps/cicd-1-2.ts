import type { CurriculumStep } from '@/types/curriculum'
import { CI_FILE, RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice } from './cicd-shared'

const JOB = `jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
      - run: npm ci
      - run: npm test
`

export const cicd_1_2: CurriculumStep = {
  id: 'cicd-1-2',
  title: 'CI 기초 · 트리거 거르기 (branches · paths-ignore · workflow_dispatch)',
  order: 2012,
  category: 'advanced',
  content: {
    mission:
      '워크플로가 필요할 때만 실행되게 `on` 을 고치세요. push 는 `main` 브랜치만, PR 은 `main` 으로 가는 것만 실행하고, 문서(`docs/` · `.md`)만 바뀐 PR 은 건너뜁니다. Actions 탭에서 손으로 실행하는 버튼도 만듭니다.',
    theory: `
      ## 트리거 필터

      **트리거 필터는 \`on\` 의 이벤트 아래에 적는 조건이고, 조건에 맞을 때만 워크플로가 실행됩니다.**

      \`\`\`yaml
      on:
        push:
          branches: [main]            # main 에 push 할 때만
        pull_request:
          branches: [main]            # main 으로 가는 PR 만
          paths-ignore:               # 바뀐 파일이 전부 여기 해당하면 실행 안 함
            - 'docs/**'
            - '**.md'
        workflow_dispatch:            # Actions 탭의 "Run workflow" 버튼
      \`\`\`

      이벤트에 설정이 없으면 \`workflow_dispatch:\` 처럼 이름 뒤에 \`:\` 만 씁니다.

      ## branches

      | 이벤트 | branches 가 보는 것 |
      |---|---|
      | \`push\` | push 한 브랜치 |
      | \`pull_request\` | PR 의 **대상(base)** 브랜치. \`feature/a → main\` PR 이면 \`main\` |

      - \`branches: [main]\` 이면 \`dev\` 에 push 해도 실행되지 않습니다.
      - \`'release/*'\` 처럼 패턴을 쓸 수 있습니다. \`*\` 는 \`/\` 를 넘지 않고, \`**\` 는 넘습니다. \`release/*\` 는 \`release/1.0\` 에 맞고 \`release/1.0/hotfix\` 에는 맞지 않습니다.
      - 반대로 "이 브랜치만 빼고" 는 \`branches-ignore\` 입니다. 같은 이벤트에 \`branches\` 와 \`branches-ignore\` 를 함께 쓸 수는 없습니다.

      ## paths · paths-ignore

      - \`paths\`: 바뀐 파일 중 **하나라도** 맞으면 실행합니다.
      - \`paths-ignore\`: 바뀐 파일이 **전부** 맞으면 실행하지 않습니다. README 만 고친 PR 은 건너뛰고, README 와 \`src/app.ts\` 를 같이 고친 PR 은 실행합니다.
      - \`'**.md'\` 는 모든 폴더의 \`.md\` 파일, \`'docs/**'\` 는 \`docs\` 폴더 안의 모든 파일입니다. 따옴표로 감싸야 합니다(\`*\` 로 시작하는 값은 YAML 에서 다른 뜻이 됩니다).

      ## workflow_dispatch

      **\`workflow_dispatch\` 는 Actions 탭에서 버튼으로 워크플로를 실행하게 하는 이벤트입니다.** 코드를 바꾸지 않고 다시 돌려 보고 싶을 때 씁니다.

      ## 주의: 필수 검사와 paths 필터

      브랜치 보호 규칙에서 이 워크플로를 "병합 전에 통과해야 하는 검사" 로 지정했다면, paths 필터로 건너뛴 PR 은 검사 결과가 생기지 않아 **병합 버튼이 계속 대기 상태**가 됩니다. 필수 검사로 쓸 워크플로에는 paths 필터를 신중하게 씁니다.
    `,
    objectives: [
      'push 의 branches 와 pull_request 의 branches 가 보는 브랜치의 차이 설명하기',
      'paths 와 paths-ignore 의 차이(하나라도 / 전부) 설명하기',
      '* 와 ** 패턴의 차이 설명하기',
      'workflow_dispatch 로 수동 실행 버튼 만들기'
    ],
    exercise: `
1. \`push\` 에 \`branches: [main]\` 을 적으세요.
2. \`pull_request\` 에 \`branches: [main]\` 과 \`paths-ignore\` (\`'docs/**'\`, \`'**.md'\`) 를 적으세요.
3. \`workflow_dispatch:\` 를 추가하세요.
    `.trim(),
    expectedOutput: 'main push · src 가 바뀐 PR · 수동 실행은 실행, dev push · 문서만 바뀐 PR 은 실행 안 됨',
    localPractice: cicdLocalPractice(`1. \`ci.yml\` 의 \`on\` 을 에디터 내용으로 바꾸고 main 에 push 합니다.
2. \`dev\` 브랜치를 만들어 push 해 봅니다 → Actions 탭에 새 실행이 생기지 않습니다.
3. README 만 고친 PR 을 열어 봅니다 → 검사가 실행되지 않습니다.
4. Actions 탭 → 왼쪽에서 \`CI\` → 오른쪽 **Run workflow** 버튼으로 수동 실행합니다 (워크플로 파일이 기본 브랜치에 있어야 버튼이 보입니다).`),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'ci.yml',
      path: CI_FILE,
      language: 'yaml',
      content: `name: CI

# TODO: push 는 main 만, PR 은 main 으로 가는 것만 실행하세요.
# TODO: 문서(docs/ 폴더 · .md 파일)만 바뀐 PR 은 건너뛰세요.
# TODO: Actions 탭에서 손으로 실행할 수 있게 하세요.
on: [push, pull_request]

${JOB}`
    }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    workflow: {
      kind: 'workflow',
      file: CI_FILE,
      scenarios: [
        { scenario: { name: 'main 에 push', event: 'push', ref: 'refs/heads/main', changedFiles: ['src/app.ts'] }, expect: { triggered: true, jobs: { test: 'success' } } },
        { scenario: { name: 'dev 에 push', event: 'push', ref: 'refs/heads/dev', changedFiles: ['src/app.ts'] }, expect: { triggered: false } },
        { scenario: { name: 'README 만 바뀐 PR', event: 'pull_request', baseRef: 'main', changedFiles: ['README.md'] }, expect: { triggered: false } },
        { scenario: { name: 'docs 만 바뀐 PR', event: 'pull_request', baseRef: 'main', changedFiles: ['docs/setup.md', 'docs/images/flow.png'] }, expect: { triggered: false } },
        { scenario: { name: 'src 와 README 가 바뀐 PR', event: 'pull_request', baseRef: 'main', changedFiles: ['src/app.ts', 'README.md'] }, expect: { triggered: true, jobs: { test: 'success' } } },
        { scenario: { name: 'dev 로 가는 PR', event: 'pull_request', baseRef: 'dev', changedFiles: ['src/app.ts'] }, expect: { triggered: false } },
        { scenario: { name: '수동 실행', event: 'workflow_dispatch', ref: 'refs/heads/main' }, expect: { triggered: true, jobs: { test: 'success' } } }
      ],
      rules: [RUNS_ON_RULE]
    }
  },
  hints: [
    {
      level: 1,
      content: '`on` 을 목록(`[push, pull_request]`)이 아니라 이벤트별 객체로 바꿔야 설정을 적을 수 있습니다. `docs/images/flow.png` 처럼 `.md` 가 아닌 파일도 `docs/**` 에 해당합니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- main 에 push → 실행 / dev 에 push → 실행 안 됨
- README 만 · docs 만 바뀐 PR → 실행 안 됨
- src 와 README 가 바뀐 PR → 실행 (하나라도 무시 대상이 아니면 실행)
- dev 로 가는 PR → 실행 안 됨
- 수동 실행 → 실행`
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
  workflow_dispatch:

${JOB}`
    }
  ]
}
