/// <reference lib="webworker" />
/** 테스트 실행 Worker 진입점: RunTestsInput 을 받아 TestRunResult 를 돌려준다 */
import { runTests, type RunTestsInput } from './run-tests'

const scope = self as unknown as DedicatedWorkerGlobalScope

scope.onmessage = async (event: MessageEvent<RunTestsInput>) => {
  const result = await runTests(event.data)
  scope.postMessage(result)
}
