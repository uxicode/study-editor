import type { CurriculumStep, WorkflowRule } from '@/types/curriculum'
import { jobOf, type ParsedWorkflow } from '@/lib/workflow-sim'
import { RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice, inOrder, needsList, nodeSetupRules, runs, stepOf, uses } from './cicd-shared'

export const PAGES_FILE = '.github/workflows/pages.yml'

export const PAGES_SETUP_PRACTICE = `1. 저장소 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 바꿉니다 (처음 한 번).
2. 에디터의 \`pages.yml\` 을 \`.github/workflows/pages.yml\` 로 넣고 main 에 push 합니다.
3. Actions 탭에서 \`build\` → \`deploy\` 가 끝나면 \`deploy\` job 옆에 주소(\`https://<계정>.github.io/<저장소>/\`)가 나옵니다.`

function environmentOf(wf: ParsedWorkflow, id: string): { name?: string; url?: string } {
  const environment = jobOf(wf, id).environment
  if (typeof environment === 'string') return { name: environment }
  return environment && typeof environment === 'object' ? environment : {}
}

/** Pages 배포에 필요한 권한 · 단계 규칙 (3-1 · 3-final 공용) */
export const PAGES_RULES: WorkflowRule[] = [
  RUNS_ON_RULE,
  {
    message: '워크플로 맨 위 permissions 에 pages: write 와 id-token: write 를 적으세요 (contents: read 도 함께).',
    check: (wf) => {
      const permissions = wf.raw.permissions as Record<string, unknown> | undefined
      return typeof permissions === 'object' && permissions !== null && permissions.pages === 'write' && permissions['id-token'] === 'write'
    }
  },
  ...nodeSetupRules('build'),
  {
    message: 'build job 에서 npm run build 다음에 actions/configure-pages 와 actions/upload-pages-artifact 를 차례로 실행하세요.',
    check: (wf) =>
      inOrder(jobOf(wf, 'build'), [runs('npm run build'), uses('actions/upload-pages-artifact')]) &&
      Boolean(stepOf(jobOf(wf, 'build'), uses('actions/configure-pages')))
  },
  {
    message: 'upload-pages-artifact 의 with.path 에 빌드 결과 폴더 dist 를 적으세요.',
    check: (wf) => String(stepOf(jobOf(wf, 'build'), uses('actions/upload-pages-artifact'))?.with?.path ?? '').replace(/^\.\/|\/+$/g, '') === 'dist'
  },
  {
    message: 'deploy job 에 needs: build 를 적으세요.',
    check: (wf) => needsList(jobOf(wf, 'deploy')).includes('build')
  },
  {
    message: 'deploy job 에 environment 이름 github-pages 를 적으세요.',
    check: (wf) => environmentOf(wf, 'deploy').name === 'github-pages'
  },
  {
    message: 'deploy job 에서 actions/deploy-pages 를 실행하세요 (id: deployment).',
    check: (wf) => stepOf(jobOf(wf, 'deploy'), uses('actions/deploy-pages'))?.id === 'deployment'
  },
  {
    message: 'deploy 의 environment.url 에 ${{ steps.deployment.outputs.page_url }} 를 적으세요.',
    check: (wf) => /steps\.deployment\.outputs\.page_url/.test(String(environmentOf(wf, 'deploy').url ?? ''))
  }
]

export const PAGES_BUILD_STEPS = `      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v4
        with:
          path: dist`

export const PAGES_DEPLOY_JOB = `  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4`

