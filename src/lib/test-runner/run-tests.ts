import { createModuleLoader } from './loader'
import { createTestRuntime } from './runtime'
import { attachFakeTimers } from './timers'
import type { TestRunResult } from './types'

export interface RunTestsInput {
  /** 학습자 테스트 파일 내용 (TS) */
  testSource: string
  /** 예: 'src/cart.test.ts' (상대 import 기준 경로) */
  testPath: string
  /** 프로젝트 기준 경로 → TS 소스. 예: { 'src/cart.ts': '...' } */
  modules: Record<string, string>
  /** ISO 문자열. 주면 실행 동안 Date 가 이 시각에서 시작한다 */
  systemTime?: string
  /** 주면 같은 describe 안 테스트 순서를 섞는다 */
  shuffleSeed?: number
  /** 기본 2000 */
  perTestTimeoutMs?: number
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** 테스트 파일 하나를 새 모듈 환경에서 실행한다 (실행마다 모듈 상태가 새로 만들어진다) */
export async function runTests(input: RunTestsInput): Promise<TestRunResult> {
  const runtime = createTestRuntime()
  const loader = createModuleLoader({ modules: input.modules, vitestModule: runtime.vitestModule })

  runtime.setModuleMocker((specifier, factory) => {
    if (typeof factory !== 'function') {
      throw new Error('vi.mock 은 두 번째 인자로 가짜 모듈을 돌려주는 함수를 함께 써야 합니다. 예: vi.mock(\'./mailer\', () => ({ sendMail: vi.fn() }))')
    }
    loader.registerMock(input.testPath, specifier, factory)
  })

  // 테스트 파일을 불러오기 전에 걸어야 파일 맨 위의 new Date() 도 systemTime 을 따른다
  const timers = attachFakeTimers(runtime, input.systemTime)
  try {
    try {
      loader.runEntry(input.testPath, input.testSource)
    } catch (error) {
      return { tests: [], loadError: message(error) }
    }
    const tests = await runtime.run({ perTestTimeoutMs: input.perTestTimeoutMs, shuffleSeed: input.shuffleSeed })
    return { tests }
  } catch (error) {
    return { tests: [], loadError: message(error) }
  } finally {
    timers.dispose()
  }
}
