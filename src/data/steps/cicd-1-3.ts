import type { CurriculumStep } from '@/types/curriculum'
import { jobOf } from '@/lib/workflow-sim'
import { CI_FILE, RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice, needsList, nodeSetupRules, runs, stepOf } from './cicd-shared'

const SETUP = `      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
      - run: npm ci`

export const cicd_1_3: CurriculumStep = {
  id: 'cicd-1-3',
  title: 'CI 기초 · 여러 job 과 needs',
  order: 2013,
  category: 'advanced',
  content: {
    mission:
      '`lint` · `test` · `build` 세 job 을 만드세요. `lint` 와 `test` 는 동시에 실행하고, `build` 는 두 job 이 모두 성공한 뒤에만 실행합니다.',
    theory: `
      ## job 은 기본적으로 동시에 실행된다

      **한 워크플로의 job 들은 \`needs\` 가 없으면 동시에(병렬로) 실행되고, 각각 다른 러너에서 돕니다.**

      그래서 job 마다 checkout · setup-node · npm ci 를 따로 해야 합니다. 앞 job 에서 설치한 \`node_modules\` 는 다른 job 에 없습니다.

      ## needs

      **\`needs\` 는 "이 job 들이 끝난 뒤에 실행한다" 는 순서 지정입니다.**

      \`\`\`yaml
      jobs:
        lint:   { ... }          # 단계 1
        test:   { ... }          # 단계 1 (lint 와 동시에)
        build:
          needs: [lint, test]    # 단계 2: lint 와 test 가 모두 끝난 뒤
      \`\`\`

      job 하나만 기다리면 \`needs: test\` 처럼 이름 하나를 써도 됩니다.

      ## 앞 job 이 실패하면

      **\`needs\` 에 적은 job 이 하나라도 실패하면, 뒤 job 은 실행되지 않고 "건너뜀(skipped)" 이 됩니다.**

      | lint | test | build |
      |---|---|---|
      | ✓ 성공 | ✓ 성공 | 실행 → ✓ |
      | ✓ 성공 | ✗ 실패 | ⏭ 건너뜀 |
      | ✗ 실패 | ✓ 성공 | ⏭ 건너뜀 |

      이렇게 나누면 테스트가 깨졌을 때 빌드에 시간을 쓰지 않고, Actions 화면에서 어느 job 이 실패했는지 바로 보입니다.

      ## job 이름 규칙

      job 이름(\`lint\`, \`test\` …)은 영문 · 숫자 · \`-\` · \`_\` 로 짓습니다. \`needs\` 에는 이 이름을 그대로 씁니다. 없는 이름을 쓰면 GitHub 가 워크플로를 거부합니다.
    `,
    objectives: [
      'needs 가 없는 job 들이 병렬로 실행된다는 것 설명하기',
      'needs 로 job 실행 순서 정하기',
      '앞 job 이 실패하면 뒤 job 이 건너뜀이 된다는 것 설명하기',
      'job 마다 checkout · 설치가 따로 필요한 이유 설명하기'
    ],
    exercise: `
1. \`lint\` job 을 만들고 마지막 단계에서 \`npm run lint\` 를 실행하세요.
2. \`test\` job 은 그대로 둡니다.
3. \`build\` job 을 만들고 \`needs: [lint, test]\` 와 \`npm run build\` 단계를 넣으세요.
4. 세 job 모두 checkout → setup-node → npm ci 로 시작합니다.
    `.trim(),
    expectedOutput: '정상: lint · test 동시 실행 후 build 성공 / test 또는 lint 실패: build 건너뜀',
    localPractice: cicdLocalPractice(`1. \`package.json\` 의 \`scripts\` 에 \`lint\` 가 없다면 일단 \`"lint": "echo lint"\` 를 넣어 둡니다.
2. 에디터의 \`ci.yml\` 로 바꾸고 push 합니다.
3. 실행 화면 왼쪽 그래프에서 \`lint\` · \`test\` 가 나란히, \`build\` 가 그 오른쪽에 이어져 있는지 봅니다.
4. 테스트 하나를 일부러 깨뜨리고 push 하면 \`build\` 가 회색(건너뜀)이 됩니다.`),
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
  # TODO: lint job 을 만드세요 (checkout → setup-node → npm ci → npm run lint).

  test:
    runs-on: ubuntu-latest
    steps:
${SETUP}
      - run: npm test

  # TODO: build job 을 만드세요. lint 와 test 가 모두 성공한 뒤에 실행하고, 마지막 단계는 npm run build 입니다.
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
        { scenario: { name: '모두 성공', event: 'push', ref: 'refs/heads/main' }, expect: { jobs: { lint: 'success', test: 'success', build: 'success' } } },
        { scenario: { name: 'test 실패', event: 'pull_request', baseRef: 'main', failJobs: ['test'] }, expect: { jobs: { lint: 'success', test: 'failure', build: 'skipped' } } },
        { scenario: { name: 'lint 실패', event: 'pull_request', baseRef: 'main', failJobs: ['lint'] }, expect: { jobs: { lint: 'failure', test: 'success', build: 'skipped' } } }
      ],
      rules: [
        RUNS_ON_RULE,
        ...nodeSetupRules('lint'),
        ...nodeSetupRules('build'),
        {
          message: 'lint job 에서 npm run lint 를 실행하세요.',
          check: (wf) => Boolean(stepOf(jobOf(wf, 'lint'), runs('npm run lint')))
        },
        {
          message: 'build job 에서 npm run build 를 실행하세요.',
          check: (wf) => Boolean(stepOf(jobOf(wf, 'build'), runs('npm run build')))
        },
        {
          message: 'lint 와 test 는 동시에 실행되어야 합니다. 두 job 에는 needs 를 쓰지 마세요.',
          check: (wf) => needsList(jobOf(wf, 'lint')).length === 0 && needsList(jobOf(wf, 'test')).length === 0
        },
        {
          message: 'build 의 needs 에 lint 와 test 를 모두 적으세요.',
          check: (wf) => ['lint', 'test'].every((id) => needsList(jobOf(wf, 'build')).includes(id))
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`needs: [lint, test]` 는 `build` job 안에 `runs-on` 과 같은 깊이로 씁니다. job 은 각자 다른 컴퓨터에서 돌기 때문에 세 job 모두 checkout · setup-node · npm ci 가 필요합니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- 모두 성공 → lint · test · build 성공
- test 실패 → build 건너뜀
- lint 실패 → build 건너뜀 (test 는 그대로 성공)`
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
  lint:
    runs-on: ubuntu-latest
    steps:
${SETUP}
      - run: npm run lint

  test:
    runs-on: ubuntu-latest
    steps:
${SETUP}
      - run: npm test

  build:
    needs: [lint, test]
    runs-on: ubuntu-latest
    steps:
${SETUP}
      - run: npm run build
`
    }
  ]
}
