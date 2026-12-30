import type { CurriculumStep } from '@/types/curriculum'
import { jobOf } from '@/lib/workflow-sim'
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
      - run: npm test`

export const cicd_2_2: CurriculumStep = {
  id: 'cicd-2-2',
  title: 'CI 심화 · 조건 if (main 에서만 배포 · 결과 알림)',
  order: 2022,
  category: 'advanced',
  content: {
    mission:
      '`deploy` job 은 `main` 브랜치에 push 했을 때만 실행하세요(PR · 다른 브랜치에서는 건너뜀). `notify` job 은 `test` · `deploy` 가 성공하든 실패하든 항상 마지막에 실행해 결과를 출력합니다.',
    theory: `
      ## job 의 if

      **\`if\` 는 job 을 실행할 조건입니다. 거짓이면 job 은 "건너뜀(skipped)" 이 됩니다.**

      \`\`\`yaml
      deploy:
        needs: test
        if: github.event_name == 'push' && github.ref == 'refs/heads/main'
      \`\`\`

      - \`if\` 에는 \`\${{ }}\` 를 써도 되고 안 써도 됩니다. \`if: \${{ github.ref == 'refs/heads/main' }}\` 와 같습니다.
      - 문자열은 **작은따옴표**(\`'main'\`)로 씁니다. 큰따옴표는 오류입니다.
      - 문자열 비교(\`==\`)는 대소문자를 구분하지 않습니다.

      ## 자주 쓰는 값 (github 문맥)

      | 식 | push to main | PR (feature → main) |
      |---|---|---|
      | \`github.event_name\` | \`'push'\` | \`'pull_request'\` |
      | \`github.ref\` | \`'refs/heads/main'\` | \`'refs/pull/12/merge'\` |
      | \`github.ref_name\` | \`'main'\` | \`'12/merge'\` |
      | \`github.base_ref\` | (빈 값) | \`'main'\` |
      | \`github.head_ref\` | (빈 값) | \`'feature'\` |

      PR 의 \`github.ref\` 는 \`refs/heads/main\` 이 **아닙니다**. 그래서 \`github.ref == 'refs/heads/main'\` 만 써도 PR 에서는 배포되지 않습니다. 이 스텝에서는 뜻을 분명히 하려고 \`event_name\` 도 같이 확인합니다.

      ## 상태 함수와 기본값

      **\`if\` 를 쓰지 않으면 \`if: success()\` 와 같습니다.** 즉 needs 에 적은 job 이 모두 성공해야 실행됩니다.

      | 함수 | 참이 되는 경우 |
      |---|---|
      | \`success()\` | 앞 job 이 모두 성공 (기본값) |
      | \`failure()\` | 앞 job(조상 포함) 중 하나라도 실패 |
      | \`always()\` | 항상 (앞 job 이 실패 · 건너뜀이어도) |
      | \`cancelled()\` | 워크플로가 취소됨 |

      \`if\` 에 상태 함수를 하나도 쓰지 않으면 GitHub 가 앞에 \`success() &&\` 를 붙여서 판단합니다. 그래서 \`if: github.ref == 'refs/heads/main'\` 인 job 도 앞 job 이 실패하면 건너뜁니다.

      ## needs.<job>.result

      **\`needs.<job>.result\` 는 앞 job 의 결과(\`success\` · \`failure\` · \`skipped\` · \`cancelled\`)입니다.**

      \`\`\`yaml
      notify:
        needs: [test, deploy]
        if: always()
        steps:
          - run: echo "test=\${{ needs.test.result }} deploy=\${{ needs.deploy.result }}"
      \`\`\`

      \`if: always() && needs.test.result == 'failure'\` 처럼 쓰면 "테스트가 실패했을 때만 알림" 이 됩니다.
    `,
    objectives: [
      'job if 로 main push 에서만 실행하기',
      'PR 의 github.ref 가 refs/heads/main 이 아닌 이유 설명하기',
      'if 를 안 쓰면 success() 가 기본이라는 것 설명하기',
      'always() 와 needs.<job>.result 로 결과 알림 만들기'
    ],
    exercise: `
1. \`deploy\` job 에 \`if: github.event_name == 'push' && github.ref == 'refs/heads/main'\` 를 적으세요.
2. \`notify\` job 의 \`needs\` 에 \`test\` 와 \`deploy\` 를 적고, \`if: always()\` 를 적으세요.
3. \`notify\` 의 \`echo\` 에 \`\${{ needs.test.result }}\` 와 \`\${{ needs.deploy.result }}\` 를 넣으세요.
    `.trim(),
    expectedOutput: 'PR: deploy 건너뜀 / main push: deploy 성공 / test 실패: deploy 건너뜀, notify 는 항상 실행',
    localPractice: cicdLocalPractice(`1. 저장소에 \`scripts/deploy.sh\` 를 만들고 \`echo "deploy $1"\` 한 줄을 넣은 뒤 \`chmod +x scripts/deploy.sh\` 로 실행 권한을 줍니다.
2. 에디터의 \`ci.yml\` 로 바꾸고 PR 을 엽니다 → \`deploy\` 가 회색(건너뜀), \`notify\` 는 실행됩니다.
3. PR 을 병합하면 main push 가 되어 \`deploy\` 가 실행됩니다.
4. \`notify\` 로그에서 \`test=success deploy=skipped\` 같은 출력을 확인합니다.`),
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
  pull_request:
    branches: [main]