export const cicd_3_1: CurriculumStep = {
  id: 'cicd-3-1',
  title: 'CD: GitHub Pages · 배포 워크플로',
  order: 2031,
  category: 'advanced',
  content: {
    mission:
      '`.github/workflows/pages.yml` 에 프런트(Vite) 를 GitHub Pages 로 배포하는 워크플로를 작성하세요. main 에 push 하면 `build` job 이 빌드해서 올리고, `deploy` job 이 Pages 에 배포합니다.',
    theory: `
      ## CD 란

      **CD(Continuous Delivery / Deployment, 지속적 배포)는 검사를 통과한 코드를 자동으로 서버나 사용자에게 내보내는 것입니다.** 이 묶음에서는 main 에 push 하면 사이트가 자동으로 갱신되게 합니다.

      ## GitHub Pages

      **GitHub Pages 는 저장소의 정적 파일(HTML · JS · CSS)을 \`https://<계정>.github.io/<저장소>/\` 주소로 무료 호스팅하는 기능입니다.** 서버 코드(Fastify 등)는 실행할 수 없고, \`vite build\` 결과 같은 정적 파일만 올립니다.

      ## 배포 흐름 (액션 3개)

      | 단계 | 액션 | 하는 일 |
      |---|---|---|
      | 1 | \`actions/configure-pages\` | Pages 설정을 읽어 배포 준비 |
      | 2 | \`actions/upload-pages-artifact\` | 빌드 결과 폴더(\`dist\`)를 Pages 전용 아티팩트로 올림 |
      | 3 | \`actions/deploy-pages\` | 올린 아티팩트를 Pages 에 배포 |

      1 · 2 는 \`build\` job, 3 은 \`deploy\` job 에서 실행합니다.

      \`\`\`yaml
      deploy:
        needs: build
        runs-on: ubuntu-latest
        environment:
          name: github-pages
          url: \${{ steps.deployment.outputs.page_url }}
        steps:
          - id: deployment
            uses: actions/deploy-pages@v4
      \`\`\`

      - \`id: deployment\` 는 단계에 붙인 이름입니다. \`steps.deployment.outputs.page_url\` 로 그 단계가 내놓은 값(배포된 주소)을 꺼냅니다.
      - \`environment\` 는 "어디에 배포하는지" 입니다. \`github-pages\` 환경은 Pages 를 켜면 자동으로 생기고, Actions 화면 · 저장소 첫 화면 오른쪽 **Deployments** 에 \`url\` 이 표시됩니다. environment 는 묶음 5 에서 자세히 다룹니다.

      ## 권한

      \`\`\`yaml
      permissions:
        contents: read     # 코드 읽기
        pages: write       # Pages 에 배포
        id-token: write    # deploy-pages 가 "이 저장소의 워크플로가 맞다" 는 증명 토큰(OIDC)을 받는 데 필요
      \`\`\`

      둘 중 하나라도 빠지면 \`deploy-pages\` 단계가 권한 오류로 실패합니다.

      ## 동시 배포 막기

      \`\`\`yaml
      concurrency:
        group: pages
        cancel-in-progress: false
      \`\`\`

      배포 중에 새 push 가 오면 **취소하지 않고 기다렸다가** 다음 배포를 합니다. 배포를 중간에 끊으면 사이트가 반쯤 바뀐 상태가 될 수 있기 때문입니다.
    `,
    objectives: [
      'GitHub Pages 가 정적 파일만 호스팅한다는 것 설명하기',
      'configure-pages → upload-pages-artifact → deploy-pages 흐름 작성하기',
      'pages: write · id-token: write 권한이 필요한 이유 설명하기',
      'environment 의 name · url 과 steps.<id>.outputs 쓰기'
    ],
    exercise: `
1. \`on\`: main 에 push, 그리고 \`workflow_dispatch\`.
2. 맨 위 \`permissions\`: \`contents: read\`, \`pages: write\`, \`id-token: write\`. \`concurrency\`: \`group: pages\`, \`cancel-in-progress: false\`.
3. \`build\` job: checkout → setup-node → \`npm ci\` → \`npm run build\` → \`actions/configure-pages@v5\` → \`actions/upload-pages-artifact@v4\` (\`path: dist\`).
4. \`deploy\` job: \`needs: build\`, \`environment\` (\`name: github-pages\`, \`url\`), \`actions/deploy-pages@v4\` (\`id: deployment\`).
    `.trim(),
    expectedOutput: 'main push · 수동 실행: build → deploy 성공 / PR: 실행 안 됨',
    localPractice: cicdLocalPractice(PAGES_SETUP_PRACTICE, '아직 base 경로를 설정하지 않아서 화면이 하얗게 나올 수 있습니다. 다음 스텝에서 고칩니다.'),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'pages.yml',
      path: PAGES_FILE,
      language: 'yaml',
      content: `name: Deploy Pages

# TODO: main 에 push 할 때와 수동 실행(workflow_dispatch)에서 실행하세요.

# TODO: permissions — contents: read, pages: write, id-token: write
# TODO: concurrency — group: pages, cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
      # TODO: configure-pages 와 upload-pages-artifact(path: dist)

  # TODO: deploy job — needs build, environment github-pages, deploy-pages(id: deployment)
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
        { scenario: { name: 'main 에 push', event: 'push', ref: 'refs/heads/main' }, expect: { triggered: true, jobs: { build: 'success', deploy: 'success' } } },
        { scenario: { name: '수동 실행', event: 'workflow_dispatch', ref: 'refs/heads/main' }, expect: { triggered: true, jobs: { build: 'success', deploy: 'success' } } },
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main' }, expect: { triggered: false } },
        { scenario: { name: 'build 실패', event: 'push', ref: 'refs/heads/main', failJobs: ['build'] }, expect: { jobs: { build: 'failure', deploy: 'skipped' } } }
      ],
      rules: [
        ...PAGES_RULES,
        {
          message: '맨 위 concurrency 에 group: pages 와 cancel-in-progress: false 를 적으세요 (배포 중에 취소하지 않음).',
          check: (wf) => {
            const concurrency = wf.raw.concurrency as Record<string, unknown> | undefined
            return typeof concurrency === 'object' && concurrency !== null && Boolean(concurrency.group) && concurrency['cancel-in-progress'] === false
          }
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`environment` 는 deploy job 안에 `runs-on` 과 같은 깊이로 쓰고, 그 아래에 `name` 과 `url` 을 둡니다. `- id: deployment` 다음 줄의 `uses:` 는 `id` 와 같은 깊이입니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- main 에 push · 수동 실행 → build → deploy 성공 (github-pages 환경은 승인 없이 바로 배포)
- main 으로 PR → 실행 안 됨
- build 실패 → deploy 건너뜀`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# .github/workflows/pages.yml
name: Deploy Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
${PAGES_BUILD_STEPS}

${PAGES_DEPLOY_JOB}
`
    }
  ]
}
