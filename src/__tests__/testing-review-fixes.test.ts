import { describe, it, expect, vi } from 'vitest'
import { CURRICULUMS } from '@/data/curriculum-steps'
import { gradeTestSuite } from '@/lib/test-runner'
import { createTestRuntime } from '@/lib/test-runner/runtime'
import { useValidator } from '@/composables/use-validator'
import { detectCodeSnippetType } from '@/utils/code-snippet-processor'
import { findTargetFile } from '@/utils/file-applier'
import { stripComments } from '@/utils/strip-comments'
import { requiresLogin } from '@/utils/step-lock'

const steps = CURRICULUMS.find((c) => c.id === 'testing')!.steps
const stepOf = (id: string) => steps.find((s) => s.id === id)!

describe('stripComments', () => {
  it('주석만 지우고 문자열 · 정규식 안의 // 는 남긴다', () => {
    const source = `const a = 'http://x' // vi.fn(\n/* vi.fn(\n */const b = \`//t\`\nconst c = /https:\\/\\//; keep()`
    const result = stripComments(source, 'src/a.ts')
    expect(result).not.toContain('vi.fn(')
    for (const kept of ["'http://x'", '`//t`', 'const b', '/https:\\/\\//; keep()']) expect(result).toContain(kept)
  })

  it('.env 의 주소는 남기고 # 주석 줄은 지운다', () => {
    expect(stripComments('# A=1\nB="mysql://h/db"', '.env.test')).toBe('\nB="mysql://h/db"')
    expect(stripComments('a: 1 # x\n# y', 'a.yml')).toBe('a: 1 \n')
  })
})

describe('정적 검사는 초기 파일의 주석으로 통과되지 않는다', () => {
  it.each([
    ['test-1-4', 'describe 로'], ['test-1-5', 'test.each'], ['test-2-2', 'vi.fn()'], ['test-2-3', 'vi.spyOn'],
    ['test-2-6', 'vi.useFakeTimers'], ['test-2-final', 'vi.fn()'], ['test-4-1', 'SELECT DATABASE()']
  ])('%s', async (id, message) => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const step = stepOf(id)
    const files = step.initialFiles.map((f) => ({ ...f }))
    const result = await useValidator().validateStep(step, files as any, { success: true, output: '', logs: ['Mock Runtime'] })
    log.mockRestore()
    expect(result.errors.some((e) => e.type === 'static' && e.message.includes(message))).toBe(true)
  })

  it('정적 검사가 있는 스텝은 모두 주석을 무시한다', () => {
    for (const step of steps.filter((s) => s.validator.staticChecks.length > 0)) {
      expect(step.validator.ignoreComments, step.id).toBe(true)
    }
  })
})

describe('TDD 채점', () => {
  const spec = {
    testFile: 'src/a.test.ts',
    modules: { 'src/a.ts': `export const f = (s: string) => s.trim().replace('_', '')` },
    learnerModules: ['src/a.ts'],
    mutants: [{ description: '공백을 안 지움', modules: { 'src/a.ts': `export const f = (s: string) => s.replace('_', '')` } }]
  }
  const learner = { path: 'src/a.ts', content: 'export const f = (s: string) => s.trim()' }
  const head = `import { test, expect } from 'vitest'\nimport { f } from './a'\n`
  const DISAGREE = `test('밑줄 유지', () => { expect(f('a_b')).toBe('a_b') })\n`

  it('기준 구현과 어긋난 테스트는 버그를 잡은 것으로 세지 않는다', async () => {
    const { errors, report } = await gradeTestSuite(spec, [learner, { path: spec.testFile, content: head + DISAGREE }])
    expect(report.mutants[0].caught).toBe(false)
    expect(errors.at(-1)).toContain('밑줄 유지')
  })

  it('어긋난 테스트가 있어도 다른 테스트가 잡으면 통과한다', async () => {
    const content = head + DISAGREE + `test('공백', () => { expect(f(' a ')).toBe('a') })`
    expect((await gradeTestSuite(spec, [learner, { path: spec.testFile, content }])).errors).toEqual([])
  })
})

it('beforeAll 이 실패하면 중첩 describe 의 테스트도 실패로 남고, skip 은 빠진다', async () => {
  const runtime = createTestRuntime()
  const { describe: d, test, beforeAll } = runtime.vitestModule as Record<string, any>
  test('ok', () => undefined)
  d('o', () => {
    beforeAll(() => { throw new Error('준비 실패') })
    test('t', () => undefined)
    d('in', () => {
      test('n', () => undefined)
      test.skip('s', () => undefined)
    })
  })
  const results = await runtime.run()
  expect(results.map((r) => [r.name, r.passed])).toEqual([['ok', true], ['o > t', false], ['o > in > n', false]])
  expect(results[2].error).toContain('준비 실패')
})

it('테스트 코스는 2번째 묶음부터 로그인이 필요하고, 기존 주차 규칙은 그대로다', () => {
  for (const step of steps) expect(requiresLogin(step.id), step.id).toBe(!step.id.startsWith('test-1-'))
  const locked = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((n) => requiresLogin(`week-${n}-1`))
  expect(locked).toEqual([2, 3, 4, 8, 9])
})

it('CI 스텝 정답은 YAML 주석 헤더를 쓰고 test.yml 에 적용된다', () => {
  const step = stepOf('test-5-final')
  const snippet = step.hints.at(-1)!.codeSnippet!
  expect(snippet).not.toMatch(/^\s*\/\//m)
  expect(findTargetFile(detectCodeSnippetType(snippet)!.targetFile, step.initialFiles as any)?.name).toBe('test.yml')
})
