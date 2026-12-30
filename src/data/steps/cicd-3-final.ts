import type { CurriculumStep } from '@/types/curriculum'
import { jobOf } from '@/lib/workflow-sim'
import { WORKFLOW_GRADING_NOTE, cicdLocalPractice, needsList, runs, stepOf } from './cicd-shared'
import { PAGES_BUILD_STEPS, PAGES_DEPLOY_JOB, PAGES_FILE, PAGES_RULES, PAGES_SETUP_PRACTICE } from './cicd-3-1'

const HEADER = `name: Pages

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages-\${{ github.ref }}
  cancel-in-progress: false`

const TEST_JOB = `  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test`

const BUILD_JOB = `  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
${PAGES_BUILD_STEPS}`

const DEPLOY_IF = "    if: github.event_name == 'push' && github.ref == 'refs/heads/main'"

export const cicd_3_final: CurriculumStep = {
  id: 'cicd-3-final',
  title: 'CD: GitHub Pages · 종합: 검사를 통과하면 배포',
  order: 2033,
  category: 'advanced',
  content: {
    mission:
      'CI 와 배포를 한 워크플로로 합치세요. PR 과 main push 모두 `test` → `build` 를 실행하지만, `deploy` 는 **main 에 push 했고 앞 job 이 모두 성공했을 때만** 실행합니다.',
    theory: `
      ## 검사와 배포를 한 워크플로에

      \`\`\`
      test ──▶ build ──▶ deploy (main push 일 때만)
      \`\`\`

      - PR: test · build 로 "배포해도 되는 코드인지" 확인만 하고 deploy 는 건너뜁니다.
      - main push: 같은 검사를 통과하면 바로 배포합니다.

      배포 job 의 조건은 묶음 2 의 \`if\` 와 같습니다.

      \`\`\`yaml
      deploy:
        needs: build
        if: github.event_name == 'push' && github.ref == 'refs/heads/main'
      \`\`\`

      상태 함수가 없으므로 \`success() &&\` 가 앞에 붙은 것과 같습니다. test 가 실패하면 build 가 건너뛰어지고, deploy 도 건너뜁니다.

      ## github-pages 환경의 브랜치 제한

      Pages 를 켜면 생기는 \`github-pages\` 환경에는 기본으로 **"기본 브랜치(main)에서만 배포 가능"** 규칙이 있습니다(Settings → Environments → github-pages → Deployment branches). \`if\` 를 빠뜨려 PR 에서 deploy 가 실행돼도 GitHub 가 거부합니다. 그래도 \`if\` 를 적어 두면 실패(✗) 대신 건너뜀(⏭)으로 보여서 PR 화면이 깔끔합니다.

      ## concurrency 그룹을 ref 별로

      \`group: pages-\${{ github.ref }}\` 로 두면 PR 마다 그룹이 달라서, 여러 PR 의 검사가 서로 기다리지 않습니다. main push 끼리는 같은 그룹이라 배포가 차례로 실행됩니다.
    `,
    objectives: [
      '검사(test · build)와 배포(deploy)를 needs 로 잇기',
      'PR 에서는 배포를 건너뛰고 main push 에서만 배포하기',
      'github-pages 환경의 기본 브랜치 제한 설명하기',
      'concurrency 그룹을 ref 별로 나누는 이유 설명하기'
    ],
    exercise: `
1. \`build\` job 에 \`needs: test\` 를 적으세요.
2. \`deploy\` job 에 \`needs: build\` 와 \`if: github.event_name == 'push' && github.ref == 'refs/heads/main'\` 를 적으세요.
3. 나머지(권한 · Pages 액션)는 3-1 과 같습니다.
    `.trim(),
    expectedOutput: 'PR: test · build 성공, deploy 건너뜀 / main push: deploy 성공 / test 실패: deploy 건너뜀',
    localPractice: cicdLocalPractice(`${PAGES_SETUP_PRACTICE}
4. PR 을 열면 \`deploy\` 가 회색(건너뜀)으로 나오고, 병합하면 배포됩니다.`),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'pages.yml',
      path: PAGES_FILE,
      language: 'yaml',
      content: `${HEADER}

jobs:
${TEST_JOB}

  build:
    # TODO: test 가 성공한 뒤에 실행하세요.
    runs-on: ubuntu-latest
    steps:
${PAGES_BUILD_STEPS}

  deploy:
    # TODO: build 가 끝난 뒤, main 에 push 했을 때만 실행하세요.
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
`
    }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    workflow: {
      kind: 'workflow',
      file: PAGES_FILE,
      scenarios: [
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main' }, expect: { jobs: { test: 'success', build: 'success', deploy: 'skipped' } } },
        { scenario: { name: 'main 에 push', event: 'push', ref: 'refs/heads/main' }, expect: { jobs: { test: 'success', build: 'success', deploy: 'success' } } },
        { scenario: { name: 'main 에 push 했는데 test 실패', event: 'push', ref: 'refs/heads/main', failJobs: ['test'] }, expect: { jobs: { test: 'failure', build: 'skipped', deploy: 'skipped' } } },
        { scenario: { name: 'main 에 push 했는데 build 실패', event: 'push', ref: 'refs/heads/main', failJobs: ['build'] }, expect: { jobs: { build: 'failure', deploy: 'skipped' } } }
      ],
      rules: [
        ...PAGES_RULES,
        {
          message: 'build job 에 needs: test 를 적으세요.',
          check: (wf) => needsList(jobOf(wf, 'build')).includes('test')
        },
        {
          message: 'test job 에서 npm test 를 실행하세요.',
          check: (wf) => Boolean(stepOf(jobOf(wf, 'test'), runs('npm test')))
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`if` 는 deploy job 안에 `needs` 와 같은 깊이로 씁니다. PR 의 `github.ref` 는 `refs/pull/<번호>/merge` 라서 `refs/heads/main` 과 같지 않습니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- main 으로 PR → test · build 성공, deploy 건너뜀
- main 에 push → deploy 성공
- test 실패 · build 실패 → deploy 건너뜀`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# .github/workflows/pages.yml
${HEADER}

jobs:
${TEST_JOB}

${BUILD_JOB}

${PAGES_DEPLOY_JOB.replace('    needs: build\n', `    needs: build\n${DEPLOY_IF}\n`)}
`
    }
  ]
}
