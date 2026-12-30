/**
 * 시나리오에서 워크플로의 job 들이 어떤 순서 · 상태로 도는지 계산한다.
 * run · uses 는 실행하지 않는다.
 */
import { evaluateExpression, isTruthy, stripExpression, usesStatusFunction, type ExpressionContext } from './expression'
import { parseWorkflow } from './parse'
import { isTriggered } from './triggers'
import type { JobStatus, ParsedWorkflow, RawJob, SimulatedJob, SimulationResult, WorkflowScenario } from './types'

function needsOf(job: RawJob): string[] {
  if (job.needs === undefined || job.needs === null) return []
  return (Array.isArray(job.needs) ? job.needs : [job.needs]).map(String)
}

/** needs 검사 + 단계 계산. 오류가 있으면 errors 에 넣는다 */
function computeStages(workflow: ParsedWorkflow, errors: string[]): Map<string, number> | null {
  const ids = Object.keys(workflow.jobs)
  for (const id of ids) {
    for (const dep of needsOf(workflow.jobs[id])) {
      if (!workflow.jobs[dep]) errors.push(`job '${id}' 의 needs 에 없는 job '${dep}' 이 있습니다`)
    }
  }
  if (errors.length > 0) return null

  const stages = new Map<string, number>()
  const visiting: string[] = []
  const visit = (id: string): number => {
    const known = stages.get(id)
    if (known !== undefined) return known
    if (visiting.includes(id)) {
      const cycle = [...visiting.slice(visiting.indexOf(id)), id]
      throw new Error(`needs 가 순환합니다: ${cycle.join(' → ')}`)
    }
    visiting.push(id)
    const stage = 1 + Math.max(0, ...needsOf(workflow.jobs[id]).map(visit))
    visiting.pop()
    stages.set(id, stage)
    return stage
  }
  try {
    ids.forEach(visit)
  } catch (error) {
    errors.push((error as Error).message)
    return null
  }
  return stages
}

function matrixInstances(job: RawJob): number {
  const matrix = job.strategy?.matrix
  if (!matrix || typeof matrix !== 'object') return 1
  const keys = Object.keys(matrix).filter((key) => key !== 'include' && key !== 'exclude')
  let combos: Record<string, unknown>[] = [{}]
  for (const key of keys) {
    const values = matrix[key]
    if (!Array.isArray(values)) continue
    combos = combos.flatMap((combo) => values.map((value) => ({ ...combo, [key]: value })))
  }
  if (keys.length === 0) combos = []
  const same = (a: unknown, b: unknown) => String(a) === String(b)

  const excludes = Array.isArray(matrix.exclude) ? (matrix.exclude as Record<string, unknown>[]) : []
  combos = combos.filter((combo) => !excludes.some((ex) => Object.entries(ex).every(([key, value]) => same(combo[key], value))))

  const includes = Array.isArray(matrix.include) ? (matrix.include as Record<string, unknown>[]) : []
  for (const item of includes) {
    const originalKeys = Object.keys(item).filter((key) => keys.includes(key))
    const extendsExisting = originalKeys.length > 0 && combos.some((combo) => originalKeys.every((key) => same(combo[key], item[key])))
    if (!extendsExisting) combos.push(item)
  }
  return Math.max(combos.length, 1)
}

function environmentName(job: RawJob): string | undefined {
  if (typeof job.environment === 'string') return job.environment
  if (job.environment && typeof job.environment === 'object') return job.environment.name
  return undefined
}

function buildGithubContext(workflow: ParsedWorkflow, scenario: WorkflowScenario): Record<string, unknown> {
  if (scenario.event === 'pull_request') {
    return {
      event_name: 'pull_request',
      ref: 'refs/pull/1/merge',
      ref_name: '1/merge',
      ref_type: 'branch',
      base_ref: scenario.baseRef ?? 'main',
      head_ref: 'feature',
      event: { pull_request: { head: { repo: { fork: Boolean(scenario.fork) } } } }
    }
  }
  const ref = scenario.ref ?? 'refs/heads/main'
  const isTag = ref.startsWith('refs/tags/')
  const inputs = workflow.on.workflow_dispatch?.inputs ?? {}
  return {
    event_name: scenario.event,
    ref,
    ref_name: ref.replace(/^refs\/(heads|tags)\//, ''),
    ref_type: isTag ? 'tag' : 'branch',
    base_ref: '',
    head_ref: '',
    event: scenario.event === 'workflow_dispatch' ? { inputs: { ...defaultInputs(inputs), ...scenario.inputs } } : {}
  }
}

function defaultInputs(inputs: Record<string, { default?: unknown }>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(inputs).map(([name, config]) => [name, config?.default ?? '']))
}

/** 포크 PR 은 GITHUB_TOKEN 말고는 시크릿이 비어 있다 */
function secretsContext(fork: boolean): Record<string, unknown> {
  return new Proxy({} as Record<string, unknown>, {
    get: (_target, key) => (typeof key !== 'string' ? undefined : key === 'GITHUB_TOKEN' || !fork ? '***' : '')
  })
}

