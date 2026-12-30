/**
 * GitHub Actions 워크플로 시뮬레이터 타입.
 * 실제 명령은 실행하지 않고, 시나리오(이벤트 · 브랜치 · 바뀐 파일 등)에서 어떤 job 이 어떻게 도는지만 계산한다.
 */

export type WorkflowEvent = 'push' | 'pull_request' | 'workflow_dispatch'

export interface WorkflowScenario {
  /** 결과 창 · 오류 문구에 쓰는 이름. 예: '문서만 바뀐 PR' */
  name: string
  event: WorkflowEvent
  /** push: 'refs/heads/main' · 'refs/tags/v1.2.0', workflow_dispatch: 실행 브랜치 */
  ref?: string
  /** pull_request: 대상 브랜치 이름 ('main'). 이때 github.ref 는 'refs/pull/1/merge' */
  baseRef?: string
  /** 바뀐 파일 (paths 필터용). 없으면 경로 필터를 통과한 것으로 본다 */
  changedFiles?: string[]
  /** workflow_dispatch 입력 값 */
  inputs?: Record<string, string>
  /** 포크에서 온 PR → secrets 가 비어 있다 */
  fork?: boolean
  /** 이 job 들은 실행 중 실패했다고 가정 */
  failJobs?: string[]
  /** 승인자가 설정된 environment (Settings → Environments) */
  protectedEnvironments?: string[]
  /** 승인된 environment */
  approved?: string[]
}

export type JobStatus = 'success' | 'failure' | 'skipped' | 'waiting'

export interface SimulatedJob {
  id: string
  status: JobStatus
  reason?: string
  /** matrix 로 펼친 실행 수 (matrix 없으면 1) */
  instances: number
  /** needs 기준 몇 번째 단계인지 (같은 숫자는 병렬) */
  stage: number
}

export interface SimulationResult {
  triggered: boolean
  /** 실행 여부의 이유 */
  reason: string
  jobs: SimulatedJob[]
  /** 해석하지 못한 문법 · YAML 오류 · 잘못된 needs 등 */
  errors: string[]
}

/** on 의 이벤트별 설정 (필터 · 입력) */
export interface TriggerConfig {
  branches?: string[]
  'branches-ignore'?: string[]
  tags?: string[]
  'tags-ignore'?: string[]
  paths?: string[]
  'paths-ignore'?: string[]
  inputs?: Record<string, { description?: string; required?: boolean; default?: unknown; type?: string }>
}

/** 이벤트 이름 → 설정 (설정 없이 이벤트만 쓴 경우 빈 객체) */
export type NormalizedTriggers = Record<string, TriggerConfig>

export interface WorkflowStep {
  name?: string
  uses?: string
  run?: string
  with?: Record<string, unknown>
  env?: Record<string, unknown>
  if?: string
  [key: string]: unknown
}

export interface RawJob {
  'runs-on'?: unknown
  needs?: string | string[]
  if?: string | boolean
  steps?: WorkflowStep[]
  strategy?: { matrix?: Record<string, unknown>; 'fail-fast'?: boolean; [key: string]: unknown }
  environment?: string | { name?: string; url?: string }
  services?: Record<string, Record<string, unknown>>
  env?: Record<string, unknown>
  permissions?: unknown
  'timeout-minutes'?: number
  [key: string]: unknown
}

export interface ParsedWorkflow {
  on: NormalizedTriggers
  jobs: Record<string, RawJob>
  /** YAML 을 그대로 읽은 객체 (구조 검사용) */
  raw: Record<string, unknown>
}
