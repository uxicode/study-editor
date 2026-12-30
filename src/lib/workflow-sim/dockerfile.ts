import { matchGlob } from './glob'

export interface DockerInstruction {
  /** 대문자로 맞춘 명령 이름 (FROM, RUN, COPY …) */
  instruction: string
  args: string
  /** 이 명령이 속한 단계 이름 — AS 이름, 없으면 0, 1 … */
  stage: string
  /** 명령이 시작하는 줄 번호 (1 부터) */
  line: number
}

export interface DockerScenario {
  name: string
  changedFiles: string[]
}

export interface DockerCacheResult {
  /** rebuildFrom: 다시 빌드가 시작되는 줄 번호, null 이면 전부 캐시 */
  stages: { stage: string; rebuildFrom: number | null; /** 다시 빌드가 시작되는 명령 (화면 표시용) */ rebuildInstruction?: string }[]
  finalStage: string
  finalInstructions: DockerInstruction[]
}

/** Dockerfile 을 명령 단위로 나눈다 — 주석 · 빈 줄 · \ 이어쓰기 · 소문자 명령을 처리한다 */
export function parseDockerfile(source: string): {
  instructions: DockerInstruction[]
  stages: string[]
  errors: string[]
} {
  const lines = source.split(/\r?\n/)
  const instructions: DockerInstruction[] = []
  const stages: string[] = []
  const errors: string[] = []
  let current: { text: string; line: number } | null = null

  const flush = () => {
    if (!current) return
    const match = current.text.trim().match(/^(\S+)\s*([\s\S]*)$/)
    const entry = current
    current = null
    if (!match) return
    const instruction = match[1].toUpperCase()
    const args = match[2].trim()
    if (instruction === 'FROM') {
      const alias = args.match(/\s+as\s+(\S+)\s*$/i)
      stages.push(alias ? alias[1] : String(stages.length))
    } else if (stages.length === 0) {
      if (instruction !== 'ARG') {
        errors.push(`Dockerfile 은 FROM 으로 시작해야 합니다 (${entry.line}번째 줄: ${instruction})`)
      }
      return
    }
    instructions.push({ instruction, args, stage: stages[stages.length - 1] ?? '0', line: entry.line })
  }

  lines.forEach((raw, index) => {
    const trimmed = raw.trim()
    if (!current && (trimmed === '' || trimmed.startsWith('#'))) return
    if (current && trimmed.startsWith('#')) return
    const continues = /\\\s*$/.test(raw)
    const piece = continues ? raw.replace(/\\\s*$/, '') : raw
    if (current) current.text += ' ' + piece.trim()
    else current = { text: piece, line: index + 1 }
    if (!continues) flush()
  })
  flush()

  if (instructions.length === 0 && errors.length === 0) errors.push('Dockerfile 에 FROM 이 없습니다.')
  return { instructions, stages, errors }
}

function parseIgnore(dockerignore: string | undefined): string[] {
  return (dockerignore ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
}

function normalizePath(path: string): string {
  return path.replace(/^\.\//, '').replace(/\/+$/, '')
}

/** .dockerignore 에 걸리면 빌드 컨텍스트에 들어가지 않는다 — 뒤에 나온 규칙이 이긴다 */
function isIgnored(file: string, patterns: string[]): boolean {
  let ignored = false
  for (const raw of patterns) {
    const negated = raw.startsWith('!')
    const pattern = normalizePath(negated ? raw.slice(1) : raw)
    if (matchGlob(pattern, file) || file.startsWith(pattern + '/')) ignored = !negated
  }
  return ignored
}

/** COPY · ADD 의 원본 경로 목록 (옵션과 마지막 대상 경로 제외) */
function copySources(args: string): { from?: string; sources: string[] } {
  let rest = args
  let from: string | undefined
  const flags = rest.match(/^(--\S+\s+)*/)?.[0] ?? ''
  const fromFlag = flags.match(/--from=(\S+)/)
  if (fromFlag) from = fromFlag[1]
  rest = rest.slice(flags.length).trim()
  let parts: string[]
  if (rest.startsWith('[')) {
    try {
      parts = JSON.parse(rest) as string[]
    } catch {
      parts = rest.split(/\s+/)
    }
  } else {
    parts = rest.split(/\s+/)
  }
  return { from, sources: parts.slice(0, -1) }
}

function sourceMatches(source: string, file: string): boolean {
  const pattern = normalizePath(source)
  if (pattern === '' || pattern === '.') return true
  return matchGlob(pattern, file) || file.startsWith(pattern + '/')
}

/** 바뀐 파일 목록으로 각 단계가 몇 번째 줄부터 다시 빌드되는지 계산한다 */
export function simulateDockerCache(
  source: string,
  dockerignore: string | undefined,
  scenario: DockerScenario
): DockerCacheResult {
  const { instructions, stages } = parseDockerfile(source)
  const ignore = parseIgnore(dockerignore)
  const dockerfileChanged = scenario.changedFiles.some((file) => /(^|\/)Dockerfile$/.test(file))
  const changed = scenario.changedFiles.map(normalizePath).filter((file) => !isIgnored(file, ignore))
  const rebuilt = new Map<string, number | null>()

  const result = stages.map((stage, index) => {
    const own = instructions.filter((item) => item.stage === stage)
    let rebuildFrom: number | null = null
    for (const item of own) {
      if (dockerfileChanged) {
        rebuildFrom = item.line
        break
      }
      if (item.instruction === 'FROM') {
        const base = item.args.split(/\s+/).find((part) => !part.startsWith('--'))
        if (base && rebuilt.get(base) != null) {
          rebuildFrom = item.line
          break
        }
        continue
      }
      if (item.instruction !== 'COPY' && item.instruction !== 'ADD') continue
      const { from, sources } = copySources(item.args)
      const invalidated = from !== undefined
        ? (rebuilt.get(from) ?? rebuilt.get(stages[Number(from)] ?? '')) != null
        : changed.some((file) => sources.some((src) => sourceMatches(src, file)))
      if (invalidated) {
        rebuildFrom = item.line
        break
      }
    }
    rebuilt.set(stage, rebuildFrom)
    rebuilt.set(String(index), rebuildFrom)
    const start = own.find((item) => item.line === rebuildFrom)
    return start ? { stage, rebuildFrom, rebuildInstruction: `${start.instruction} ${start.args}` } : { stage, rebuildFrom }
  })

  const finalStage = stages[stages.length - 1] ?? '0'
  return {
    stages: result,
    finalStage,
    finalInstructions: instructions.filter((item) => item.stage === finalStage)
  }
}
