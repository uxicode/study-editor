import type { CurriculumStep } from '@/types/curriculum'
import { jobOf, type ParsedWorkflow } from '@/lib/workflow-sim'
import { DEPLOY_FILE, ENVIRONMENT_SETUP_PRACTICE, PROTECTED, RUNS_ON_RULE, WORKFLOW_GRADING_NOTE, cicdLocalPractice, environmentOf, hasEnv, needsList, runs, stepOf } from './cicd-shared'
import { MAIN_PUSH_IF, TEST_JOB } from './cicd-5-1'

export function deployJob(env: 'staging' | 'production', url: string, needs: string): string {
  return `  deploy-${env}:
    needs: ${needs}
    runs-on: ubuntu-latest
    environment:
      name: ${env}
      url: ${url}
    steps:
      - uses: actions/checkout@v6
      - run: ./scripts/deploy.sh ${env}
        env:
          DEPLOY_TOKEN: \${{ secrets.DEPLOY_TOKEN }}`
}

export const STAGING_JOB = deployJob('staging', 'https://staging.api.example.com', 'test').replace('    needs: test\n', `    needs: test\n${MAIN_PUSH_IF}\n`)
export const PRODUCTION_JOB = deployJob('production', 'https://api.example.com', 'deploy-staging')

const usesDeployToken = (wf: ParsedWorkflow, id: string) =>
  hasEnv(jobOf(wf, id), 'DEPLOY_TOKEN', /\$\{\{\s*secrets\.DEPLOY_TOKEN\s*\}\}/)

export const STAGING_PRODUCTION_RULES = [
  RUNS_ON_RULE,
  {
    message: 'deploy-staging 의 environment 이름을 staging 으로, deploy-production 은 production 으로 적으세요.',
    check: (wf: ParsedWorkflow) => environmentOf(wf, 'deploy-staging').name === 'staging' && environmentOf(wf, 'deploy-production').name === 'production'
  },
  {
    message: 'deploy-production 은 deploy-staging 이 끝난 뒤에 실행해야 합니다 (needs: deploy-staging).',
    check: (wf: ParsedWorkflow) => needsList(jobOf(wf, 'deploy-production')).includes('deploy-staging')
  },
  {
    message: '두 배포 job 모두 ./scripts/deploy.sh <환경> 을 실행하고, 그 단계 env 에 DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }} 을 적으세요.',
    check: (wf: ParsedWorkflow) =>
      ['staging', 'production'].every((env) => Boolean(stepOf(jobOf(wf, `deploy-${env}`), runs(`./scripts/deploy.sh ${env}`))) && usesDeployToken(wf, `deploy-${env}`))
  }
]

