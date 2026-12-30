/** 테스트 하나의 실행 결과 */
export interface TestCaseResult {
  /** describe 이름을 ' > ' 로 이어 붙인 전체 이름 */
  name: string
  passed: boolean
  error?: string
}

/** 테스트 파일 한 번 실행한 결과. 파일을 불러오지 못하면 loadError 만 채워진다 */
export interface TestRunResult {
  tests: TestCaseResult[]
  loadError?: string
}
