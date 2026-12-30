import type { ParsedWorkflow, RawJob, WorkflowStep } from './types'

const EMPTY_JOB: RawJob = { steps: [] }

/** 워크플로에서 job 을 꺼낸다 — 없으면 빈 job (구조 규칙이 바로 false 가 되도록) */
export function jobOf(wf: ParsedWorkflow, id: string): RawJob {
  return wf.jobs[id] ?? EMPTY_JOB
}

function stepsOf(job: RawJob): WorkflowStep[] {
  return Array.isArray(job.steps) ? job.steps.filter((step) => step && typeof step === 'object') : []
}

/** uses 가 이 접두사로 시작하는 첫 단계 */
export function findStep(job: RawJob, usesPrefix: string): WorkflowStep | undefined {
  return stepsOf(job).find((step) => typeof step.uses === 'string' && step.uses.startsWith(usesPrefix))
}

/** 조건에 맞는 첫 단계의 위치 (없으면 -1) */
export function stepIndex(job: RawJob, predicate: (step: WorkflowStep) => boolean): number {
  return stepsOf(job).findIndex(predicate)
}
