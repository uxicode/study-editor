import type { WorkflowSpec, WorkflowExpect, DockerExpect } from '@/types/curriculum'
import type { SimulationResult, WorkflowScenario } from './types'
import { parseWorkflow } from './parse'
import { simulateWorkflow, STATUS_LABEL } from './simulate'
import { parseDockerfile, simulateDockerCache, type DockerCacheResult } from './dockerfile'

export interface WorkflowReport {
  kind: 'workflow' | 'dockerfile'
  scenarios: { name: string; passed: boolean; result: SimulationResult | DockerCacheResult }[]
}

interface GradeFile {
  path: string
  content: string
}

function findFile(files: GradeFile[], path: string): GradeFile | undefined {
  const normalized = path.replace(/^\.?\//, '')
  return files.find((file) => file.path.replace(/^\.?\//, '') === normalized)
}

function missingJobMessage(jobId: string): string {
  return `job '${jobId}' 이 워크플로에 없습니다. jobs 아래에 ${jobId} 를 만드세요.`
}

function checkWorkflowScenario(scenario: WorkflowScenario, expect: WorkflowExpect, result: SimulationResult): string[] {
  const errors: string[] = []
  const label = `시나리오 "${scenario.name}"`
  const shouldTrigger = expect.triggered ?? true
  if (shouldTrigger && !result.triggered) {
    return [`${label}: 워크플로가 실행되어야 하는데 실행되지 않습니다 (${result.reason})`]
  }
  if (!shouldTrigger) {
    return result.triggered ? [`${label}: 워크플로가 실행되지 않아야 하는데 실행됩니다`] : []
  }
  for (const [jobId, expected] of Object.entries(expect.jobs ?? {})) {
    const want = typeof expected === 'string' ? { status: expected } : expected
    const job = result.jobs.find((item) => item.id === jobId)
    if (!job) {
      // 해석하지 못한 식 때문에 결과가 없으면 그 오류가 이미 errors 에 있다
      if (result.errors.length === 0) errors.push(missingJobMessage(jobId))
      continue
    }
    if (job.status !== want.status) {
      const reason = job.reason ? ` (${job.reason})` : ''
      errors.push(`${label}: ${jobId} 은 ${STATUS_LABEL[want.status]} 이어야 하는데 ${STATUS_LABEL[job.status]} 입니다${reason}`)
      continue
    }
    if (want.instances !== undefined && job.instances !== want.instances) {
      errors.push(`${label}: ${jobId} 은 matrix 로 ${want.instances}번 실행되어야 하는데 ${job.instances}번 실행됩니다`)
    }
  }
  return errors
}

function describeRebuild(result: DockerCacheResult, stage?: string): string {
  const target = result.stages.find((item) => item.stage === (stage ?? result.finalStage))
  if (!target || target.rebuildFrom === null) return '모두 캐시'
  return `${target.rebuildInstruction ?? `${target.rebuildFrom}번째 줄`} 부터 다시 빌드`
}

function checkDockerScenario(name: string, expect: DockerExpect, result: DockerCacheResult): string[] {
  const stage = expect.rebuildFrom?.stage
  if (stage && !result.stages.some((item) => item.stage === stage)) {
    return [`시나리오 "${name}": ${stage} 단계가 없습니다. FROM … AS ${stage} 로 단계 이름을 붙이세요.`]
  }
  const actual = describeRebuild(result, stage)
  const matches = expect.rebuildFrom === null
    ? actual === '모두 캐시'
    : actual !== '모두 캐시' && actual.startsWith(expect.rebuildFrom.instruction)
  if (matches) return []
  const want = expect.rebuildFrom === null ? '모두 캐시 이어야' : `${expect.rebuildFrom.instruction} 부터 다시 빌드되어야`
  return [`시나리오 "${name}": ${want} 하는데 ${actual} 입니다`]
}

/** 구조 규칙 실행. 학습자 YAML 이 예상과 다른 모양이라 규칙이 예외를 내면 통과하지 못한 것으로 본다 */
function passes(check: () => boolean): boolean {
  try {
    return check()
  } catch {
    return false
  }
}

/** CI/CD 스텝 채점: 시나리오별로 시뮬레이션해 기대와 비교하고, 구조 규칙을 검사한다 */
export function gradeWorkflow(spec: WorkflowSpec, files: GradeFile[]): { errors: string[]; report: WorkflowReport } {
  const report: WorkflowReport = { kind: spec.kind, scenarios: [] }
  const file = findFile(files, spec.file)
  if (!file) return { errors: [`파일을 찾을 수 없습니다: ${spec.file}`], report }

  if (spec.kind === 'workflow') {
    const parsed = parseWorkflow(file.content, spec.file)
    if (!parsed.workflow) return { errors: [parsed.error!], report }
    const errors: string[] = []
    for (const { scenario, expect } of spec.scenarios) {
      const result = simulateWorkflow(file.content, spec.file, scenario)
      const scenarioErrors = [...result.errors, ...checkWorkflowScenario(scenario, expect, result)]
      report.scenarios.push({ name: scenario.name, passed: scenarioErrors.length === 0, result })
      for (const message of scenarioErrors) if (!errors.includes(message)) errors.push(message)
    }
    // 기대한 job 이 아직 없으면 그 job 의 구조 규칙은 의미가 없으므로 job 부터 만들게 한다
    const missingJob = errors.some((message) => message.startsWith("job '"))
    for (const [id, job] of Object.entries(parsed.workflow.jobs)) {
      if (job.steps !== undefined && !Array.isArray(job.steps)) {
        errors.push(`job '${id}' 의 steps 는 목록이어야 합니다. 단계마다 '- uses: …' 나 '- run: …' 처럼 - 로 시작하는 줄로 쓰세요.`)
      }
    }
    if (!missingJob) {
      for (const rule of spec.rules ?? []) {
        if (!passes(() => rule.check(parsed.workflow!))) errors.push(rule.message)
      }
    }
    return { errors, report }
  }

  const parsed = parseDockerfile(file.content)
  if (parsed.errors.length > 0) return { errors: parsed.errors, report }
  const dockerignore = spec.dockerignore ?? findFile(files, '.dockerignore')?.content
  const errors: string[] = []
  for (const { scenario, expect } of spec.scenarios) {
    const result = simulateDockerCache(file.content, dockerignore, scenario)
    const scenarioErrors = checkDockerScenario(scenario.name, expect, result)
    report.scenarios.push({ name: scenario.name, passed: scenarioErrors.length === 0, result })
    errors.push(...scenarioErrors)
  }
  for (const rule of spec.rules ?? []) {
    if (!passes(() => rule.check(parsed, { dockerignore }))) errors.push(rule.message)
  }
  return { errors, report }
}