jobs:
${TEST_JOB}

  deploy:
    needs: test
    # TODO: main 브랜치에 push 했을 때만 실행하세요.
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - run: ./scripts/deploy.sh production

  notify:
    needs: test # TODO: deploy 도 기다리세요.
    # TODO: 앞 job 이 실패하거나 건너뛰어도 항상 실행하세요.
    runs-on: ubuntu-latest
    steps:
      # TODO: 아래 echo 에 test · deploy 결과를 넣으세요.
      - run: echo "결과"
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
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main' }, expect: { jobs: { test: 'success', deploy: 'skipped', notify: 'success' } } },
        { scenario: { name: 'main 에 push', event: 'push', ref: 'refs/heads/main' }, expect: { jobs: { test: 'success', deploy: 'success', notify: 'success' } } },
        { scenario: { name: 'feature 브랜치에 push', event: 'push', ref: 'refs/heads/feature/login' }, expect: { jobs: { test: 'success', deploy: 'skipped', notify: 'success' } } },
        { scenario: { name: 'main 에 push 했는데 test 실패', event: 'push', ref: 'refs/heads/main', failJobs: ['test'] }, expect: { jobs: { test: 'failure', deploy: 'skipped', notify: 'success' } } }
      ],
      rules: [
        RUNS_ON_RULE,
        {
          message: 'notify 의 needs 에 test 와 deploy 를 모두 적으세요.',
          check: (wf) => ['test', 'deploy'].every((id) => needsList(jobOf(wf, 'notify')).includes(id))
        },
        {
          message: 'notify 의 echo 에 ${{ needs.test.result }} 와 ${{ needs.deploy.result }} 를 넣어 결과를 출력하세요.',
          check: (wf) => {
            const commands = (jobOf(wf, 'notify').steps ?? []).map((step) => String(step.run ?? '')).join('\n')
            return /needs\.test\.result/.test(commands) && /needs\.deploy\.result/.test(commands)
          }
        },
        {
          message: 'deploy job 에서 ./scripts/deploy.sh production 을 실행하세요.',
          check: (wf) => Boolean(stepOf(jobOf(wf, 'deploy'), runs('./scripts/deploy.sh')))
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`if` 는 job 안에 `needs` · `runs-on` 과 같은 깊이로 씁니다. 문자열은 작은따옴표로 감쌉니다: `\'refs/heads/main\'`. `notify` 는 `if: always()` 가 있어야 deploy 가 건너뛰어도 실행됩니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오:
- main 으로 PR · feature 브랜치 push → deploy 건너뜀, notify 실행
- main 에 push → deploy 성공, notify 실행
- main 에 push 했는데 test 실패 → deploy 건너뜀, notify 실행`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# .github/workflows/ci.yml
name: CI

on:
  push:
  pull_request:
    branches: [main]

jobs:
${TEST_JOB}

  deploy:
    needs: test
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - run: ./scripts/deploy.sh production

  notify:
    needs: [test, deploy]
    if: always()
    runs-on: ubuntu-latest
    steps:
      - run: echo "test=\${{ needs.test.result }} deploy=\${{ needs.deploy.result }}"
`
    }
  ]
}
