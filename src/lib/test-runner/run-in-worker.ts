import type { RunTestsInput } from './run-tests'
import type { TestRunResult } from './types'

/** runTestsInWorker 가 쓰는 Worker 의 최소 모양 (테스트에서 가짜로 바꿀 수 있게) */
export interface TestWorker {
  postMessage(message: unknown): void
  terminate(): void
  onmessage: ((event: MessageEvent) => void) | null
  onerror: ((event: ErrorEvent) => void) | null
}

export interface WorkerRunOptions {
  /** 기본 10000 */
  totalTimeoutMs?: number
  createWorker?: () => TestWorker
}

export const WORKER_TIMEOUT_MESSAGE = '시간 초과: 테스트가 10초 안에 끝나지 않았습니다. 끝나지 않는 반복문이 있는지 확인하세요.'

function createDefaultWorker(): TestWorker {
  return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }) as unknown as TestWorker
}

/**
 * 테스트를 별도 Worker 에서 실행한다. 학습자 코드에 끝나지 않는 반복문이 있어도 화면이 멈추지 않고,
 * 시간이 지나면 Worker 를 종료한다. 실행마다 새 Worker 를 써서 전역 상태도 섞이지 않는다.
 */
export function runTestsInWorker(input: RunTestsInput, options: WorkerRunOptions = {}): Promise<TestRunResult> {
  const worker = (options.createWorker ?? createDefaultWorker)()

  return new Promise((resolve) => {
    const finish = (result: TestRunResult) => {
      clearTimeout(timer)
      worker.terminate()
      resolve(result)
    }
    const timer = setTimeout(() => finish({ tests: [], loadError: WORKER_TIMEOUT_MESSAGE }), options.totalTimeoutMs ?? 10000)

    worker.onmessage = (event) => finish(event.data as TestRunResult)
    worker.onerror = (event) => finish({ tests: [], loadError: `테스트 실행기를 시작하지 못했습니다: ${event.message}` })
    worker.postMessage(input)
  })
}
