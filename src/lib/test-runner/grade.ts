/**
 * 테스트 작성 스텝 채점.
 * 학습자 테스트가 ① 올바른 구현에서 모두 통과하고 ② 버그를 심은 구현(돌연변이)마다 하나 이상 실패해야 정답이다.
 * ③ equivalents(같은 동작 · 다른 내부 구현)가 있으면 거기서도 모두 통과해야 한다.
 */
import type { TestSuiteSpec } from '@/types/curriculum'
import { runTests, type RunTestsInput } from './run-tests'
import { runTestsInWorker } from './run-in-worker'
import type { TestRunResult } from './types'

export interface TestSuiteReport {
  /** 정답 구현(첫 실행 조건)에서의 결과 */
  baseline: TestRunResult
  mutants: { description: string; caught: boolean }[]
}

export interface TestSuiteGrade {
  errors: string[]
  report: TestSuiteReport
}

export type TestRunner = (input: RunTestsInput) => Promise<TestRunResult>

const defaultRunner: TestRunner = (input) =>
  typeof Worker === 'undefined' ? runTests(input) : runTestsInWorker(input)

type RunCondition = NonNullable<TestSuiteSpec['runs']>[number]

function conditionLabel(condition: RunCondition): string {
  const parts: string[] = []
  if (condition.systemTime !== undefined) parts.push(`시각 ${condition.systemTime}`)
  if (condition.shuffleSeed !== undefined) parts.push(`순서 ${condition.shuffleSeed}`)
  return parts.length > 0 ? ` (${parts.join(' · ')})` : ''
}

export async function gradeTestSuite(
  spec: TestSuiteSpec,
  files: { path: string; content: string }[],
  runner: TestRunner = defaultRunner
): Promise<TestSuiteGrade> {
  const fileContent = (path: string) => files.find((f) => f.path === path)?.content ?? ''
  const testSource = fileContent(spec.testFile)

  // TDD 스텝은 학습자 구현으로 실행한다
  const baseModules: Record<string, string> = { ...spec.modules }
  for (const path of spec.learnerModules ?? []) baseModules[path] = fileContent(path)

  const run = (modules: Record<string, string>, condition: RunCondition = {}, source = testSource) =>
    runner({ testSource: source, testPath: spec.testFile, modules, ...condition })

  const conditions: RunCondition[] = spec.runs?.length ? spec.runs : [{}]
  const errors: string[] = []
  const report: TestSuiteReport = { baseline: { tests: [] }, mutants: [] }

  // 1~2. 정답 구현에서 불러오기 · 테스트 개수
  const baselines: TestRunResult[] = []
  for (const condition of conditions) baselines.push(await run(baseModules, condition))
  report.baseline = baselines[0]

  if (baselines[0].loadError) {
    return { errors: [`테스트 파일을 실행할 수 없습니다: ${baselines[0].loadError}`], report }
  }
  if (baselines[0].tests.length === 0) {
    return { errors: ['테스트가 하나도 없습니다. test(...) 또는 it(...) 로 테스트를 작성하세요.'], report }
  }

  // 3. 숨은 테스트로 학습자 구현 검사 (TDD)
  if (spec.hiddenTests) {
    const hidden = await run(baseModules, {}, spec.hiddenTests)
    if (hidden.loadError) errors.push(`구현을 불러올 수 없습니다: ${hidden.loadError}`)
    for (const test of hidden.tests) {
      if (!test.passed) errors.push(`구현이 요구사항을 만족하지 않습니다: ${test.name}`)
    }
    // 구현이 틀렸으면 그 구현에 대고 돌린 학습자 테스트 실패는 "올바른 코드인데 실패" 가 아니므로 여기서 멈춘다
    if (errors.length > 0) return { errors, report }
  }

  // 4. 모든 실행 조건에서 정답 구현은 통과해야 한다
  baselines.forEach((result, i) => {
    const label = spec.runs?.length ? conditionLabel(conditions[i]) : ''
    if (result.loadError) {
      errors.push(`테스트 파일을 실행할 수 없습니다${label}: ${result.loadError}`)
      return
    }
    for (const test of result.tests) {
      if (!test.passed) errors.push(`올바른 코드인데 실패하는 테스트가 있습니다: ${test.name}${label} — ${test.error ?? ''}`)
    }
  })
  if (errors.length > 0) return { errors, report }

  // 4-1. 같은 동작 · 다른 내부 구현에서도 모두 통과해야 동작을 검사하는 테스트다
  for (const equivalent of spec.equivalents ?? []) {
    const result = await run({ ...spec.modules, ...equivalent.modules })
    if (result.loadError || result.tests.some((test) => !test.passed)) {
      errors.push(`구현 방식만 바꿨는데 실패합니다: ${equivalent.description} — 동작이 아니라 내부 구현을 검사하고 있습니다.`)
    }
  }

  // 4-2. 돌연변이는 spec.modules 에서 만들었으므로, 학습자 구현으로 채점한 스텝은 spec.modules 에서도 돌려 본다.
  // 거기서 이미 실패하는 테스트는 돌연변이에서 실패해도 버그를 잡은 것이 아니다.
  const unreliable = new Set<string>()
  if (spec.learnerModules?.length) {
    const reference = await run(spec.modules)
    if (reference.loadError) {
      return { errors: [`테스트 파일을 기준 구현으로 실행할 수 없습니다: ${reference.loadError}`], report }
    }
    for (const test of reference.tests) if (!test.passed) unreliable.add(test.name)
  }

  // 5. 돌연변이마다 하나 이상 실패해야 버그를 잡은 것
  for (const mutant of spec.mutants) {
    const result = await run({ ...spec.modules, ...mutant.modules })
    const caught = Boolean(result.loadError) || result.tests.some((test) => !test.passed && !unreliable.has(test.name))
    report.mutants.push({ description: mutant.description, caught })
    if (!caught) errors.push(`버그를 못 잡았습니다: ${mutant.description} — 이 버그가 있는 코드에서도 모든 테스트가 통과합니다.`)
  }
  if (errors.length > 0 && unreliable.size > 0) {
    errors.push(`요구사항에 없는 동작을 검사해 채점에서 뺀 테스트가 있습니다: ${[...unreliable].join(', ')}`)
  }

  return { errors, report }
}
