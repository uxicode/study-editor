/**
 * 학습자 TS 소스를 CommonJS 로 바꿔 실행하는 작은 모듈 로더.
 * - TS 문법 제거와 import → require 변환은 sucrase 가 한다.
 * - 'vitest' 와 modules 에 있는 파일만 불러올 수 있다.
 * - vi.mock(...) 호출은 Vitest 처럼 다른 import 보다 먼저 실행되도록 끌어올린다.
 */
import { transform } from 'sucrase'

export interface LoaderOptions {
  /** 프로젝트 기준 경로 → TS 소스 */
  modules: Record<string, string>
  /** import 'vitest' 가 돌려줄 객체 */
  vitestModule: Record<string, unknown>
}

export interface ModuleLoader {
  /** 파일 하나를 실행한다 (테스트 파일 진입점) */
  runEntry(path: string, source: string): void
  /** vi.mock 이 부르는 곳: 경로를 기준 파일에서 풀어 가짜 모듈 팩토리를 등록한다 */
  registerMock(fromPath: string, specifier: string, factory: () => unknown): void
}

const EXTENSIONS = ['', '.ts', '.tsx', '.js', '/index.ts', '/index.js']

function dirname(path: string): string {
  const index = path.lastIndexOf('/')
  return index === -1 ? '' : path.slice(0, index)
}

function normalize(path: string): string {
  const parts: string[] = []
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') parts.pop()
    else parts.push(part)
  }
  return parts.join('/')
}

export function compileModule(source: string, filePath: string): string {
  try {
    return transform(source, { transforms: ['typescript', 'imports'], filePath, production: true }).code
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`${filePath} 문법 오류: ${message}`)
  }
}

/** code[openIndex] 가 '(' 일 때 짝이 맞는 ')' 위치 (문자열 · 템플릿 안 괄호는 무시) */
function matchParen(code: string, openIndex: number): number {
  let depth = 0
  let quote: string | null = null
  for (let i = openIndex; i < code.length; i++) {
    const ch = code[i]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') quote = ch
    else if (ch === '(') depth++
    else if (ch === ')' && --depth === 0) return i
  }
  return -1
}

/**
 * 변환된 코드에서 `<vitest 변수>.vi.mock(...)` 문장을 꺼내 vitest require 바로 뒤로 옮긴다.
 * vitest require 도 맨 위로 올려, 다른 모듈보다 먼저 가짜 모듈이 등록되게 한다.
 */
export function hoistViMock(code: string): string {
  const requireMatch = code.match(/(?:var|let|const)\s+(\w+)\s*=\s*require\(\s*['"]vitest['"]\s*\);?/)
  if (!requireMatch || requireMatch.index === undefined) return code

  const vitestVar = requireMatch[1]
  let rest = code.slice(0, requireMatch.index) + code.slice(requireMatch.index + requireMatch[0].length)
  const marker = `${vitestVar}.vi.mock(`
  const mocks: string[] = []

  let at = rest.indexOf(marker)
  while (at !== -1) {
    const close = matchParen(rest, at + marker.length - 1)
    if (close === -1) break
    let end = close + 1
    if (rest[end] === ';') end++
    mocks.push(rest.slice(at, end))
    rest = rest.slice(0, at) + rest.slice(end)
    at = rest.indexOf(marker)
  }

  // "use strict" 와 __esModule 표시는 맨 위에 그대로 둔다
  const prologue = rest.match(/^\s*(?:"use strict";)?/)?.[0] ?? ''
  return `${prologue}${requireMatch[0]}\n${mocks.join('\n')}\n${rest.slice(prologue.length)}`
}

export function createModuleLoader(options: LoaderOptions): ModuleLoader {
  const cache = new Map<string, unknown>()
  const mocks = new Map<string, () => unknown>()

  function resolve(fromPath: string, specifier: string): string {
    if (!specifier.startsWith('.')) {
      throw new Error(`이 실습에서는 '${specifier}' 모듈을 쓸 수 없습니다. 'vitest' 와 실습 파일만 import 할 수 있습니다.`)
    }
    const base = normalize(`${dirname(fromPath)}/${specifier}`)
    for (const ext of EXTENSIONS) {
      if (mocks.has(base + ext) || (base + ext) in options.modules) return base + ext
    }
    // 가짜 모듈은 파일이 없어도 등록할 수 있게 확장자 없는 경로를 쓴다
    return base
  }

  function load(path: string): unknown {
    if (cache.has(path)) return cache.get(path)

    const factory = mocks.get(path)
    if (factory) {
      const mocked = factory()
      cache.set(path, mocked)
      return mocked
    }

    const source = options.modules[path]
    if (source === undefined) throw new Error(`'${path}' 파일을 찾을 수 없습니다.`)
    return execute(path, source)
  }

  function execute(path: string, source: string): unknown {
    const code = hoistViMock(compileModule(source, path))
    const module = { exports: {} as Record<string, unknown> }
    cache.set(path, module.exports)

    const require = (specifier: string): unknown => {
      if (specifier === 'vitest') return options.vitestModule
      const resolved = resolve(path, specifier)
      if (!mocks.has(resolved) && !(resolved in options.modules)) {
        throw new Error(`'${specifier}' 파일을 찾을 수 없습니다. import 경로를 확인하세요.`)
      }
      return load(resolved)
    }

    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const run = new Function('require', 'module', 'exports', code)
    run(require, module, module.exports)
    cache.set(path, module.exports)
    return module.exports
  }

  return {
    runEntry: (path, source) => {
      execute(path, source)
    },
    registerMock: (fromPath, specifier, factory) => {
      const resolved = resolve(fromPath, specifier)
      mocks.set(resolved, factory)
      cache.delete(resolved)
    }
  }
}
