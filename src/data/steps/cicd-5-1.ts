import type { CurriculumStep } from '@/types/curriculum'
import { jobOf } from '@/lib/workflow-sim'
import { DEPLOY_FILE, ENVIRONMENT_SETUP_PRACTICE, PROTECTED, RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice, environmentOf, needsList, runs, stepOf } from './cicd-shared'

export const TEST_JOB = `  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test`

export const MAIN_PUSH_IF = "    if: github.event_name == 'push' && github.ref == 'refs/heads/main'"

export const cicd_5_1: CurriculumStep = {
  id: 'cicd-5-1',
  title: 'CD: 환경과 승인 · environment 와 배포 승인',
  order: 2051,
  category: 'advanced',
  content: {
    mission:
      '`deploy-production` job 이 `production` 환경으로 배포하게 하세요. 환경 이름과 서비스 주소(`https://api.example.com`)를 적으면, production 에 승인자가 설정된 저장소에서는 누군가 승인할 때까지 이 job 이 대기합니다.',
    theory: `
      ## environment

      **environment(환경)는 배포 대상(staging · production 등)을 GitHub 에 등록해 두고, 그 대상으로 배포하는 job 에 규칙과 시크릿을 붙이는 기능입니다.** Settings → Environments 에서 만듭니다.

      \`\`\`yaml
      deploy-production:
        needs: test
        runs-on: ubuntu-latest
        environment:
          name: production
          url: https://api.example.com
        steps:
          - run: ./scripts/deploy.sh production
      \`\`\`

      - \`name\`: 환경 이름. 아직 만들지 않은 이름을 쓰면 실행할 때 자동으로 만들어집니다(규칙 없음).
      - \`url\`: 배포된 주소. Actions 화면과 저장소의 **Deployments** 에 링크로 표시됩니다.
      - \`environment: production\` 처럼 이름만 써도 되지만, \`url\` 을 적으려면 객체 형태로 씁니다.

      ## 환경에 거는 규칙 (deployment protection rules)

      | 규칙 | 뜻 |
      |---|---|
      | **Required reviewers** | 지정한 사람이 승인해야 job 이 시작됨 (최대 6명 중 1명) |
      | **Wait timer** | 지정한 시간(분)이 지나야 시작 |
      | **Deployment branches and tags** | 이 브랜치 · 태그에서만 배포 가능 (예: main 만) |

      ## 승인 대기

      **Required reviewers 가 설정된 환경의 job 은 "Waiting" 상태로 멈추고, 승인자가 Review deployments → Approve 를 누르면 시작합니다.** 승인 전에는 러너를 쓰지 않으므로 사용 시간도 들지 않습니다. 30일 안에 승인하지 않으면 실패로 끝납니다.

      규칙이 없는 환경(staging 등)은 기다리지 않고 바로 실행됩니다.

      ## 이 앱의 시나리오

      묶음 5 의 모든 시나리오는 "production 에 Required reviewers 가 설정된 저장소" 를 가정합니다. 결과 창에서 승인 대기는 ⏸ 로 표시됩니다.

      배포 명령 \`./scripts/deploy.sh <환경>\` 은 실제 서버 대신 쓰는 자리표시입니다.
    `,
    objectives: [
      'environment 의 name · url 쓰기',
      'Required reviewers · Wait timer · Deployment branches 규칙 설명하기',
      '승인 대기 중인 job 이 러너를 쓰지 않는다는 것 설명하기',
      '규칙 없는 환경은 바로 실행된다는 것 설명하기'
    ],
    exercise: `
1. \`deploy-production\` job 에 \`environment\` 를 객체 형태로 적으세요: \`name: production\`, \`url: https://api.example.com\`.
2. \`deploy-production\` 은 \`needs: test\` 이고 main 에 push 했을 때만 실행됩니다(이미 적혀 있음).
    `.trim(),
    expectedOutput: 'main push: 승인 전 ⏸ 승인 대기 → 승인 후 성공 / PR: 건너뜀',
    localPractice: cicdLocalPractice(`${ENVIRONMENT_SETUP_PRACTICE}
5. 에디터의 \`deploy.yml\` 을 넣고 main 에 push 하면 \`deploy-production\` 이 노란 대기 상태가 됩니다.
6. 실행 화면 위쪽 **Review deployments** → production 체크 → **Approve and deploy** 를 누르면 시작됩니다.`, '비공개 저장소는 무료 플랜에서 Required reviewers 를 쓸 수 없습니다.'),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'deploy.yml',
      path: DEPLOY_FILE,
      language: 'yaml',
      content: `name: Deploy

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read

jobs:
${TEST_JOB}

  deploy-production:
    needs: test
${MAIN_PUSH_IF}
    runs-on: ubuntu-latest
    # TODO: production 환경(name)과 서비스 주소(url: https://api.example.com)를 적으세요.
    steps:
      - uses: actions/checkout@v6
      - run: ./scripts/deploy.sh production
`
    }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    workflow: {
      kind: 'workflow',
      file: DEPLOY_FILE,
      scenarios: [
        { scenario: { name: 'main 에 push (승인 전)', event: 'push', ref: 'refs/heads/main', protectedEnvironments: PROTECTED }, expect: { jobs: { test: 'success', 'deploy-production': 'waiting' } } },
        { scenario: { name: 'main 에 push (승인함)', event: 'push', ref: 'refs/heads/main', protectedEnvironments: PROTECTED, approved: ['production'] }, expect: { jobs: { test: 'success', 'deploy-production': 'success' } } },
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main', protectedEnvironments: PROTECTED }, expect: { jobs: { test: 'success', 'deploy-production': 'skipped' } } },
        { scenario: { name: 'test 실패', event: 'push', ref: 'refs/heads/main', protectedEnvironments: PROTECTED, failJobs: ['test'] }, expect: { jobs: { test: 'failure', 'deploy-production': 'skipped' } } }
      ],
      rules: [
        RUNS_ON_RULE,
        {
          message: 'deploy-production 의 environment 를 객체 형태로 쓰고 url 을 적으세요 (name: production, url: https://api.example.com).',
          check: (wf) => /^https:\/\//.test(String(environmentOf(wf, 'deploy-production').url ?? ''))
        },
        {
          message: 'deploy-production 은 test 가 끝난 뒤에 실행해야 합니다 (needs: test).',
          check: (wf) => needsList(jobOf(wf, 'deploy-production')).includes('test')
        },
        {
          message: 'deploy-production 에서 ./scripts/deploy.sh production 을 실행하세요.',
          check: (wf) => Boolean(stepOf(jobOf(wf, 'deploy-production'), runs('./scripts/deploy.sh')))
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`environment:` 는 job 안에 `runs-on` 과 같은 깊이로 쓰고, 그 아래 한 칸 더 들여서 `name` 과 `url` 을 적습니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오 (production 에 승인자가 설정된 저장소):
- main 에 push, 승인 전 → deploy-production ⏸ 승인 대기
- main 에 push, 승인함 → deploy-production 성공
- main 으로 PR · test 실패 → deploy-production 건너뜀`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read

jobs:
${TEST_JOB}

  deploy-production:
    needs: test
${MAIN_PUSH_IF}
    runs-on: ubuntu-latest
    environment:
      name: production
      url: https://api.example.com
    steps:
      - uses: actions/checkout@v6
      - run: ./scripts/deploy.sh production
`
    }
  ]
}
