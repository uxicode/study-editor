/// <reference lib="webworker" />
/** 테스트 실행 Worker 진입점: RunTestsInput 을 받아 TestRunResult 를 돌려준다 */
import { runTests, type RunTestsInput, type WatchRejections } from './run-tests'

const scope = self as unknown as DedicatedWorkerGlobalScope

const watchRejections: WatchRejections = (onRejection) => {
  const listener = (event: PromiseRejectionEvent) => {
    event.preventDefault()
    onRejection(event.reason)
  }
  scope.addEventListener('unhandledrejection', listener)
  return () => scope.removeEventListener('unhandledrejection', listener)
}

scope.onmessage = async (event: MessageEvent<RunTestsInput>) => {
  const result = await runTests(event.data, watchRejections)
  scope.postMessage(result)
}
