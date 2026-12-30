import type { CurriculumStep } from '@/types/curriculum'
import { jobOf } from '@/lib/workflow-sim'
import { RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice, inOrder, stepOf, uses } from './cicd-shared'

export const RELEASE_FILE = '.github/workflows/release.yml'

export const IMAGE_STEPS = `      - uses: actions/checkout@v6
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: \${{ github.actor }}
          password: \${{ secrets.GITHUB_TOKEN }}
      - id: meta
        uses: docker/metadata-action@v5
        with:
          images: ghcr.io/\${{ github.repository }}
          tags: |
            type=semver,pattern={{version}}
            type=semver,pattern={{major}}.{{minor}}
      - uses: docker/build-push-action@v6
        with:
          context: .
          push: true
          tags: \${{ steps.meta.outputs.tags }}
          labels: \${{ steps.meta.outputs.labels }}`

export const cicd_4_final: CurriculumStep = {
  id: 'cicd-4-final',
  title: 'CD: Docker 이미지 · 종합: 태그를 push 하면 이미지 릴리스',
  order: 2044,
  category: 'advanced',
  content: {
    mission:
      '`.github/workflows/release.yml` 을 완성하세요. `v1.2.0` 처럼 `v` 로 시작하는 태그를 push 하면 Docker 이미지를 빌드해 GitHub Container Registry(ghcr.io)에 `1.2.0` · `1.2` 태그로 올립니다. 브랜치 push 나 PR 에서는 실행하지 않습니다.',
    theory: `
      ## 태그로 릴리스하기

      **Git 태그는 특정 커밋에 붙이는 이름이고, 보통 버전(\`v1.2.0\`)을 붙여 "이 커밋이 1.2.0 이다" 를 표시합니다.**

      \`\`\`bash
      git tag v1.2.0
      git push origin v1.2.0
      \`\`\`

      main 에 push 할 때마다가 아니라 **태그를 push 했을 때만** 이미지를 만들면, 서버에 올라간 이미지가 어느 버전인지 분명해집니다.

      \`\`\`yaml
      on:
        push:
          tags: ['v*']
      \`\`\`

      \`push\` 에 \`tags\` 만 있으면 브랜치 push 에는 실행되지 않습니다. 반대로 \`branches\` 만 있으면 태그 push 에는 실행되지 않습니다.

      ## GitHub Container Registry (ghcr.io)

      **컨테이너 레지스트리는 이미지를 올려 두고 내려받는 저장소입니다.** ghcr.io 는 GitHub 가 제공하는 레지스트리이고, 이미지 이름은 \`ghcr.io/<계정>/<저장소>\` 입니다. 공개 저장소의 공개 이미지는 무료입니다.

      ## 사용하는 액션

      | 액션 | 하는 일 |
      |---|---|
      | \`docker/login-action\` | ghcr.io 에 로그인. 비밀번호로 \`GITHUB_TOKEN\` 을 씁니다(따로 시크릿을 만들 필요 없음) |
      | \`docker/metadata-action\` | 태그 \`v1.2.0\` 에서 이미지 태그 \`1.2.0\` · \`1.2\` 를 만들어 \`outputs.tags\` 로 내놓음 |
      | \`docker/build-push-action\` | Dockerfile 로 빌드하고 \`push: true\` 면 레지스트리에 올림 |

      - \`type=semver,pattern={{version}}\` 은 \`v1.2.0\` → \`1.2.0\`, \`pattern={{major}}.{{minor}}\` 는 → \`1.2\` 입니다. 서버는 \`1.2\` 를 받아 두면 \`1.2.1\` 이 나왔을 때 같은 이름으로 새 버전을 받습니다.
      - \`tags: |\` 의 \`|\` 는 여러 줄 문자열을 그대로 넣는 YAML 문법입니다.
      - 레지스트리 이미지 이름은 소문자여야 합니다. metadata-action 이 \`images\` 를 소문자로 바꿔 줍니다.

      ## 권한

      \`\`\`yaml
      permissions:
        contents: read
        packages: write    # ghcr.io 에 이미지를 올리는 권한
      \`\`\`
    `,
    objectives: [
      'Git 태그로 릴리스하는 이유와 on.push.tags 설정하기',
      'GITHUB_TOKEN 과 packages: write 로 ghcr.io 에 로그인하기',
      'metadata-action 으로 버전 태그(1.2.0 · 1.2) 만들기',
      'build-push-action 으로 이미지 빌드 · 푸시하기'
    ],
    exercise: `
1. \`on.push.tags: ['v*']\` 로 바꾸세요 (branches · pull_request 는 지웁니다).
2. \`permissions\` 에 \`packages: write\` 를 추가하세요.
3. \`image\` job: checkout → \`docker/login-action@v3\` (\`registry: ghcr.io\`, \`username: \${{ github.actor }}\`, \`password: \${{ secrets.GITHUB_TOKEN }}\`) → \`docker/metadata-action@v5\` (\`id: meta\`) → \`docker/build-push-action@v6\` (\`push: true\`, \`tags: \${{ steps.meta.outputs.tags }}\`).
    `.trim(),
    expectedOutput: 'v1.2.0 태그 push: image 성공 / main push · PR · v 가 아닌 태그: 실행 안 됨',
    localPractice: cicdLocalPractice(`1. 저장소 맨 위에 4-3 의 \`Dockerfile\` (또는 내 프로젝트의 Dockerfile)이 있어야 합니다.
2. 에디터의 \`release.yml\` 을 넣고 main 에 push 합니다 → 이 워크플로는 실행되지 않습니다.
3. 태그를 만들어 push 합니다.

\`\`\`bash
git tag v0.1.0
git push origin v0.1.0
\`\`\`

4. 실행이 끝나면 저장소 첫 화면 오른쪽 **Packages** 에 이미지가 생깁니다. 처음 올린 이미지는 비공개이므로, 공개하려면 패키지 설정 → Change visibility 에서 바꿉니다.
5. Docker 가 있으면 \`docker pull ghcr.io/<계정>/<저장소>:0.1.0\` 으로 받아 볼 수 있습니다 (선택).`),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'release.yml',
      path: RELEASE_FILE,
      language: 'yaml',
      content: `name: Release image

# TODO: v 로 시작하는 태그를 push 했을 때만 실행하세요.
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read
  # TODO: ghcr.io 에 이미지를 올리는 권한을 추가하세요.

jobs:
  image:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      # TODO: ghcr.io 로그인 (GITHUB_TOKEN)
      # TODO: metadata-action (id: meta) 으로 1.2.0 · 1.2 태그 만들기
      - uses: docker/build-push-action@v6
        with:
          context: .
          # TODO: 레지스트리에 올리고, meta 가 만든 태그를 쓰세요.
`
    }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    workflow: {
      kind: 'workflow',
      file: RELEASE_FILE,
      scenarios: [
        { scenario: { name: 'v1.2.0 태그 push', event: 'push', ref: 'refs/tags/v1.2.0' }, expect: { triggered: true, jobs: { image: 'success' } } },
        { scenario: { name: 'main 에 push', event: 'push', ref: 'refs/heads/main' }, expect: { triggered: false } },
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main' }, expect: { triggered: false } },
        { scenario: { name: 'release-3 태그 push', event: 'push', ref: 'refs/tags/release-3' }, expect: { triggered: false } }
      ],
      rules: [
        RUNS_ON_RULE,
        {
          message: 'permissions 에 packages: write 를 적으세요.',
          check: (wf) => {
            const permissions = wf.raw.permissions as Record<string, unknown> | undefined
            return typeof permissions === 'object' && permissions !== null && permissions.packages === 'write'
          }
        },
        {
          message: 'docker/login-action 의 with 에 registry: ghcr.io 와 password: ${{ secrets.GITHUB_TOKEN }} 을 적으세요.',
          check: (wf) => {
            const login = stepOf(jobOf(wf, 'image'), uses('docker/login-action'))
            return login?.with?.registry === 'ghcr.io' && /\$\{\{\s*secrets\.GITHUB_TOKEN\s*\}\}/.test(String(login?.with?.password ?? ''))
          }
        },
        {
          message: 'login → metadata-action(id: meta) → build-push-action 순서로 실행하세요.',
          check: (wf) =>
            inOrder(jobOf(wf, 'image'), [uses('docker/login-action'), uses('docker/metadata-action'), uses('docker/build-push-action')]) &&
            stepOf(jobOf(wf, 'image'), uses('docker/metadata-action'))?.id === 'meta'
        },
        {
          message: 'metadata-action 의 images 를 ghcr.io/${{ github.repository }} 로, tags 에 type=semver 패턴을 적으세요.',
          check: (wf) => {
            const meta = stepOf(jobOf(wf, 'image'), uses('docker/metadata-action'))
            return /^ghcr\.io\//.test(String(meta?.with?.images ?? '')) && /type=semver/.test(String(meta?.with?.tags ?? ''))
          }
        },
        {
          message: 'build-push-action 에 push: true 와 tags: ${{ steps.meta.outputs.tags }} 를 적으세요.',
          check: (wf) => {
            const build = stepOf(jobOf(wf, 'image'), uses('docker/build-push-action'))
            return build?.with?.push === true && /steps\.meta\.outputs\.tags/.test(String(build?.with?.tags ?? ''))
          }
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`on.push` 에 `tags` 만 남기면 브랜치 push 에는 실행되지 않습니다. `- id: meta` 다음 줄의 `uses:` 는 `id` 와 같은 깊이로 씁니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- v1.2.0 태그 push → image 성공
- main 에 push · main 으로 PR · release-3 태그 push → 실행 안 됨`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# .github/workflows/release.yml
name: Release image

on:
  push:
    tags: ['v*']

permissions:
  contents: read
  packages: write

jobs:
  image:
    runs-on: ubuntu-latest
    steps:
${IMAGE_STEPS}
`
    }
  ]
}
