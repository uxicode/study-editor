import type { CurriculumStep } from '@/types/curriculum'
import { jobOf } from '@/lib/workflow-sim'
import { DEPLOY_FILE, ENVIRONMENT_SETUP_PRACTICE, PROTECTED, WORKFLOW_GRADING_NOTE, cicdLocalPractice, needsList, stepOf, uses } from './cicd-shared'
import { TEST_JOB } from './cicd-5-1'
import { PRODUCTION_JOB, STAGING_JOB, STAGING_PRODUCTION_RULES } from './cicd-5-2'
import { IMAGE_STEPS } from './cicd-4-final'

const HEADER = `name: Pipeline

on:
  push:
    branches: [main]
    tags: ['v*']
    paths-ignore:
      - 'docs/**'
      - '**.md'
  pull_request:
    branches: [main]

permissions:
  contents: read

# 같은 ref 의 배포는 차례로 실행하고, 진행 중인 배포는 취소하지 않는다
concurrency:
  group: pipeline-\${{ github.ref }}
  cancel-in-progress: false`

const IMAGE_JOB = `  image:
    needs: test
    if: startsWith(github.ref, 'refs/tags/v')
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
${IMAGE_STEPS}`

const BASE = { protectedEnvironments: PROTECTED }

export const cicd_5_final: CurriculumStep = {
  id: 'cicd-5-final',
  title: 'CD: 환경과 승인 · 종합: 전체 파이프라인',
  order: 2054,
  category: 'advanced',
  content: {
    mission:
      '한 워크플로로 전체 흐름을 만드세요. PR 은 테스트만, main 에 병합되면 staging 에 자동 배포 후 승인을 받아 production 에 배포, `v*` 태그를 push 하면 이미지를 ghcr.io 에 올립니다. 문서만 바뀐 main push 는 실행하지 않고, 진행 중인 배포는 취소하지 않습니다.',
    theory: `
      ## 전체 흐름

      | 이벤트 | test | image | deploy-staging | deploy-production |
      |---|---|---|---|---|
      | PR | ✓ | ⏭ | ⏭ | ⏭ |
      | main push (승인 전) | ✓ | ⏭ | ✓ | ⏸ |
      | main push (승인 후) | ✓ | ⏭ | ✓ | ✓ |
      | \`v1.2.0\` 태그 push | ✓ | ✓ | ⏭ | ⏭ |
      | 문서만 바뀐 main push | 실행 안 됨 | | | |

      ## 이 스텝에서 새로 보는 것

      ### 태그 push 에는 paths 필터가 적용되지 않는다

      \`push\` 에 \`branches\` · \`tags\` · \`paths-ignore\` 를 같이 쓰면, **\`paths-ignore\` 는 브랜치 push 에만 적용**됩니다. 태그 push 는 바뀐 파일과 상관없이 실행됩니다. 문서만 고친 커밋에 태그를 붙여도 이미지가 만들어집니다.

      ### job 단위 permissions

      \`image\` job 만 ghcr.io 에 올리므로 \`packages: write\` 를 **그 job 에만** 줍니다. job 에 \`permissions\` 를 쓰면 워크플로 맨 위 설정을 대신하므로, 필요한 \`contents: read\` 도 다시 적습니다.

      \`\`\`yaml
      image:
        permissions:
          contents: read
          packages: write
      \`\`\`

      ### 배포는 취소하지 않는다

      \`cancel-in-progress: true\` 면 배포 중에 새 커밋이 들어왔을 때 진행 중인 배포가 중간에 끊깁니다. 서버가 반쯤 바뀐 상태가 될 수 있으므로 배포 워크플로는 \`false\` 로 두고, 같은 그룹의 다음 실행이 앞 실행이 끝날 때까지 기다리게 합니다.

      그룹에서 대기할 수 있는 실행은 하나뿐입니다. 대기 중에 또 새 실행이 오면 **대기 중이던 실행이 취소**되고 가장 새 것만 남습니다.

      ## 실제 GitHub 와 비교해 보기

      이 스텝의 정답을 내 저장소에서 돌려 보면 Actions 화면의 각 job 상태가 위 표와 같아야 합니다. 다르면 이 앱의 시뮬레이션이 틀린 것이니 알려 주세요.
    `,
    objectives: [
      'PR · main push · 태그 push 마다 다른 job 이 실행되는 파이프라인 만들기',
      '태그 push 에는 paths 필터가 적용되지 않는다는 것 설명하기',
      'job 단위 permissions 가 맨 위 설정을 대신한다는 것 설명하기',
      '배포 워크플로에서 cancel-in-progress 를 false 로 두는 이유 설명하기'
    ],
    exercise: `
1. \`on.push\` 에 \`branches: [main]\`, \`tags: ['v*']\`, \`paths-ignore\` (\`docs/**\`, \`**.md\`) 를 적으세요.
2. 맨 위에 \`concurrency\` (\`group: pipeline-\${{ github.ref }}\`, \`cancel-in-progress: false\`).
3. \`image\` job: \`needs: test\`, \`if: startsWith(github.ref, 'refs/tags/v')\`, job 단위 \`permissions\` (\`contents: read\`, \`packages: write\`), 4-final 의 단계.
4. \`deploy-staging\` · \`deploy-production\`: 5-2 와 같습니다.
    `.trim(),
    expectedOutput: 'PR: test 만 / main push: staging 성공 · production ⏸ → 승인 후 성공 / 태그: image 성공 / 문서만 바뀐 main push: 실행 안 됨',
    localPractice: cicdLocalPractice(`${ENVIRONMENT_SETUP_PRACTICE}
5. 에디터의 \`deploy.yml\` 을 넣고, PR → 병합(main push) → 승인 → 태그 push 순서로 해 보면서 job 상태를 위 표와 비교합니다.

\`\`\`bash
git tag v0.2.0
git push origin v0.2.0
\`\`\``),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'deploy.yml',
      path: DEPLOY_FILE,
      language: 'yaml',
      content: `name: Pipeline

# TODO: main push · v* 태그 push · main 으로 PR 에서 실행하고, 문서만 바뀐 브랜치 push 는 건너뛰세요.
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read

# TODO: concurrency — 같은 ref 끼리 차례로, 진행 중인 배포는 취소하지 않음

jobs:
${TEST_JOB}

  # TODO: image — test 후, v 태그일 때만, job 단위 permissions(contents: read, packages: write), 4-final 의 단계

${STAGING_JOB}

${PRODUCTION_JOB}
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
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main', changedFiles: ['src/app.ts'], ...BASE }, expect: { jobs: { test: 'success', image: 'skipped', 'deploy-staging': 'skipped', 'deploy-production': 'skipped' } } },
        { scenario: { name: 'main 에 push (승인 전)', event: 'push', ref: 'refs/heads/main', changedFiles: ['src/app.ts'], ...BASE }, expect: { jobs: { test: 'success', image: 'skipped', 'deploy-staging': 'success', 'deploy-production': 'waiting' } } },
        { scenario: { name: 'main 에 push (승인함)', event: 'push', ref: 'refs/heads/main', changedFiles: ['src/app.ts'], ...BASE, approved: ['production'] }, expect: { jobs: { 'deploy-staging': 'success', 'deploy-production': 'success' } } },
        { scenario: { name: 'v1.2.0 태그 push', event: 'push', ref: 'refs/tags/v1.2.0', changedFiles: ['README.md'], ...BASE }, expect: { triggered: true, jobs: { test: 'success', image: 'success', 'deploy-staging': 'skipped', 'deploy-production': 'skipped' } } },
        { scenario: { name: '문서만 바뀐 main push', event: 'push', ref: 'refs/heads/main', changedFiles: ['docs/release-note.md'], ...BASE }, expect: { triggered: false } },
        { scenario: { name: '태그 push 했는데 test 실패', event: 'push', ref: 'refs/tags/v1.2.0', ...BASE, failJobs: ['test'] }, expect: { jobs: { test: 'failure', image: 'skipped' } } }
      ],
      rules: [
        ...STAGING_PRODUCTION_RULES,
        {
          message: '맨 위 concurrency 에 group 과 cancel-in-progress: false 를 적으세요 (진행 중인 배포를 끊지 않음).',
          check: (wf) => {
            const concurrency = wf.raw.concurrency as Record<string, unknown> | undefined
            return typeof concurrency === 'object' && concurrency !== null && Boolean(concurrency.group) && concurrency['cancel-in-progress'] === false
          }
        },
        {
          message: 'image job 에만 permissions 로 contents: read 와 packages: write 를 주세요 (맨 위는 contents: read 그대로).',
          check: (wf) => {
            const top = wf.raw.permissions as Record<string, unknown> | undefined
            const job = jobOf(wf, 'image').permissions as Record<string, unknown> | undefined
            return top?.packages === undefined && job?.packages === 'write' && job?.contents === 'read'
          }
        },
        {
          message: 'image job 은 test 후에 실행하고, login-action → metadata-action → build-push-action(push: true) 을 실행하세요.',
          check: (wf) => {
            const job = jobOf(wf, 'image')
            return needsList(job).includes('test') && Boolean(stepOf(job, uses('docker/login-action'))) && Boolean(stepOf(job, uses('docker/metadata-action'))) && stepOf(job, uses('docker/build-push-action'))?.with?.push === true
          }
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`tags` · `paths-ignore` 는 `on.push` 아래 `branches` 와 같은 깊이에 씁니다. image job 의 조건은 `startsWith(github.ref, \'refs/tags/v\')` 입니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오 (production 에 승인자가 설정된 저장소):
- main 으로 PR → test 만 성공, 나머지 건너뜀
- main 에 push → staging 성공, production ⏸ (승인하면 성공), image 건너뜀
- v1.2.0 태그 push (README 만 바뀌어도) → image 성공, 배포 건너뜀
- 문서만 바뀐 main push → 실행 안 됨
- 태그 push 했는데 test 실패 → image 건너뜀`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# .github/workflows/deploy.yml
${HEADER}

jobs:
${TEST_JOB}

${IMAGE_JOB}

${STAGING_JOB}

${PRODUCTION_JOB}
`
    }
  ]
}
