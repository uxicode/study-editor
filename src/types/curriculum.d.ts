export interface CurriculumStep {
  id: string
  title: string
  order: number
  category: StepCategory
  content: StepContent
  initialFiles: FileTemplate[]
  validator: StepValidator
  hints: Hint[]
}

export type StepCategory =
  | 'environment'
  | 'schema'
  | 'migration'
  | 'create'
  | 'read'
  | 'relations'
  | 'update'
  | 'delete'
  | 'advanced'

export interface StepContent {
  mission: string
  theory: string
  objectives: string[]
  /** 연습문제: 학습자가 수행할 구체적인 과제 설명 */
  exercise?: string
  expectedOutput?: string
  /** 선택 실습: 로컬 MySQL 에서 같은 내용을 직접 실행해 보는 가이드 (채점 대상 아님) */
  localPractice?: string
  /** 로컬 실습 종류. 'node' 면 MySQL · Workbench 안내 없이 "내 컴퓨터에서 직접 해보기" 로 보여 준다 (기본 'mysql') */
  localPracticeKind?: 'mysql' | 'node' | 'github'
}

export interface FileTemplate {
  name: string
  path: string
  content: string
  language: 'javascript' | 'typescript' | 'prisma' | 'json' | 'sql' | 'markdown' | 'yaml' | 'dockerfile' | 'plaintext'
  readonly?: boolean
}

export interface StepValidator {
  /** 정적 검사에서 주석 내용을 무시한다 (TODO 안내 문구만으로 통과하지 않게) */
  ignoreComments?: boolean
  staticChecks: StaticCheck[]
  dynamicChecks: DynamicCheck[]
  /** 알고리즘/함수형 스텝: 사용자 함수를 실제 인자로 호출해 검증 */
  functionTests?: FunctionTest[]
  /** 테스트 작성 스텝: 학습자 테스트를 정답 구현과 돌연변이에 실제로 돌려 검증 */
  testSuite?: TestSuiteSpec
  /** CI/CD 스텝: 워크플로 YAML · Dockerfile 을 시나리오별로 시뮬레이션해 검증 */
  workflow?: WorkflowSpec
}

type WfSim = typeof import('@/lib/workflow-sim')

/** 시나리오에서 기대하는 실행 결과 */
export interface WorkflowExpect {
  triggered?: boolean
  jobs?: Record<string, import('@/lib/workflow-sim').JobStatus | { status: import('@/lib/workflow-sim').JobStatus; instances?: number }>
}

/** Dockerfile 시나리오에서 기대하는 캐시 결과. instruction 은 이 문자열로 시작하는 명령 줄, null 이면 전부 캐시 */
export interface DockerExpect {
  rebuildFrom: { stage?: string; instruction: string } | null
}

export interface WorkflowRule {
  message: string
  check: (wf: import('@/lib/workflow-sim').ParsedWorkflow) => boolean
}

export interface DockerRule {
  message: string
  /** context.dockerignore: 채점에 쓴 .dockerignore 내용 (spec 값 또는 에디터 파일) */
  check: (df: ReturnType<WfSim['parseDockerfile']>, context: { dockerignore?: string }) => boolean
}

export type WorkflowSpec =
  | {
      kind: 'workflow'
      file: string
      scenarios: { scenario: import('@/lib/workflow-sim').WorkflowScenario; expect: WorkflowExpect }[]
      rules?: WorkflowRule[]
    }
  | {
      kind: 'dockerfile'
      file: string
      /** 채점에 쓰는 .dockerignore 내용 (없으면 files 에서 .dockerignore 를 찾는다) */
      dockerignore?: string
      scenarios: { scenario: import('@/lib/workflow-sim').DockerScenario; expect: DockerExpect }[]
      rules?: DockerRule[]
    }

/** 버그를 심은 구현 (정답에서 바꿀 모듈만 담는다) */
export interface TestMutant {
  /** 이 버그를 못 잡았을 때 학습자에게 보여 줄 설명 */
  description: string
  modules: Record<string, string>
}

export interface TestSuiteSpec {
  /** 학습자가 쓰는 테스트 파일 경로. 예: 'src/cart.test.ts' */
  testFile: string
  /** 정답 구현. 프로젝트 기준 경로 → 소스 */
  modules: Record<string, string>
  mutants: TestMutant[]
  /** 학습자가 직접 쓰는 구현 파일 경로 (TDD). 실행 시 modules 대신 학습자 파일 내용을 쓴다 */
  learnerModules?: string[]
  /** learnerModules 를 검사하는 숨은 테스트 소스 (testFile 과 같은 경로 기준) */
  hiddenTests?: string
  /** 여러 조건으로 반복 실행 (불안정한 테스트 단계) */
  runs?: { systemTime?: string; shuffleSeed?: number }[]
  /** 동작은 같고 내부 구현만 다른 버전. 학습자 테스트가 모두 통과해야 한다 (구현 세부를 검사하지 않는지 확인) */
  equivalents?: TestMutant[]
}

export interface FunctionTest {
  target: string
  functionName: string
  cases: FunctionTestCase[]
}

export interface FunctionTestCase {
  description: string
  args: unknown[]
  expected: unknown
}

export interface StaticCheck {
  type: 'includes' | 'regex' | 'ast'
  target: string
  pattern: string | RegExp
  message: string
}

export interface DynamicCheck {
  type: 'query' | 'result' | 'schema'
  test: (result: unknown) => boolean
  message: string
}

export interface Hint {
  level: 1 | 2 | 3 | 4 | 5
  content: string
  codeSnippet?: string
}

export interface UserProgress {
  completedSteps: string[]
  currentStep: string
  attempts: Record<string, number>
}
