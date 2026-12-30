import { describe, it, expect } from 'vitest'
import type { CurriculumStep } from '@/types/curriculum'
import { CURRICULUMS, CURRICULUM_STEPS } from '@/data/curriculum-steps'
import { gradeTestSuite, runTests } from '@/lib/test-runner'

const ALL_GROUP_TITLES = [
  '1 · 기초: 단위 테스트',
  '2 · 중급: 테스트 더블과 비동기',
  '3 · API 테스트 (Fastify)',
  '4 · DB 테스트 (Prisma + 로컬 MySQL)',
  '5 · 고급: 테스트 전략'
]

const testing = CURRICULUMS.find((c) => c.id === 'testing')
const suiteSteps = (testing?.steps ?? []).filter((s) => s.validator.testSuite)

/** 정답 예시(마지막 힌트)를 `// 경로` 헤더로 나눈 파일별 내용 */
function answerFiles(step: CurriculumStep): Record<string, string> {
  const snippet = step.hints[step.hints.length - 1]?.codeSnippet ?? ''
  const paths = new Set(step.initialFiles.map((f) => f.path))
  const files: Record<string, string> = {}
  let current: string | null = null
  for (const line of snippet.split('\n')) {
    const header = line.match(/^(?:\/\/|#) (\S+)$/)
    if (header && paths.has(header[1])) {
      current = header[1]
      files[current] = ''
      continue
    }
    if (current) files[current] += line + '\n'
  }
  return files
}

/** 정답 예시의 테스트 파일 내용 */
function answerOf(step: CurriculumStep): string {
  return answerFiles(step)[step.validator.testSuite!.testFile] ?? ''
}

/** 초기 파일에 정답 예시(테스트 파일 · TDD 구현)를 덮어쓴 파일 목록. testContent 를 주면 테스트 파일만 그것으로 바꾼다 */
function filesWith(step: CurriculumStep, testContent?: string) {
  const spec = step.validator.testSuite!
  const answer = answerFiles(step)
  return step.initialFiles.map((f) => {
    if (f.path === spec.testFile) return { path: f.path, content: testContent ?? answer[f.path] ?? f.content }
    if (spec.learnerModules?.includes(f.path)) return { path: f.path, content: answer[f.path] ?? f.content }
    return { path: f.path, content: f.content }
  })
}

describe('테스트 코드 익히기 코스', () => {
  it('testing 코스는 focus8 다음에 있고 묶음 제목이 맞다', () => {
    const ids = CURRICULUMS.map((c) => c.id)
    expect(ids.indexOf('testing')).toBe(ids.indexOf('focus8') + 1)
    expect(testing?.title).toBe('테스트 코드 익히기')
    expect(testing?.icon).toBe('🧪')
    const titles = testing?.groupTitles ?? []
    expect(titles.length).toBeGreaterThan(0)
    expect(titles).toEqual(ALL_GROUP_TITLES.slice(0, titles.length))
    expect(Object.values(testing!.levelCounts).reduce((a, b) => a + b, 0)).toBe(testing!.steps.length)
  })

  it('실제 실행으로 채점하는 스텝이 있다', () => {
    expect(suiteSteps.length).toBeGreaterThanOrEqual(6)
  })

  it('스텝 id 와 order 가 겹치지 않는다', () => {
    const ids = CURRICULUM_STEPS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    const orders = (testing?.steps ?? []).map((s) => s.order)
    expect(new Set(orders).size).toBe(orders.length)
    expect(orders.every((o) => o > 1000)).toBe(true)
  })

  it('API · DB 스텝(정규식 채점)은 채점 항목 3개 이상과 로컬 실습 안내가 있다', () => {
    const regexSteps = (testing?.steps ?? []).filter((s) => !s.validator.testSuite)
    expect(regexSteps.length).toBeGreaterThanOrEqual(9)
    for (const step of regexSteps) {
      expect(step.validator.staticChecks.length, step.id).toBeGreaterThanOrEqual(3)
      expect(step.content.localPractice, step.id).toBeTruthy()
      if (step.id.startsWith('test-4-')) {
        expect(step.content.localPractice, step.id).toContain('study_test')
        expect(step.content.localPracticeKind, step.id).not.toBe('node')
      }
    }
  })

  describe.each(suiteSteps.map((s) => [s.id, s] as const))('%s', (_id, step) => {
    const spec = step.validator.testSuite!

    it('돌연변이는 3~5개이고, 모두 정답 구현과 내용이 다르며 정상적으로 불러와진다', async () => {
      expect(spec.mutants.length).toBeGreaterThanOrEqual(3)
      expect(spec.mutants.length).toBeLessThanOrEqual(5)
      for (const mutant of spec.mutants) {
        const changed = Object.entries(mutant.modules).some(([path, source]) => spec.modules[path] !== source)
        expect(changed, mutant.description).toBe(true)
        const result = await runTests({ testSource: answerOf(step), testPath: spec.testFile, modules: { ...spec.modules, ...mutant.modules } })
        expect(result.loadError, mutant.description).toBeUndefined()
      }
    })

    it('정답 예시는 오류 없이 통과하고, 모든 돌연변이를 잡는다', async () => {
      const grade = await gradeTestSuite(spec, filesWith(step))
      expect(grade.errors).toEqual([])
      expect(grade.report.mutants.every((m) => m.caught)).toBe(true)
    })

    it('같은 동작 · 다른 구현(equivalents)은 정답과 내용이 다르고, 정답 예시는 거기서도 통과한다', async () => {
      for (const equivalent of spec.equivalents ?? []) {
        const changed = Object.entries(equivalent.modules).some(([path, source]) => spec.modules[path] !== source)
        expect(changed, equivalent.description).toBe(true)
        const result = await runTests({ testSource: answerOf(step), testPath: spec.testFile, modules: { ...spec.modules, ...equivalent.modules } })
        expect(result.loadError, equivalent.description).toBeUndefined()
        expect(result.tests.every((t) => t.passed), equivalent.description).toBe(true)
      }
    })

    it('의미 없는 테스트(expect(true).toBe(true))는 거부된다', async () => {
      const grade = await gradeTestSuite(spec, filesWith(step, `import { test, expect } from 'vitest'\ntest('t', () => { expect(true).toBe(true) })`))
      expect(grade.errors.length).toBeGreaterThan(0)
    })

    it('빈 템플릿은 통과하지 않는다', async () => {
      const grade = await gradeTestSuite(spec, step.initialFiles.map((f) => ({ path: f.path, content: f.content })))
      expect(grade.errors.length).toBeGreaterThan(0)
    })

    it('검사 대상 구현 파일은 읽기 전용으로 보여 준다 (TDD 의 학습자 구현은 제외)', () => {
      for (const path of Object.keys(spec.modules)) {
        const file = step.initialFiles.find((f) => f.path === path)
        if (spec.learnerModules?.includes(path)) continue
        expect(file?.readonly, path).toBe(true)
        expect(file?.content, path).toBe(spec.modules[path])
      }
    })
  })
})
