/**
 * 워크플로 YAML 을 읽어 on · jobs 를 다루기 쉬운 모양으로 바꾼다.
 */
import YAML from 'yaml'
import type { NormalizedTriggers, ParsedWorkflow, RawJob, TriggerConfig } from './types'

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 문자열 하나 또는 배열 → 문자열 배열 */
export function toStringList(value: unknown): string[] | undefined {
  if (value === undefined || value === null) return undefined
  return (Array.isArray(value) ? value : [value]).map(String)
}

function normalizeTriggerConfig(value: unknown): TriggerConfig {
  if (!isObject(value)) return {}
  const config: TriggerConfig = {}
  for (const key of ['branches', 'branches-ignore', 'tags', 'tags-ignore', 'paths', 'paths-ignore'] as const) {
    const list = toStringList(value[key])
    if (list) config[key] = list
  }
  if (isObject(value.inputs)) config.inputs = value.inputs as TriggerConfig['inputs']
  return config
}

function normalizeOn(value: unknown): NormalizedTriggers | null {
  if (typeof value === 'string') return { [value]: {} }
  if (Array.isArray(value)) return Object.fromEntries(value.map((event) => [String(event), {}]))
  if (isObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([event, config]) => [event, normalizeTriggerConfig(config)]))
  }
  return null
}

/** 자주 나오는 YAML 오류 코드 → 한국어 설명 */
const ERROR_MESSAGES: Record<string, string> = {
  TAB_AS_INDENT: '들여쓰기에 탭 문자를 쓸 수 없습니다. 공백으로 바꾸세요.',
  BAD_INDENT: '들여쓰기가 맞지 않습니다. 같은 깊이의 항목은 공백 수를 똑같이 맞추세요.',
  DUPLICATE_KEY: '같은 키가 두 번 있습니다.',
  MISSING_CHAR: '닫는 따옴표나 괄호가 빠졌습니다.',
  MULTILINE_IMPLICIT_KEY: '키 뒤에 콜론(:)이 빠졌거나, 값이 여러 줄로 나뉘었습니다.',
  BLOCK_AS_IMPLICIT_KEY: "키 뒤에 콜론(:)이 빠졌거나 들여쓰기가 맞지 않습니다. 값 안에 ': ' 가 있다면 값 전체를 따옴표로 감싸세요.",
  UNEXPECTED_TOKEN: '예상하지 못한 글자가 있습니다.',
  TAG_RESOLVE_FAILED: '! 로 시작하는 값은 YAML 태그로 읽힙니다. ${{ !… }} 처럼 ${{ }} 로 감싸세요.'
}

/** YAML 오류의 원인만 남긴다 (코드 조각 · 위치 표시는 줄 번호로 대신) */
function errorReason(error: Error & { code?: string }): string {
  if (error.code && ERROR_MESSAGES[error.code]) return ERROR_MESSAGES[error.code]
  return error.message.split('\n')[0].replace(/ at line \d+, column \d+:?$/, '').trim()
}

export function parseYaml(source: string, fileName: string): { value?: unknown; error?: string } {
  try {
    const doc = YAML.parseDocument(source)
    // GitHub 도 모르는 태그는 거부한다. 대부분 if: !조건 처럼 ! 로 시작하는 값을 감싸지 않은 경우다
    const first = doc.errors[0] ?? doc.warnings.find((warning) => warning.code === 'TAG_RESOLVE_FAILED')
    if (first) {
      const line = first.linePos?.[0]?.line ?? 1
      return { error: `${fileName} 의 YAML 을 읽을 수 없습니다: ${line}번째 줄 — ${errorReason(first)}` }
    }
    return { value: doc.toJS() }
  } catch (error) {
    return { error: `${fileName} 의 YAML 을 읽을 수 없습니다: 1번째 줄 — ${errorReason(error as Error)}` }
  }
}

export function parseWorkflow(source: string, fileName: string): { workflow?: ParsedWorkflow; error?: string } {
  const { value, error } = parseYaml(source, fileName)
  if (error) return { error }
  if (value === null || value === undefined) return { error: `${fileName} 이 비어 있습니다 (주석만 있습니다). on 과 jobs 를 작성하세요.` }
  if (!isObject(value)) return { error: `${fileName} 은 on · jobs 를 가진 객체여야 합니다.` }

  // YAML 1.1 처럼 on 이 true 로 읽힌 경우도 on 으로 본다
  const onValue = 'on' in value ? value.on : value.true
  const on = normalizeOn(onValue)
  if (!on) return { error: `${fileName} 에 on (언제 실행할지) 이 없습니다.` }

  if (!isObject(value.jobs) || Object.keys(value.jobs).length === 0) {
    return { error: `${fileName} 에 jobs (실행할 작업) 가 없습니다.` }
  }
  const jobs: Record<string, RawJob> = {}
  for (const [id, job] of Object.entries(value.jobs)) {
    if (!isObject(job)) return { error: `${fileName} 의 job '${id}' 이 객체가 아닙니다.` }
    jobs[id] = job as RawJob
  }
  return { workflow: { on, jobs, raw: value } }
}
