import type { CurriculumStep } from '@/types/curriculum'
import { jobOf } from '@/lib/workflow-sim'
import { CI_FILE, RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice, needsList, runs, stepOf, uses } from './cicd-shared'

function artifactPath(value: unknown): string {
  return String(value ?? '').trim().replace(/\/+$/, '')
}

export const cicd_1_4: CurriculumStep = {
  id: 'cicd-1-4',
  title: 'CI 기초 · 캐시와 아티팩트',
  order: 2014,
  category: 'advanced',
  content: {
    mission:
      '`build` job 에서 npm 캐시를 켜고, 빌드 결과(`dist` 폴더)를 아티팩트로 올리세요. `deploy-preview` job 은 그 아티팩트를 내려받아 `ls dist` 로 확인합니다.',
    theory: `
      ## 캐시

      **캐시는 이전 실행에서 받아 둔 파일을 저장해 두었다가 다음 실행에서 다시 쓰는 기능입니다.**

      \`npm ci\` 는 매번 인터넷에서 패키지를 내려받습니다. \`setup-node\` 에 \`cache: npm\` 을 적으면 npm 이 내려받은 파일(\`~/.npm\`)을 저장해 두고, 다음 실행에서 꺼내 씁니다.

      \`\`\`yaml
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm        # package-lock.json 이 같으면 저장해 둔 파일을 쓴다
      \`\`\`

      - 캐시를 찾는 기준(키)은 \`package-lock.json\` 의 내용입니다. lock 파일이 바뀌면 새로 내려받고 다시 저장합니다.
      - 캐시는 속도만 바꿉니다. 캐시가 없어도 결과는 같아야 합니다.

      ## 아티팩트

      **아티팩트는 job 이 만든 파일을 GitHub 에 올려 두고, 다른 job 이나 사람이 내려받게 하는 기능입니다.**

      job 은 각자 다른 러너에서 돌기 때문에, \`build\` 가 만든 \`dist\` 폴더는 다음 job 에 없습니다. 아티팩트로 넘겨야 합니다.

      \`\`\`yaml
      build:
        steps:
          # ... npm run build
          - uses: actions/upload-artifact@v4
            with:
              name: dist        # 아티팩트 이름
              path: dist        # 올릴 폴더

      deploy-preview:
        needs: build            # build 가 끝난 뒤에 실행해야 아티팩트가 있다
        steps:
          - uses: actions/download-artifact@v4
            with:
              name: dist        # 올릴 때와 같은 이름
              path: dist        # 내려받을 위치
      \`\`\`

      | | 캐시 | 아티팩트 |
      |---|---|---|
      | 목적 | 다음 **실행**을 빠르게 | 같은 실행의 다음 **job** · 사람에게 파일 전달 |
      | 예 | npm 패키지 | 빌드 결과, 테스트 리포트 |
      | 확인 | 로그에 \`Cache restored\` | 실행 화면 아래 **Artifacts** 에서 내려받기 |

      ## 순서가 중요하다

      \`download-artifact\` 를 쓰는 job 에 \`needs: build\` 가 없으면 두 job 이 동시에 시작해서, 아직 올라오지 않은 아티팩트를 찾다가 실패합니다.
    `,
    objectives: [
      'setup-node 의 cache: npm 이 무엇을 저장하고 언제 새로 받는지 설명하기',
      '캐시와 아티팩트의 차이 설명하기',
      'upload-artifact · download-artifact 로 job 사이에 파일 넘기기',
      '아티팩트를 받는 job 에 needs 가 필요한 이유 설명하기'
    ],
    exercise: `
1. \`build\` job 의 \`setup-node\` 에 \`cache: npm\` 을 추가하세요.
2. \`npm run build\` 다음에 \`actions/upload-artifact@v4\` 로 \`dist\` 폴더를 \`dist\` 라는 이름으로 올리세요.
3. \`deploy-preview\` job 에 \`needs: build\` 를 적고, \`actions/download-artifact@v4\` 로 \`dist\` 를 받은 뒤 \`ls dist\` 를 실행하세요.
    `.trim(),
    expectedOutput: 'build · deploy-preview 성공, build 실패 시 deploy-preview 건너뜀',
    localPractice: cicdLocalPractice(`1. 에디터의 \`ci.yml\` 로 바꾸고 push 합니다.
2. \`build\` job 로그의 \`Setup Node\` 단계를 엽니다. 첫 실행은 \`Cache not found\`, 두 번째 실행부터 \`Cache restored\` 가 나옵니다.
3. 실행 화면 맨 아래 **Artifacts** 에 \`dist\` 가 있고, 눌러서 zip 으로 내려받을 수 있습니다.
4. \`deploy-preview\` 로그의 \`ls dist\` 에서 \`index.html\` 등이 보이는지 확인합니다.`),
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

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          # TODO: npm 캐시를 켜세요.
      - run: npm ci
      - run: npm run build
      # TODO: dist 폴더를 dist 라는 이름의 아티팩트로 올리세요.

  deploy-preview:
    # TODO: build 가 끝난 뒤에 실행하세요.
    runs-on: ubuntu-latest
    steps:
      # TODO: dist 아티팩트를 dist 폴더로 내려받으세요.
      - run: ls dist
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
        { scenario: { name: 'main 에 push', event: 'push', ref: 'refs/heads/main' }, expect: { jobs: { build: 'success', 'deploy-preview': 'success' } } },
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main' }, expect: { jobs: { build: 'success', 'deploy-preview': 'success' } } },
        { scenario: { name: 'build 실패', event: 'push', ref: 'refs/heads/main', failJobs: ['build'] }, expect: { jobs: { build: 'failure', 'deploy-preview': 'skipped' } } }
      ],
      rules: [
        RUNS_ON_RULE,
        {
          message: 'build job 의 setup-node 에 cache: npm 을 적으세요.',
          check: (wf) => stepOf(jobOf(wf, 'build'), uses('actions/setup-node'))?.with?.cache === 'npm'
        },
        {
          message: 'build job 에서 npm run build 다음에 actions/upload-artifact 로 dist 폴더(path: dist)를 올리세요.',
          check: (wf) => {
            const job = jobOf(wf, 'build')
            const upload = stepOf(job, uses('actions/upload-artifact'))
            const buildIndex = (job.steps ?? []).findIndex(runs('npm run build'))
            const uploadIndex = upload ? (job.steps ?? []).indexOf(upload) : -1
            return Boolean(upload) && artifactPath(upload?.with?.path) === 'dist' && buildIndex >= 0 && uploadIndex > buildIndex
          }
        },
        {
          message: 'deploy-preview job 에 needs: build 를 적으세요. 없으면 아티팩트가 올라오기 전에 시작합니다.',
          check: (wf) => needsList(jobOf(wf, 'deploy-preview')).includes('build')
        },
        {
          message: 'deploy-preview job 에서 ls dist 전에 actions/download-artifact 로 dist 아티팩트를 받으세요.',
          check: (wf) => {
            const job = jobOf(wf, 'deploy-preview')
            const download = stepOf(job, uses('actions/download-artifact'))
            const steps = job.steps ?? []
            return Boolean(download) && steps.indexOf(download!) < steps.findIndex(runs('ls dist'))
          }
        },
        {
          message: 'upload-artifact 와 download-artifact 의 name 이 같아야 합니다.',
          check: (wf) => {
            const upload = stepOf(jobOf(wf, 'build'), uses('actions/upload-artifact'))
            const download = stepOf(jobOf(wf, 'deploy-preview'), uses('actions/download-artifact'))
            if (!upload || !download) return true
            return String(upload.with?.name ?? 'artifact') === String(download.with?.name ?? upload.with?.name ?? 'artifact')
          }
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`cache: npm` 은 `node-version` 과 같은 깊이(`with:` 아래)에 씁니다. upload · download 는 `with` 에 `name` 과 `path` 를 적습니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- main 에 push · main 으로 PR → build · deploy-preview 성공
- build 실패 → deploy-preview 건너뜀

구조 검사: cache: npm, build 뒤 upload-artifact(path: dist), deploy-preview 의 needs: build, ls dist 전 download-artifact, 같은 name`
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
      - uses: actions/upload-artifact@v4
        with:
          name: dist
          path: dist

  deploy-preview:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: dist
          path: dist
      - run: ls dist
`
    }
  ]
}
