import type { CurriculumStep } from '@/types/curriculum'
import { jobOf } from '@/lib/workflow-sim'
import { CI_FILE, RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice, inOrder, nodeSetupRules, runs, uses } from './cicd-shared'

export const cicd_1_1: CurriculumStep = {
  id: 'cicd-1-1',
  title: 'CI 기초 · 첫 워크플로 (on · jobs · steps)',
  order: 2011,
  category: 'advanced',
  content: {
    mission:
      '`.github/workflows/ci.yml` 에 워크플로를 작성하세요. 브랜치에 push 할 때와 PR 을 열 때마다 `test` job 이 코드를 받아 Node 22 를 준비하고 `npm ci` → `npm test` 를 실행합니다.',
    theory: `
      ## CI 란

      **CI(Continuous Integration, 지속적 통합)는 코드가 저장소에 올라올 때마다 테스트 · 빌드를 자동으로 실행하는 것입니다.**

      예: PR 을 열면 GitHub 가 \`npm test\` 를 실행하고, 실패하면 PR 화면에 ✗ 가 표시됩니다. 병합 전에 깨진 코드를 알 수 있습니다.

      ## GitHub Actions 워크플로

      **워크플로는 \`.github/workflows/\` 폴더에 두는 YAML 파일이고, "언제(on) 무엇을(jobs) 실행할지" 를 적습니다.** 파일 이름은 자유이고(\`ci.yml\` 등), 폴더 위치는 정해져 있습니다.

      \`\`\`yaml
      name: CI                      # Actions 탭에 보이는 이름

      on: [push, pull_request]      # 언제: push 할 때, PR 이 열리거나 커밋이 추가될 때

      jobs:                         # 무엇을: job 목록
        test:                       # job 이름 (직접 정함)
          runs-on: ubuntu-latest    # 이 job 을 실행할 컴퓨터
          steps:                    # 위에서부터 차례대로 실행할 단계
            - uses: actions/checkout@v6
            - uses: actions/setup-node@v6
              with:
                node-version: 22
            - run: npm ci
            - run: npm test
      \`\`\`

      | 키 | 뜻 |
      |---|---|
      | \`on\` | 워크플로를 실행할 이벤트. \`push\` · \`pull_request\` 등 |
      | \`jobs.<이름>\` | job 하나. job 마다 새 컴퓨터(러너)에서 실행됩니다 |
      | \`runs-on\` | 러너 종류. \`ubuntu-latest\` 는 GitHub 가 제공하는 리눅스 컴퓨터입니다 |
      | \`steps\` | 단계 목록. 앞 단계가 실패하면 뒤 단계는 실행되지 않고 job 이 실패합니다 |
      | \`uses\` | 다른 사람이 만든 **액션**(미리 만든 단계)을 실행. \`이름@버전\` |
      | \`with\` | 액션에 넘길 설정 |
      | \`run\` | 셸 명령 실행 |

      ## 단계 순서가 정해져 있는 이유

      러너는 **빈 컴퓨터**로 시작합니다. 그래서 순서가 이렇게 됩니다.

      1. \`actions/checkout\` — 저장소 코드를 러너에 내려받습니다. 이게 없으면 \`package.json\` 도 없습니다.
      2. \`actions/setup-node\` — 지정한 Node 버전을 설치합니다.
      3. \`npm ci\` — \`package-lock.json\` 에 적힌 버전 그대로 패키지를 설치합니다. \`npm install\` 과 달리 lock 파일을 고치지 않고, 맞지 않으면 실패합니다. CI 에서는 \`npm ci\` 를 씁니다.
      4. \`npm test\` — 테스트 실행. 실패하면(종료 코드가 0 이 아님) job 이 실패합니다.

      ## YAML 규칙

      - 들여쓰기는 **스페이스**로 합니다. 탭을 쓰면 오류입니다.
      - 같은 깊이의 키는 들여쓰기가 같아야 합니다. \`runs-on\` 과 \`steps\` 는 \`test:\` 보다 한 단계 안쪽에 같은 깊이로 둡니다.
      - \`- \` 로 시작하는 줄은 목록의 한 항목입니다. \`steps\` 의 단계 하나가 항목 하나입니다.
      - \`#\` 뒤는 주석입니다.
      - 값 안에 \`: \` (콜론 + 공백)가 있으면 키로 읽혀 오류가 납니다. \`- run: echo "a: b"\` 처럼 값 일부만 따옴표로 감싸도 안 되고, \`- run: 'echo "a: b"'\` 처럼 값 전체를 감싸야 합니다.

      ## on 의 push · pull_request

      - \`push\`: 어느 브랜치든 커밋이 올라오면 실행됩니다 (거르는 방법은 다음 스텝).
      - \`pull_request\`: PR 이 열리거나, PR 브랜치에 커밋이 추가될 때 실행됩니다. 이때 테스트하는 코드는 **PR 브랜치를 대상 브랜치에 병합한 결과**입니다.
    `,
    objectives: [
      '워크플로 파일의 위치와 on · jobs · runs-on · steps 의 뜻 설명하기',
      'checkout → setup-node → npm ci → npm test 순서와 이유 설명하기',
      'npm ci 와 npm install 의 차이 설명하기',
      '스페이스 들여쓰기로 YAML 작성하기'
    ],
    exercise: `
1. \`on\` 에 \`push\` 와 \`pull_request\` 를 적으세요.
2. \`jobs\` 아래에 \`test\` job 을 만들고 \`runs-on: ubuntu-latest\` 를 적으세요.
3. \`steps\` 에 차례대로 \`actions/checkout@v6\`, \`actions/setup-node@v6\` (\`node-version: 22\`), \`npm ci\`, \`npm test\` 를 넣으세요.
    `.trim(),
    expectedOutput: 'main push · feature 브랜치 push · PR 세 시나리오 모두 test job 성공',
    localPractice: cicdLocalPractice(`1. 저장소에 \`.github/workflows/ci.yml\` 을 만들고 에디터의 내용을 붙여 넣습니다.
2. 커밋하고 push 합니다.

\`\`\`bash
git add .github/workflows/ci.yml
git commit -m "ci: 첫 워크플로"
git push
\`\`\`

3. Actions 탭에서 \`CI\` 실행이 생기고 \`test\` job 이 ✓ 가 되는지 봅니다.
4. 새 브랜치에서 PR 을 열어 보면 PR 화면에도 같은 검사가 나옵니다.`),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'ci.yml',
      path: CI_FILE,
      language: 'yaml',
      content: `# TODO: 워크플로 이름을 적으세요. 예: name: CI

# TODO: on 에 push 와 pull_request 를 적으세요.

# TODO: jobs 아래에 test job 을 만드세요.
#   - runs-on: ubuntu-latest
#   - steps: actions/checkout@v6 → actions/setup-node@v6 (node-version: 22) → npm ci → npm test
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
        { scenario: { name: 'main 에 push', event: 'push', ref: 'refs/heads/main' }, expect: { triggered: true, jobs: { test: 'success' } } },
        { scenario: { name: 'feature 브랜치에 push', event: 'push', ref: 'refs/heads/feature/login' }, expect: { triggered: true, jobs: { test: 'success' } } },
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main' }, expect: { triggered: true, jobs: { test: 'success' } } }
      ],
      rules: [
        RUNS_ON_RULE,
        ...nodeSetupRules('test'),
        {
          message: 'test job 에서 npm ci 다음에 npm test 를 실행하세요.',
          check: (wf) => inOrder(jobOf(wf, 'test'), [uses('actions/checkout'), uses('actions/setup-node'), runs('npm ci'), runs('npm test')])
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`on: [push, pull_request]` 한 줄로 두 이벤트를 적을 수 있습니다. `steps` 의 각 단계는 `- uses: ...` 또는 `- run: ...` 으로 시작합니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- main 에 push → test 성공
- feature 브랜치에 push → test 성공
- main 으로 PR → test 성공`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# .github/workflows/ci.yml
name: CI

on: [push, pull_request]

jobs:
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
    }
  ]
}