export const cicd_5_2: CurriculumStep = {
  id: 'cicd-5-2',
  title: 'CD: 환경과 승인 · staging 자동 → production 승인',
  order: 2052,
  category: 'advanced',
  content: {
    mission:
      'main 에 push 하면 `deploy-staging` 이 바로 staging 에 배포하고, 그 다음 `deploy-production` 이 승인을 받은 뒤 production 에 배포하게 하세요. 두 job 모두 같은 이름의 시크릿 `DEPLOY_TOKEN` 을 쓰지만, 환경마다 다른 값이 들어갑니다.',
    theory: `
      ## staging → production

      **staging 은 production(실제 사용자 환경)과 같은 구성으로 만든 확인용 환경입니다.** 먼저 staging 에 배포해 확인하고, 문제가 없으면 승인해서 production 에 배포합니다.

      \`\`\`
      test ──▶ deploy-staging (바로 실행) ──▶ deploy-production (⏸ 승인 후)
      \`\`\`

      \`\`\`yaml
      deploy-production:
        needs: deploy-staging     # staging 배포가 성공해야 시작
        environment:
          name: production        # 승인자가 설정된 환경 → 승인 대기
      \`\`\`

      - deploy-production 에는 \`if\` 가 없어도 됩니다. 기본값 \`success()\` 라서 deploy-staging 이 건너뛰어지면(PR 등) 같이 건너뜁니다.
      - 승인자는 staging 배포 결과(\`url\` 링크)를 열어 보고 승인합니다.

      ## 환경별 시크릿

      **환경에 저장한 시크릿(Environment secrets)은 그 환경을 쓰는 job 에서만 읽을 수 있고, 같은 이름이면 저장소 시크릿보다 먼저 쓰입니다.**

      | 시크릿 | staging 환경 | production 환경 |
      |---|---|---|
      | \`DEPLOY_TOKEN\` | staging 서버용 토큰 | production 서버용 토큰 |

      두 job 의 코드는 \`\${{ secrets.DEPLOY_TOKEN }}\` 로 똑같고, \`environment\` 에 따라 다른 값이 들어갑니다. production 토큰은 승인을 받은 job 만 읽을 수 있어서, 승인 없이 production 에 배포하는 길이 막힙니다.

      \`\`\`yaml
      - run: ./scripts/deploy.sh production
        env:
          DEPLOY_TOKEN: \${{ secrets.DEPLOY_TOKEN }}
      \`\`\`
    `,
    objectives: [
      'staging 과 production 을 needs 로 잇기',
      '승인 대기 job 앞뒤의 상태(staging 성공 · production 대기) 설명하기',
      '환경별 시크릿이 같은 이름으로 다른 값을 주는 방식 설명하기',
      'production 시크릿을 승인 받은 job 만 읽는다는 것 설명하기'
    ],
    exercise: `
1. \`deploy-staging\`: \`needs: test\`, main push 조건, \`environment\` (\`staging\`, \`https://staging.api.example.com\`), \`./scripts/deploy.sh staging\`.
2. \`deploy-production\`: \`needs: deploy-staging\`, \`environment\` (\`production\`, \`https://api.example.com\`), \`./scripts/deploy.sh production\`.
3. 두 배포 단계의 \`env\` 에 \`DEPLOY_TOKEN: \${{ secrets.DEPLOY_TOKEN }}\`.
    `.trim(),
    expectedOutput: '승인 전: staging 성공 · production ⏸ / 승인 후: 둘 다 성공 / test 실패 · PR: 둘 다 건너뜀',
    localPractice: cicdLocalPractice(`${ENVIRONMENT_SETUP_PRACTICE}
5. 에디터의 \`deploy.yml\` 로 main 에 push 하면 staging 은 바로 실행되고 production 은 승인을 기다립니다.
6. 저장소 첫 화면 오른쪽 **Deployments** 에서 환경별 최근 배포와 url 을 볼 수 있습니다.`),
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

  # TODO: deploy-staging — test 후, main push 일 때만, staging 환경, ./scripts/deploy.sh staging

  deploy-production:
    needs: test # TODO: staging 배포가 끝난 뒤에 실행하세요.
${MAIN_PUSH_IF}
    runs-on: ubuntu-latest
    environment:
      name: production
      url: https://api.example.com
    steps:
      - uses: actions/checkout@v6
      # TODO: 시크릿 DEPLOY_TOKEN 을 env 로 넘기세요.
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
        { scenario: { name: 'main 에 push (승인 전)', event: 'push', ref: 'refs/heads/main', protectedEnvironments: PROTECTED }, expect: { jobs: { 'deploy-staging': 'success', 'deploy-production': 'waiting' } } },
        { scenario: { name: 'main 에 push (승인함)', event: 'push', ref: 'refs/heads/main', protectedEnvironments: PROTECTED, approved: ['production'] }, expect: { jobs: { 'deploy-staging': 'success', 'deploy-production': 'success' } } },
        { scenario: { name: 'test 실패', event: 'push', ref: 'refs/heads/main', protectedEnvironments: PROTECTED, failJobs: ['test'] }, expect: { jobs: { 'deploy-staging': 'skipped', 'deploy-production': 'skipped' } } },
        { scenario: { name: 'staging 배포 실패', event: 'push', ref: 'refs/heads/main', protectedEnvironments: PROTECTED, approved: ['production'], failJobs: ['deploy-staging'] }, expect: { jobs: { 'deploy-staging': 'failure', 'deploy-production': 'skipped' } } },
        { scenario: { name: 'main 으로 PR', event: 'pull_request', baseRef: 'main', protectedEnvironments: PROTECTED }, expect: { jobs: { test: 'success', 'deploy-staging': 'skipped', 'deploy-production': 'skipped' } } }
      ],
      rules: STAGING_PRODUCTION_RULES
    }
  },
  hints: [
    {
      level: 1,
      content: 'deploy-staging 은 5-1 의 deploy-production 과 모양이 같고 환경 이름 · 주소 · 명령만 다릅니다. deploy-production 의 `needs` 를 `deploy-staging` 으로 바꾸면 main push 조건은 staging 에만 있어도 됩니다.'
    },
    {
      level: 2,
      content: `${WORKFLOW_GRADING_NOTE}

이 스텝의 시나리오 (production 에 승인자가 설정된 저장소):
- main 에 push, 승인 전 → staging 성공, production ⏸ 승인 대기
- main 에 push, 승인함 → 둘 다 성공
- test 실패 · main 으로 PR → 둘 다 건너뜀
- staging 배포 실패 → production 건너뜀`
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

${STAGING_JOB}

${PRODUCTION_JOB}
`
    }
  ]
}
