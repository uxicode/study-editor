import type { CurriculumStep } from '@/types/curriculum'
import { jobOf, type ParsedWorkflow, type WorkflowStep } from '@/lib/workflow-sim'
import { CI_FILE, RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice, needsList, runs, stepOf } from './cicd-shared'

const TEST_JOB = `  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test -- --coverage
      - uses: actions/upload-artifact@v4
        with:
          name: coverage
          path: coverage`

function allSteps(wf: ParsedWorkflow): WorkflowStep[] {
  return Object.values(wf.jobs).flatMap((job) => (Array.isArray(job.steps) ? job.steps : []))
}

export const cicd_2_3: CurriculumStep = {
  id: 'cicd-2-3',
  title: 'CI 심화 · 시크릿과 권한',
  order: 2023,
  category: 'advanced',
  content: {
    mission:
      '`upload-coverage` job 이 시크릿 `CODECOV_TOKEN` 을 안전하게 쓰도록 고치세요. 시크릿은 `run` 에 직접 쓰지 말고 `env` 로 넘기고, 포크에서 온 PR 에서는 이 job 을 건너뜁니다. 워크플로 권한은 읽기만 줍니다.',
    theory: `
      ## 시크릿

      **시크릿은 저장소 설정(Settings → Secrets and variables → Actions)에 저장해 두는 비밀 값이고, 워크플로에서 \`\${{ secrets.<이름> }}\` 으로 읽습니다.** API 토큰 · 비밀번호처럼 코드에 적으면 안 되는 값을 둡니다.

      ## run 에 직접 쓰지 않고 env 로 넘긴다

      \`\`\`yaml
      # ✗ 시크릿 값이 명령 문자열 안에 그대로 들어간다
      - run: ./scripts/upload-coverage.sh \${{ secrets.CODECOV_TOKEN }}

      # ✓ 환경 변수로 넘기고, 스크립트는 $CODECOV_TOKEN 을 읽는다
      - run: ./scripts/upload-coverage.sh
        env:
          CODECOV_TOKEN: \${{ secrets.CODECOV_TOKEN }}
      \`\`\`

      - \`\${{ }}\` 는 명령을 실행하기 **전에** 글자 그대로 바꿔 넣습니다. 값에 따옴표 · \`;\` 같은 문자가 있으면 명령이 깨지거나 다른 명령이 실행될 수 있습니다. \`env\` 로 넘기면 셸이 변수로만 다룹니다.
      - GitHub 는 로그에 시크릿 값이 나오면 \`***\` 로 가리지만, 값을 바꿔서(예: base64) 출력하면 가리지 못합니다. **시크릿을 \`echo\` 하지 않습니다.**

      ## 포크 PR 에는 시크릿이 없다

      **다른 사람이 저장소를 포크해서 보낸 PR 의 워크플로에는 시크릿이 전달되지 않습니다(\`GITHUB_TOKEN\` 제외, 읽기 권한만).** 아무나 PR 을 열어 시크릿을 빼 가지 못하게 하려는 규칙입니다.

      그래서 시크릿이 필요한 job 은 포크 PR 에서 건너뛰게 합니다.

      \`\`\`yaml
      upload-coverage:
        if: \${{ !github.event.pull_request.head.repo.fork }}
      \`\`\`

      - \`github.event.pull_request.head.repo.fork\` 는 PR 을 보낸 저장소가 포크면 \`true\` 입니다. push 이벤트에는 이 값이 없어서(\`null\`) \`!\` 를 붙이면 참이 됩니다.
      - \`!\` 로 시작하는 식은 YAML 에서 특별한 뜻이 있어서 **\`\${{ }}\` 로 감싸야** 합니다.
      - **job 의 \`if\` 에는 \`secrets\` 를 쓸 수 없습니다.** \`if: secrets.CODECOV_TOKEN != ''\` 라고 쓰면 GitHub 가 워크플로를 거부합니다.

      ## permissions 최소화

      \`GITHUB_TOKEN\` 의 권한은 저장소 설정에 따라 기본으로 쓰기까지 열려 있을 수 있습니다. 워크플로 맨 위에서 필요한 것만 줍니다.

      \`\`\`yaml
      permissions:
        contents: read
      \`\`\`

      job 하나만 더 필요하면 그 job 에 \`permissions\` 를 따로 적습니다. job 에 적으면 맨 위 설정을 **대신**합니다(합쳐지지 않음).
    `,
    objectives: [
      '시크릿을 ${{ secrets.<이름> }} 으로 읽고 env 로 넘기기',
      'run 에 시크릿을 직접 쓰면 안 되는 이유 설명하기',
      '포크 PR 에 시크릿이 없는 이유와 건너뛰는 방법 설명하기',
      'job if 에 secrets 를 쓸 수 없다는 것 알기',
      'permissions 를 읽기 전용으로 줄이기'
    ],
    exercise: `
1. 워크플로 맨 위에 \`permissions: contents: read\` 를 적으세요.
2. \`upload-coverage\` 의 \`run\` 에서 \`\${{ secrets.CODECOV_TOKEN }}\` 을 빼고, 그 단계의 \`env\` 에 \`CODECOV_TOKEN: \${{ secrets.CODECOV_TOKEN }}\` 을 적으세요.
3. 시크릿을 출력하는 \`echo\` 단계를 지우세요.
4. \`upload-coverage\` 에 \`if: \${{ !github.event.pull_request.head.repo.fork }}\` 를 적으세요.
    `.trim(),
    expectedOutput: '내 저장소 PR · main push: upload-coverage 성공 / 포크 PR: 건너뜀',
    localPractice: cicdLocalPractice(`1. Settings → Secrets and variables → Actions → **New repository secret** 에서 이름 \`CODECOV_TOKEN\`, 값은 아무 문자열이나 넣습니다.
2. \`scripts/upload-coverage.sh\` 에 \`test -n "$CODECOV_TOKEN" && echo "토큰 있음"\` 을 넣고 실행 권한을 줍니다.
3. 에디터의 \`ci.yml\` 로 push 하면 로그에 \`토큰 있음\` 이 나옵니다. 시크릿 값 자체는 나오지 않습니다.
4. 다른 계정으로 포크해서 PR 을 보내 보면 \`upload-coverage\` 가 건너뜀이 됩니다 (선택).`),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'ci.yml',
      path: CI_FILE,
      language: 'yaml',
      content: `name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

# TODO: GITHUB_TOKEN 권한을 읽기만으로 줄이세요.

jobs:
${TEST_JOB}

  upload-coverage:
    needs: test
    # TODO: 포크에서 온 PR 에서는 건너뛰세요.
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: coverage
          path: coverage
      - run: echo "token is \${{ secrets.CODECOV_TOKEN }}" # TODO: 시크릿을 출력하지 마세요.
      # TODO: 시크릿을 run 에 직접 쓰지 말고 env 로 넘기세요.
      - run: ./scripts/upload-coverage.sh \${{ secrets.CODECOV_TOKEN }}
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
        { scenario: { name: '내 저장소 브랜치에서 PR', event: 'pull_request', baseRef: 'main' }, expect: { jobs: { test: 'success', 'upload-coverage': 'success' } } },
        { scenario: { name: '포크에서 온 PR', event: 'pull_request', baseRef: 'main', fork: true }, expect: { jobs: { test: 'success', 'upload-coverage': 'skipped' } } },
        { scenario: { name: 'main 에 push', event: 'push', ref: 'refs/heads/main' }, expect: { jobs: { test: 'success', 'upload-coverage': 'success' } } },
        { scenario: { name: 'test 실패', event: 'pull_request', baseRef: 'main', failJobs: ['test'] }, expect: { jobs: { test: 'failure', 'upload-coverage': 'skipped' } } }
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
          message: 'run 에 ${{ secrets.… }} 를 직접 쓰지 마세요. 단계의 env 로 넘기고 스크립트에서 환경 변수로 읽습니다.',
          check: (wf) => allSteps(wf).every((step) => !/secrets\./.test(String(step.run ?? '')))
        },
        {
          message: 'upload-coverage 의 업로드 단계 env 에 CODECOV_TOKEN: ${{ secrets.CODECOV_TOKEN }} 을 적으세요.',
          check: (wf) => {
            const job = jobOf(wf, 'upload-coverage')
            const upload = stepOf(job, runs('./scripts/upload-coverage.sh'))
            const env = { ...(job.env ?? {}), ...(upload?.env ?? {}) }
            return Boolean(upload) && /\$\{\{\s*secrets\.CODECOV_TOKEN\s*\}\}/.test(String(env.CODECOV_TOKEN ?? ''))
          }
        },
        {
          message: '시크릿을 echo 로 출력하는 단계를 지우세요.',
          check: (wf) => allSteps(wf).every((step) => !/echo[^\n]*(secrets\.|\$\{?CODECOV_TOKEN)/.test(String(step.run ?? '')))
        },
        {
          message: 'upload-coverage 는 test 가 끝난 뒤에 실행해야 합니다 (needs: test).',
          check: (wf) => needsList(jobOf(wf, 'upload-coverage')).includes('test')
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`env:` 는 단계(`- run: ...`) 안에 `run` 과 같은 깊이로 씁니다. 포크 조건은 `!` 로 시작하므로 `${{ }}` 로 감싸야 YAML 오류가 나지 않습니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- 내 저장소 브랜치에서 PR · main 에 push → upload-coverage 성공
- 포크에서 온 PR → upload-coverage 건너뜀
- test 실패 → upload-coverage 건너뜀`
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

permissions:
  contents: read

jobs:
${TEST_JOB}

  upload-coverage:
    needs: test
    if: \${{ !github.event.pull_request.head.repo.fork }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: coverage
          path: coverage
      - run: ./scripts/upload-coverage.sh
        env:
          CODECOV_TOKEN: \${{ secrets.CODECOV_TOKEN }}
`
    }
  ]
}
