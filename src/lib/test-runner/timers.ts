/**
 * vi.useFakeTimers · vi.setSystemTime 등 시간 관련 vi API.
 * Vitest 가 내부에서 쓰는 @sinonjs/fake-timers 로 구현한다.
 */
import FakeTimers, { type InstalledClock } from '@sinonjs/fake-timers'
import type { TestRuntime } from './runtime'

// Vitest 기본값과 같다 (nextTick · queueMicrotask 는 진짜로 둔다)
const TO_FAKE: FakeTimers.FakeMethod[] = [
  'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'Date'
]

export interface TimerControl {
  /** 실행이 끝나면 부른다 (설치된 가짜 시계를 모두 해제) */
  dispose(): void
}

/**
 * @param systemTime 주면 실행 동안 Date 가 이 시각에서 시작해 진짜 시간만큼 흐른다
 */
export function attachFakeTimers(runtime: TestRuntime, systemTime?: string): TimerControl {
  const timers = FakeTimers.withGlobal(globalThis)
  /** 실행 전체에 걸린 Date 시계 (systemTime 입력) */
  let runClock: InstalledClock | null = null
  /** 테스트 안에서 vi.useFakeTimers 또는 vi.setSystemTime 으로 건 시계 */
  let testClock: InstalledClock | null = null
  let testClockFakesTimers = false

  const installRunClock = () => {
    // 이미 걸려 있으면 그대로 둔다 (useRealTimers 를 가짜 타이머 없이 불러도 두 번 설치하지 않게)
    if (systemTime !== undefined && !runClock && !testClock) {
      runClock = timers.install({ now: new Date(systemTime), toFake: ['Date'], shouldAdvanceTime: true })
    }
  }
  const uninstallRunClock = () => {
    runClock?.uninstall()
    runClock = null
  }
  const uninstallTestClock = () => {
    testClock?.uninstall()
    testClock = null
    testClockFakesTimers = false
  }
  const installTestClock = (fakeTimers: boolean, now = Date.now()) => {
    uninstallTestClock()
    uninstallRunClock()
    testClock = timers.install({ now, toFake: fakeTimers ? TO_FAKE : ['Date'] })
    testClockFakesTimers = fakeTimers
  }
  const requireFakeTimers = (name: string): InstalledClock => {
    if (!testClock || !testClockFakesTimers) {
      throw new Error(`vi.${name}() 를 쓰려면 먼저 vi.useFakeTimers() 를 호출해야 합니다.`)
    }
    return testClock
  }

  runtime.extendVi({
    useFakeTimers: () => installTestClock(true),
    useRealTimers: () => {
      uninstallTestClock()
      installRunClock()
    },
    isFakeTimers: () => testClockFakesTimers,
    advanceTimersByTime: (ms: number) => {
      requireFakeTimers('advanceTimersByTime').tick(ms)
    },
    advanceTimersByTimeAsync: async (ms: number) => {
      await requireFakeTimers('advanceTimersByTimeAsync').tickAsync(ms)
    },
    advanceTimersToNextTimer: () => {
      requireFakeTimers('advanceTimersToNextTimer').next()
    },
    runAllTimers: () => {
      requireFakeTimers('runAllTimers').runAll()
    },
    runAllTimersAsync: async () => {
      await requireFakeTimers('runAllTimersAsync').runAllAsync()
    },
    runOnlyPendingTimers: () => {
      requireFakeTimers('runOnlyPendingTimers').runToLast()
    },
    getTimerCount: () => requireFakeTimers('getTimerCount').countTimers(),
    clearAllTimers: () => {
      requireFakeTimers('clearAllTimers').reset()
    },
    setSystemTime: (time: Date | number | string) => {
      const now = new Date(time).getTime()
      if (testClock) testClock.setSystemTime(now)
      // 가짜 타이머 없이 부르면 Date 만 고정한다 (Vitest 와 같음)
      else installTestClock(false, now)
    },
    getRealSystemTime: () => {
      const RealDate = (testClock ?? runClock) ? (timers as unknown as { Date: DateConstructor }).Date : Date
      return RealDate.now()
    }
  })

  // 가짜 시계가 다음 테스트로 새지 않게 테스트마다 되돌린다
  runtime.addAfterEachCleanup(() => {
    if (testClock) {
      uninstallTestClock()
      installRunClock()
    }
  })

  installRunClock()

  return {
    dispose: () => {
      uninstallTestClock()
      uninstallRunClock()
    }
  }
}
