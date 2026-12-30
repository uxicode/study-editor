/**
 * CI/CD 익히기 코스에서 여러 스텝이 같이 쓰는 문구 · 채점 도우미.
 */
import type { WorkflowRule } from '@/types/curriculum'
import { jobOf, stepIndex, type ParsedWorkflow, type RawJob, type WorkflowStep } from '@/lib/workflow-sim'

export const CI_FILE = '.github/workflows/ci.yml'

/** 내 GitHub 저장소에서 실제로 돌려 보는 실습 안내 */
export function cicdLocalPractice(steps: string, extra = ''): string {
  return `앱의 시뮬레이션과 진짜 GitHub Actions 결과가 같은지 내 저장소에서 확인해 봅니다.

### 준비

- GitHub 저장소 하나가 필요합니다. 이 학습 앱 저장소를 포크하거나, \`npm test\` · \`npm run build\` 가 있는 내 저장소를 씁니다.
- **공개(Public) 저장소**를 기준으로 설명합니다. 공개 저장소는 Actions 사용 시간이 무료입니다.
- 비공개(Private) 저장소는 무료 플랜에서 Actions 사용 시간이 한 달 2,000분으로 제한되고, GitHub Pages 배포와 environment 승인자(required reviewers) 설정을 쓸 수 없습니다(유료 플랜 필요).

### 해 보기

${steps}

### 결과 보는 곳

- 저장소 위쪽 **Actions** 탭 → 왼쪽에서 워크플로 이름 → 실행 하나를 누르면 job 별 상태(✓ 성공 · ✗ 실패 · ⊘ 건너뜀)와 각 단계의 로그가 나옵니다.
- PR 을 열었다면 PR 아래쪽 **Checks** 영역에 같은 결과가 나옵니다.
${extra ? `\n${extra}\n` : ''}`
}

/** 정답 예시 힌트 앞에 붙는 채점 방식 안내 */
export const WORKFLOW_GRADING_NOTE = `채점은 이렇게 합니다.
1. 내 YAML 을 읽어서 문법 오류(들여쓰기 · 탭 등)가 없는지 확인합니다.
2. 여러 상황(시나리오)에서 이 워크플로가 실행되는지, 각 job 이 성공 · 실패 · 건너뜀 중 무엇이 되는지 계산해서 기대와 비교합니다.
3. 스텝마다 정한 구조(필요한 단계 · 순서 · 설정)가 있는지 확인합니다.

명령(\`run:\`)을 실제로 실행하지는 않습니다. 결과 창의 "🔀 실행 계획" 에서 시나리오별 결과를 볼 수 있습니다.`

/** 이 단계가 run 으로 이 명령을 실행하는가 (여러 줄 run 도 줄 단위로 본다) */
export function runs(command: string): (step: WorkflowStep) => boolean {
  return (step) =>
    typeof step.run === 'string' &&
    step.run.split('\n').some((line) => line.trim() === command || line.trim().startsWith(`${command} `))
}

/** uses 가 이 액션인가 (버전 무관) */
export function uses(action: string): (step: WorkflowStep) => boolean {
  return (step) => typeof step.uses === 'string' && step.uses.split('@')[0] === action
}

/** job 의 단계가 이 순서대로 모두 있는가 */
export function inOrder(job: RawJob, predicates: ((step: WorkflowStep) => boolean)[]): boolean {
  const indexes = predicates.map((predicate) => stepIndex(job, predicate))
  return indexes.every((index, i) => index >= 0 && (i === 0 || index > indexes[i - 1]))
}

/** 조건에 맞는 첫 단계 */
export function stepOf(job: RawJob, predicate: (step: WorkflowStep) => boolean): WorkflowStep | undefined {
  const index = stepIndex(job, predicate)
  return index >= 0 ? job.steps![index] : undefined
}

/** job 의 needs 목록 */
export function needsList(job: RawJob): string[] {
  if (typeof job.needs === 'string') return [job.needs]
  return Array.isArray(job.needs) ? job.needs : []
}

/** 모든 job 에 runs-on 이 있어야 한다 (없으면 GitHub 가 워크플로를 거부한다) */
export const RUNS_ON_RULE: WorkflowRule = {
  message: 'runs-on 이 없는 job 이 있습니다. 모든 job 에 runs-on: ubuntu-latest 처럼 실행할 컴퓨터를 적으세요.',
  check: (wf: ParsedWorkflow) => Object.values(wf.jobs).every((job) => Boolean(job['runs-on']))
}

/** checkout → setup-node(node-version) → npm ci 로 시작하는 Node 준비 단계 규칙 */
export function nodeSetupRules(jobId: string): WorkflowRule[] {
  return [
    {
      message: `${jobId} job 의 첫 단계는 actions/checkout 이어야 합니다 (코드를 내려받아야 다음 단계가 파일을 볼 수 있습니다).`,
      check: (wf) => stepIndex(jobOf(wf, jobId), uses('actions/checkout')) === 0
    },
    {
      message: `${jobId} job 에 actions/setup-node 단계가 없거나 with.node-version 이 없습니다.`,
      check: (wf) => Boolean(stepOf(jobOf(wf, jobId), uses('actions/setup-node'))?.with?.['node-version'])
    },
    {
      message: `${jobId} job 에서 setup-node 다음에 npm ci 를 실행하세요.`,
      check: (wf) => inOrder(jobOf(wf, jobId), [uses('actions/checkout'), uses('actions/setup-node'), runs('npm ci')])
    }
  ]
}

/** job 의 environment (문자열 · 객체 형태 모두) */
export function environmentOf(wf: ParsedWorkflow, id: string): { name?: string; url?: string } {
  const environment = jobOf(wf, id).environment
  if (typeof environment === 'string') return { name: environment }
  return environment && typeof environment === 'object' ? environment : {}
}

/** job 또는 그 단계의 env 에 이 이름 · 값 패턴이 있는가 */
export function hasEnv(job: RawJob, name: string, value: RegExp): boolean {
  const scopes = [job.env ?? {}, ...(job.steps ?? []).map((step) => step.env ?? {})] as Record<string, unknown>[]
  return scopes.some((env) => value.test(String(env[name] ?? '')))
}

/** 묶음 5: 승인자가 설정된 환경 (Settings → Environments → production → Required reviewers) */
export const PROTECTED = ['production']

export const DEPLOY_FILE = '.github/workflows/deploy.yml'

/** 환경 · 승인자 설정 안내 (묶음 5 로컬 실습 공용) */
export const ENVIRONMENT_SETUP_PRACTICE = `1. Settings → **Environments** → **New environment** 로 \`staging\` 과 \`production\` 을 만듭니다.
2. \`production\` 을 열어 **Required reviewers** 를 켜고 나(또는 팀원)를 추가합니다. 공개 저장소는 무료로 쓸 수 있습니다.
3. 두 환경 각각의 **Environment secrets** 에 같은 이름 \`DEPLOY_TOKEN\` 으로 다른 값을 넣습니다.
4. 저장소에 \`scripts/deploy.sh\` 를 만들고 \`echo "deploy $1 $2"\` 를 넣은 뒤 실행 권한을 줍니다 (\`chmod +x\`). 실제 서버 대신 출력만 합니다.`