const STATUS_LABEL: Record<JobStatus, string> = { success: '성공', failure: '실패', skipped: '건너뜀', waiting: '승인 대기' }
export { STATUS_LABEL }

export function simulateWorkflow(source: string, fileName: string, scenario: WorkflowScenario): SimulationResult {
  const { workflow, error } = parseWorkflow(source, fileName)
  if (!workflow) return { triggered: false, reason: 'YAML 오류', jobs: [], errors: [error!] }

  const trigger = isTriggered(workflow, scenario)
  if (!trigger.triggered) return { triggered: false, reason: trigger.reason, jobs: [], errors: [] }

  const errors: string[] = []
  const stages = computeStages(workflow, errors)
  if (!stages) return { triggered: true, reason: trigger.reason, jobs: [], errors }

  const github = buildGithubContext(workflow, scenario)
  const inputs = scenario.event === 'workflow_dispatch'
    ? { ...defaultInputs(workflow.on.workflow_dispatch?.inputs ?? {}), ...scenario.inputs }
    : {}
  const secrets = secretsContext(Boolean(scenario.fork && scenario.event === 'pull_request'))

  const order = Object.keys(workflow.jobs).sort((a, b) => stages.get(a)! - stages.get(b)!)
  const results = new Map<string, SimulatedJob>()
  const undetermined = new Set<string>()

  for (const id of order) {
    const job = workflow.jobs[id]
    const deps = needsOf(job)
    if (deps.some((dep) => undetermined.has(dep))) {
      undetermined.add(id)
      continue
    }
    const depResults = deps.map((dep) => results.get(dep)!)
    const base = { id, instances: matrixInstances(job), stage: stages.get(id)! }

    const waitingDep = depResults.find((dep) => dep.status === 'waiting')
    if (waitingDep) {
      results.set(id, { ...base, status: 'waiting', reason: `needs: ${waitingDep.id} 승인 대기` })
      continue
    }

    const failedDep = depResults.find((dep) => dep.status === 'failure')
    // failure() 는 조상 job 중 하나라도 실패하면 참 (GitHub 와 같음)
    const ancestorFailed = (jobId: string, seen = new Set<string>()): boolean =>
      needsOf(workflow.jobs[jobId]).some((dep) => {
        if (seen.has(dep)) return false
        seen.add(dep)
        return results.get(dep)?.status === 'failure' || ancestorFailed(dep, seen)
      })
    const skippedDep = depResults.find((dep) => dep.status === 'skipped')
    const context: ExpressionContext = {
      github,
      inputs,
      needs: Object.fromEntries(depResults.map((dep) => [dep.id, { result: dep.status === 'waiting' ? 'skipped' : dep.status }])),
      secrets,
      matrix: {},
      status: { success: !failedDep && !skippedDep, failure: ancestorFailed(id), cancelled: false }
    }

    let condition = true
    const rawIf = job.if
    const ifText = rawIf === undefined || rawIf === null ? 'success()' : String(rawIf)
    if (typeof rawIf === 'boolean') {
      condition = context.status.success && rawIf
    } else if (/\bsecrets\./.test(ifText)) {
      // GitHub 는 job 의 if 에서 secrets 문맥을 허용하지 않는다 (워크플로 자체가 거부됨)
      errors.push(`job '${id}' 의 if 에는 secrets 를 쓸 수 없습니다 (GitHub 가 워크플로를 거부합니다). 포크 PR 은 github.event.pull_request.head.repo.fork 로 거르세요.`)
      undetermined.add(id)
      continue
    } else {
      const evaluated = evaluateExpression(ifText, context)
      if (evaluated.error) {
        errors.push(evaluated.error)
        undetermined.add(id)
        continue
      }
      condition = isTruthy(evaluated.value)
      // 상태 함수가 없으면 success() && (조건) 으로 본다
      if (!usesStatusFunction(ifText)) condition = context.status.success && condition
    }

    if (!condition) {
      // success() 만 쓰거나 상태 함수가 없으면, 앞 job 결과가 건너뛴 이유다
      const dependsOnSuccess = !/\b(failure|always|cancelled)\s*\(/.test(ifText)
      const reason = failedDep && dependsOnSuccess
        ? `needs: ${failedDep.id} 실패`
        : skippedDep && dependsOnSuccess
          ? `needs: ${skippedDep.id} 건너뜀`
          : `if 조건이 거짓: ${stripExpression(ifText)}`
      results.set(id, { ...base, status: 'skipped', reason })
      continue
    }

    const environment = environmentName(job)
    if (environment && scenario.protectedEnvironments?.includes(environment) && !scenario.approved?.includes(environment)) {
      results.set(id, { ...base, status: 'waiting', reason: `${environment} 환경 승인 대기` })
      continue
    }
    if (scenario.failJobs?.includes(id)) {
      results.set(id, { ...base, status: 'failure', reason: '이 시나리오에서 실패한다고 가정' })
      continue
    }
    results.set(id, { ...base, status: 'success' })
  }

  return { triggered: true, reason: trigger.reason, jobs: [...results.values()], errors }
}
