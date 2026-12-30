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

/** 처리되지 않은 프라미스 거부를 듣기 시작하고, 그만 듣는 함수를 돌려준다 */
export type WatchRejections = (onRejection: (reason: unknown) => void) => () => void

export const UNHANDLED_TEST_NAME = '처리되지 않은 에러'

const REJECTION_WAIT_MS = 20

// 가짜 타이머와 상관없이 진짜 시간으로 기다린다
const realSetTimeout = globalThis.setTimeout.bind(globalThis)

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * 테스트 파일 하나를 새 모듈 환경에서 실행한다 (실행마다 모듈 상태가 새로 만들어진다)
 * @param watchRejections 주면 아무도 처리하지 않은 프라미스 거부도 실패로 기록한다 (Vitest 와 같음)
 */
export async function runTests(input: RunTestsInput, watchRejections?: WatchRejections): Promise<TestRunResult> {
  const unhandled = new Set<string>()
  const stopWatching = watchRejections?.((reason) => unhandled.add(message(reason).split('\n')[0]))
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
    // 브라우저는 거부 알림을 setTimeout(0) 보다도 늦게 보내므로 조금 기다렸다가 확인한다
    if (watchRejections) await new Promise<void>((resolve) => realSetTimeout(resolve, REJECTION_WAIT_MS))
    for (const reason of unhandled) {
      tests.push({ name: UNHANDLED_TEST_NAME, passed: false, error: `${reason} (비동기 코드에 await 를 빠뜨렸는지 확인하세요)` })
    }
    return { tests }
  } catch (error) {
    return { tests: [], loadError: message(error) }
  } finally {
    timers.dispose()
    stopWatching?.()
  }
}
