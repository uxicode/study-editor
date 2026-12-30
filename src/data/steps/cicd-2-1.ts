import type { CurriculumStep } from '@/types/curriculum'
import { jobOf } from '@/lib/workflow-sim'
import { CI_FILE, RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice, runs, stepOf, uses } from './cicd-shared'

const ON = `on:
  push:
    branches: [main]
  pull_request:
    branches: [main]`

type Matrix = Record<string, unknown> & { exclude?: Record<string, unknown>[] }

function matrixOf(job: { strategy?: { matrix?: Record<string, unknown> } }): Matrix | undefined {
  const matrix = job.strategy?.matrix
  return matrix && typeof matrix === 'object' ? (matrix as Matrix) : undefined
}

function sameList(value: unknown, expected: string[]): boolean {
  return Array.isArray(value) && value.length === expected.length && expected.every((item) => value.map(String).includes(item))
}

export const cicd_2_1: CurriculumStep = {
  id: 'cicd-2-1',
  title: 'CI 심화 · matrix (여러 버전 · OS 에서 테스트)',
  order: 2021,
  category: 'advanced',
  content: {
    mission:
      '`test` job 을 matrix 로 바꿔 Node 20 · 22 와 ubuntu · windows 조합에서 테스트하세요. 단, windows 에서는 Node 22 만 확인합니다(windows + Node 20 제외 → 3개). 하나가 실패해도 나머지 조합은 끝까지 실행합니다.',
    theory: `
      ## matrix

      **\`strategy.matrix\` 는 같은 job 을 값 조합마다 하나씩 펼쳐서 실행하는 설정입니다.**

      \`\`\`yaml
      test:
        strategy:
          matrix:
            os: [ubuntu-latest, windows-latest]
            node: [20, 22]
        runs-on: \${{ matrix.os }}
        steps:
          - uses: actions/setup-node@v6
            with:
              node-version: \${{ matrix.node }}
      \`\`\`

      키 2개 × 값 2개씩 = **4개의 job** 이 동시에 실행됩니다.

      | os | node |
      |---|---|
      | ubuntu-latest | 20 |
      | ubuntu-latest | 22 |
      | windows-latest | 20 |
      | windows-latest | 22 |

      - 키 이름(\`os\`, \`node\`)은 직접 정합니다. \`\${{ matrix.<키> }}\` 로 현재 조합의 값을 꺼냅니다.
      - Actions 화면에는 \`test (ubuntu-latest, 20)\` 처럼 조합이 이름 뒤에 붙어 나옵니다.

      ## exclude · include

      **\`exclude\` 는 조합 중 일부를 빼고, \`include\` 는 조합을 추가하거나 기존 조합에 값을 덧붙입니다.**

      \`\`\`yaml
      matrix:
        os: [ubuntu-latest, windows-latest]
        node: [20, 22]
        exclude:
          - os: windows-latest
            node: 20          # windows + 20 조합을 뺀다 → 3개
        include:
          - os: ubuntu-latest
            node: 24          # 없던 조합을 추가한다 → 4개
      \`\`\`

      \`include\` 항목이 기존 조합과 키 값이 모두 같으면 새 job 이 생기지 않고, 그 조합에 다른 키가 추가됩니다(예: \`experimental: true\`).

      ## fail-fast

      **\`fail-fast\` 는 matrix 조합 하나가 실패하면 나머지 실행 중인 조합을 취소할지 정합니다. 기본값은 \`true\`(취소)입니다.**

      \`false\` 로 두면 모든 조합이 끝까지 실행되어, "windows 에서만 실패" 같은 결과를 한 번에 볼 수 있습니다.

      \`\`\`yaml
      strategy:
        fail-fast: false
        matrix: { ... }
      \`\`\`

      ## 비용

      matrix 는 조합 수만큼 러너 시간을 씁니다. 공개 저장소는 무료지만, 비공개 저장소에서는 무료 사용 시간이 줄어들고 windows · macOS 러너는 리눅스보다 비싸게 계산됩니다. 꼭 필요한 조합만 남기세요.
    `,
    objectives: [
      'matrix 의 키 · 값으로 job 이 몇 개 펼쳐지는지 계산하기',
      '${{ matrix.<키> }} 로 조합 값을 쓰기',
      'exclude 와 include 의 차이 설명하기',
      'fail-fast 의 기본값과 false 로 두는 이유 설명하기'
    ],
    exercise: `
1. \`test\` job 에 \`strategy\` 를 추가하고 \`fail-fast: false\` 를 적으세요.
2. \`matrix\` 에 \`os: [ubuntu-latest, windows-latest]\`, \`node: [20, 22]\` 를 적으세요.
3. \`exclude\` 로 \`windows-latest\` + \`20\` 조합을 빼세요.
4. \`runs-on\` 은 \`\${{ matrix.os }}\`, \`node-version\` 은 \`\${{ matrix.node }}\` 로 바꾸세요.
    `.trim(),
    expectedOutput: 'test job 이 3개(ubuntu+20, ubuntu+22, windows+22)로 펼쳐져 성공',
    localPractice: cicdLocalPractice(`1. 에디터의 \`ci.yml\` 로 바꾸고 push 합니다.
2. 실행 화면 왼쪽에 \`test (ubuntu-latest, 20)\` · \`test (ubuntu-latest, 22)\` · \`test (windows-latest, 22)\` 세 개가 나오는지 봅니다.
3. windows 에서 실패한다면 대개 경로 구분자(\`\\\\\`)나 줄바꿈(CRLF) 차이입니다. 이런 문제를 찾으려고 OS matrix 를 씁니다.`),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'ci.yml',
      path: CI_FILE,
      language: 'yaml',
      content: `name: CI

${ON}

jobs:
  test:
    # TODO: strategy 에 fail-fast: false 와 matrix(os · node)를 적고, windows + 20 조합을 빼세요.
    runs-on: ubuntu-latest # TODO: matrix 의 os 를 쓰세요.
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22 # TODO: matrix 의 node 를 쓰세요.
          cache: npm
      - run: npm ci
      - run: npm test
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
        { scenario: { name: 'main 에 push', event: 'push', ref: 'refs/heads/main' }, expect: { jobs: { test: { status: 'success', instances: 3 } } } },
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main' }, expect: { jobs: { test: { status: 'success', instances: 3 } } } },
        { scenario: { name: 'test 실패', event: 'pull_request', baseRef: 'main', failJobs: ['test'] }, expect: { jobs: { test: { status: 'failure', instances: 3 } } } }
      ],
      rules: [
        RUNS_ON_RULE,
        {
          message: 'matrix 에 os: [ubuntu-latest, windows-latest] 와 node: [20, 22] 를 적으세요.',
          check: (wf) => {
            const matrix = matrixOf(jobOf(wf, 'test'))
            return Boolean(matrix) && sameList(matrix!.os, ['ubuntu-latest', 'windows-latest']) && sameList(matrix!.node, ['20', '22'])
          }
        },
        {
          message: 'exclude 로 windows-latest + 20 조합을 빼세요.',
          check: (wf) => {
            const excludes = matrixOf(jobOf(wf, 'test'))?.exclude
            return Array.isArray(excludes) && excludes.some((item) => String(item.os) === 'windows-latest' && String(item.node) === '20')
          }
        },
        {
          message: 'strategy 에 fail-fast: false 를 적으세요. 기본값(true)이면 조합 하나가 실패할 때 나머지가 취소됩니다.',
          check: (wf) => jobOf(wf, 'test').strategy?.['fail-fast'] === false
        },
        {
          message: 'runs-on 에 ${{ matrix.os }} 를 쓰세요.',
          check: (wf) => /\$\{\{\s*matrix\.os\s*\}\}/.test(String(jobOf(wf, 'test')['runs-on'] ?? ''))
        },
        {
          message: 'setup-node 의 node-version 에 ${{ matrix.node }} 를 쓰세요.',
          check: (wf) => /\$\{\{\s*matrix\.node\s*\}\}/.test(String(stepOf(jobOf(wf, 'test'), uses('actions/setup-node'))?.with?.['node-version'] ?? ''))
        },
        {
          message: 'test job 에서 npm ci 와 npm test 를 실행하세요.',
          check: (wf) => Boolean(stepOf(jobOf(wf, 'test'), runs('npm ci')) && stepOf(jobOf(wf, 'test'), runs('npm test')))
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`strategy:` 는 job 안에 `runs-on` 과 같은 깊이로 쓰고, 그 안에 `fail-fast` 와 `matrix` 를 둡니다. `exclude` 는 `matrix` 안에 목록으로 씁니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- main 에 push · main 으로 PR → test 가 3개로 펼쳐져 성공 (2 × 2 = 4 에서 1개 제외)
- test 실패 → test 실패 (3개)`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# .github/workflows/ci.yml
name: CI

${ON}

jobs:
  test:
    strategy:
      fail-fast: false
      matrix:
        os: [ubuntu-latest, windows-latest]
        node: [20, 22]
        exclude:
          - os: windows-latest
            node: 20
    runs-on: \${{ matrix.os }}
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: \${{ matrix.node }}
          cache: npm
      - run: npm ci
      - run: npm test
`
    }
  ]
}
