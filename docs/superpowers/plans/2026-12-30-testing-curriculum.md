# 테스팅 코스 ("테스트 코드 익히기") 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 학습자가 쓴 Vitest 테스트를 앱 안에서 실제로 실행해 채점하는 엔진을 만들고, 그 위에 기초~고급 26단계 테스팅 코스를 추가한다.

**Architecture:** `src/lib/test-runner/` 에 실행 엔진을 둔다. sucrase 로 TS·import 를 변환하고, `@vitest/expect`·`@vitest/spy`·`@sinonjs/fake-timers` 로 Vitest 와 같은 API 를 제공한다. 학습자 테스트를 정답 구현과 돌연변이(버그 심은 구현)에 각각 돌려 채점하고, 브라우저에서는 Web Worker 안에서 실행한다. API·DB 단계는 기존처럼 정규식 + 로컬 실습이다.

**Tech Stack:** Vue 3, TypeScript, Vite 5, Vitest 2.1.9, sucrase, @vitest/expect, @vitest/spy, chai, @sinonjs/fake-timers

**Spec:** `docs/superpowers/specs/2026-12-30-testing-curriculum-design.md`

## Global Constraints

- 새 서버 · 유료 서비스 금지. 추가 npm 패키지는 다음 5개만: `sucrase@^3.35.1`, `@vitest/expect@2.1.9`, `@vitest/spy@2.1.9`, `chai@^5.3.3`, `@sinonjs/fake-timers@^13` (+ `@types/sinonjs__fake-timers` devDependency).
- 학습자에게 보이는 API 이름은 Vitest 와 같아야 한다: `import { describe, it, test, expect, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest'`.
- 화면 문구 · 이론 · 오류 메시지는 한국어.
- 코스 id `testing`, 제목 `테스트 코드 익히기`, 아이콘 `🧪`, 메뉴에서 `focus8` 바로 다음.
- 스텝 id 형식 `test-<묶음>-<순서>` / 종합은 `test-<묶음>-final`. order 값은 1001부터 1씩 증가 (다른 코스와 겹치지 않게).
- 묶음 제목: `1 · 기초: 단위 테스트`, `2 · 중급: 테스트 더블과 비동기`, `3 · API 테스트 (Fastify)`, `4 · DB 테스트 (Prisma + 로컬 MySQL)`, `5 · 고급: 테스트 전략`.
- 시간 제한: 테스트 하나 2,000ms, 실행 한 번 전체 10,000ms.
- 🟢 스텝마다 돌연변이 3~5개.
- 연습 문제(`-p1~p3`)는 만들지 않는다.
- 커밋은 사용자가 요청할 때만 한다. (각 Task 끝의 "확인" 단계에서 멈추고 보고)
- 묶음 1 (Task 6) 이 끝나면 **사용자 확인을 받은 뒤** Task 7 로 넘어간다.

## Review Focus

1. **학습자 테스트에 TS 문법**(제네릭 `useState<T>`, `as`, `interface`, 타입 주석)이 있어도 변환되어 실행된다. → Task 2 테스트 `TS 문법이 섞인 테스트도 실행한다`.
2. **실행마다 모듈 상태가 새로** 만들어진다. 정답 실행에서 바뀐 모듈 변수 · mock 이 돌연변이 실행에 새면 안 된다. → Task 2 테스트 `실행마다 모듈을 새로 불러온다`.
3. **제공하지 않은 모듈 import**(`lodash`, `node:fs`, 오타 `./crat`)는 앱을 멈추지 않고 한국어 오류로 알려 준다. → Task 2 테스트 `알 수 없는 모듈은 loadError 로 알려 준다`.
4. **`await` 를 빠뜨린 `expect(...).rejects`** 가 몰래 통과하지 않는다. 실제 Vitest 실행이 실패하는 것처럼 그 테스트를 실패로 기록한다. → Task 1 테스트 `await 없는 rejects 실패도 그 테스트의 실패로 기록한다`.
5. **동기 무한 루프**(`while (true) {}`)가 있어도 브라우저 화면이 멈추지 않는다. Worker 를 종료하고 "시간 초과" 로 알려 준다. → Task 4 테스트 `Worker 가 시간 안에 답하지 않으면 시간 초과로 끝낸다` (Worker 를 가짜로 바꿔 검증).

---

### Task 1: Vitest 호환 런타임 (test 등록 · 실행 · expect · vi.fn)

**Files:**
- Modify: `package.json` (위 의존성 추가 후 `npm install`)
- Create: `src/lib/test-runner/runtime.ts`
- Create: `src/lib/test-runner/types.ts`
- Test: `src/__tests__/test-runner.test.ts`

**Interfaces:**
- Produces (`types.ts`):
  ```ts
  export interface TestCaseResult { name: string; passed: boolean; error?: string }
  export interface TestRunResult { tests: TestCaseResult[]; loadError?: string }
  ```
- Produces (`runtime.ts`):
  ```ts
  export interface TestRuntime {
    /** import 'vitest' 에 넘길 객체: describe, it, test(+ .each, .skip, .only), expect, vi, beforeEach, afterEach, beforeAll, afterAll */
    vitestModule: Record<string, unknown>
    /** 등록된 테스트를 순서대로 실행 (describe 이름은 ' > ' 로 이어 붙인 전체 이름) */
    run(options?: { perTestTimeoutMs?: number; shuffleSeed?: number }): Promise<TestCaseResult[]>
  }
  export function createTestRuntime(): TestRuntime
  ```
- `expect` 는 `chai.use(JestExtend)`, `chai.use(JestChaiExpect)`, `chai.use(JestAsymmetricMatchers)` 로 만든 Vitest 의 expect. `vi.fn` · `vi.spyOn` · `vi.restoreAllMocks` 는 `@vitest/spy`.

- [ ] **Step 1: 실패하는 테스트 작성** (`createTestRuntime` 로 테스트를 등록하고 `run()` 결과를 검사)
  - `통과와 실패를 구분한다`: `test('a', () => expect(1 + 1).toBe(2))`, `test('b', () => expect([1]).toEqual([2]))` → `[{ name: 'a', passed: true }, { name: 'b', passed: false, error: <'expected' 포함> }]`
  - `describe 이름을 붙이고 beforeEach/afterEach 순서를 지킨다`: 호출 기록 배열이 `['beforeAll', 'beforeEach', 't1', 'afterEach', 'beforeEach', 't2', 'afterEach', 'afterAll']`, 이름은 `'장바구니 > t1'`.
  - `test.each 는 행마다 테스트를 만든다`: `test.each([[1, 2], [2, 3]])('%i + 1 = %i', ...)` → 이름 `'1 + 1 = 2'`, `'2 + 1 = 3'`.
  - `toThrow · resolves · rejects 가 동작한다`
  - `vi.fn 매처가 동작한다`: `toHaveBeenCalledWith`, `toHaveBeenCalledTimes`, `mockReturnValue`, `mockResolvedValue`
  - `async 테스트가 시간 제한을 넘으면 실패한다`: `perTestTimeoutMs: 50`, 테스트는 `await new Promise(r => setTimeout(r, 200))` → `passed: false`, error 에 `'시간 제한'` 포함.
  - `await 없는 rejects 실패도 그 테스트의 실패로 기록한다`: `test('x', () => { expect(Promise.resolve(1)).rejects.toThrow() })` → `passed: false`. (각 테스트 함수가 끝난 뒤 그 테스트 중에 만들어진 resolves/rejects 프라미스를 모아 기다린다)
  - `test.only 가 있으면 그것만, test.skip 은 건너뛴다` (skip 은 결과에서 제외)
- [ ] **Step 2: 실행해서 실패 확인** — `npx vitest run src/__tests__/test-runner.test.ts` → FAIL (모듈 없음)
- [ ] **Step 3: `runtime.ts` · `types.ts` 구현.** 실패 메시지는 `error.message` 첫 줄 + `expected ... to ...` 부분. 테스트마다 `vi.clearAllMocks` 는 하지 않는다 (Vitest 기본과 같게).
- [ ] **Step 4: 테스트 통과 확인** — 같은 명령 → PASS
- [ ] **Step 5: 확인** — `npx vue-tsc --noEmit` 통과

### Task 2: 소스 로더와 `runTests` (TS 변환 · import 해석 · vi.mock)

**Files:**
- Create: `src/lib/test-runner/loader.ts`
- Create: `src/lib/test-runner/run-tests.ts`
- Test: `src/__tests__/test-runner.test.ts` (추가)

**Interfaces:**
- Consumes: Task 1 `createTestRuntime`, `TestRunResult`
- Produces:
  ```ts
  export interface RunTestsInput {
    testSource: string                 // 학습자 테스트 파일 내용 (TS)
    testPath: string                   // 예: 'src/cart.test.ts' (상대 import 기준 경로)
    modules: Record<string, string>    // 프로젝트 기준 경로 → TS 소스. 예: { 'src/cart.ts': '...' }
    systemTime?: string                // ISO 문자열. 주면 실행 시작 시 Date 를 이 시각으로 고정 (Task 3)
    shuffleSeed?: number               // 주면 같은 describe 안 테스트 순서를 섞음 (Task 3)
    perTestTimeoutMs?: number          // 기본 2000
  }
  export function runTests(input: RunTestsInput): Promise<TestRunResult>
  ```
- import 해석 규칙: `'vitest'` → 런타임의 `vitestModule`; `./`·`../` 로 시작 → `testPath`(또는 import 하는 모듈 경로) 기준으로 풀어서 `modules` 에서 `.ts` 를 붙여 찾음; 그 외 → `loadError: "이 실습에서는 '<이름>' 모듈을 쓸 수 없습니다."`
- `vi.mock(path, factory)`: 테스트 소스를 실행하기 전에 정규식으로 `vi.mock(` 호출의 경로를 모으고, 테스트 소스 실행 중 처음 호출될 때 그 경로의 모듈을 `factory()` 결과로 바꾼다. 실제 Vitest 처럼 **import 보다 먼저** 적용되도록, 변환된 코드에서 `vi.mock(...)` 문장을 맨 위로 옮긴 뒤 실행한다. `vi.mock` 의 factory 없이 쓰는 자동 mock 은 지원하지 않고 `loadError` 로 안내한다.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `상대 경로 import 로 구현을 불러와 실행한다`: modules `{ 'src/sum.ts': 'export function sum(a: number, b: number) { return a + b }' }`, 테스트 `import { sum } from './sum'` … → 1개 통과
  - `TS 문법이 섞인 테스트도 실행한다`: 테스트에 `interface Item { price: number }`, `const items: Item[] = []`, `as const`, 제네릭 `vi.fn<() => number>()` 포함 → 통과
  - `vi.mock 은 import 보다 먼저 적용된다`: `src/signup.ts` 가 `./mailer` 의 `sendMail` 을 import, 테스트에서 `vi.mock('./mailer', () => ({ sendMail: vi.fn() }))` 를 import **아래에** 써도 `sendMail` 이 가짜로 바뀜 → `toHaveBeenCalledWith('a@a.com')` 통과
  - `실행마다 모듈을 새로 불러온다`: 모듈 `let count = 0; export function inc() { return ++count }` 에 대해 같은 입력으로 `runTests` 를 두 번 → 두 번 모두 `inc()` 가 1 (테스트 `expect(inc()).toBe(1)` 통과)
  - `알 수 없는 모듈은 loadError 로 알려 준다`: `import _ from 'lodash'` → `loadError` 에 `'lodash'` 포함, `tests: []`
  - `문법 오류는 loadError 로 알려 준다`: 테스트 소스 `test('a', () => {` → `loadError` 존재
- [ ] **Step 2: 실패 확인** — `npx vitest run src/__tests__/test-runner.test.ts` → 새 테스트 FAIL
- [ ] **Step 3: `loader.ts`** (`transform(code, { transforms: ['typescript', 'imports'] })` 로 CommonJS 변환 → `new Function('require', 'module', 'exports', code)`) **와 `run-tests.ts` 구현**
- [ ] **Step 4: 통과 확인** → PASS
- [ ] **Step 5: 확인** — `npx vue-tsc --noEmit` 통과

### Task 3: 가짜 타이머와 실행 변형 (시스템 시각 · 순서 섞기)

**Files:**
- Modify: `src/lib/test-runner/runtime.ts`, `src/lib/test-runner/run-tests.ts`
- Test: `src/__tests__/test-runner.test.ts` (추가)

**Interfaces:**
- Produces: `vi.useFakeTimers()`, `vi.useRealTimers()`, `vi.advanceTimersByTime(ms)`, `vi.advanceTimersByTimeAsync(ms)`, `vi.runAllTimers()`, `vi.setSystemTime(date)` — `@sinonjs/fake-timers` 의 `withGlobal(globalThis).install()` 기반. 테스트가 끝나면 설치된 가짜 타이머는 자동 해제(다음 테스트로 새지 않게).
- `RunTestsInput.systemTime` → 실행 동안 `Date.now()`·`new Date()` 가 그 시각에서 시작 (타이머는 진짜로 흐름). `shuffleSeed` → 같은 seed 면 같은 순서 (결정적 섞기).

- [ ] **Step 1: 실패하는 테스트 작성**
  - `advanceTimersByTime 으로 setTimeout 을 앞당긴다`: 1,000ms 뒤 콜백 → `advanceTimersByTime(999)` 후 미호출, `(1)` 후 호출
  - `setSystemTime 으로 날짜를 고정한다`: `vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))` → `new Date().toISOString()` 이 그 값
  - `가짜 타이머는 다음 테스트로 새지 않는다`: 첫 테스트에서 `useFakeTimers()` 후 해제 안 함 → 두 번째 테스트에서 `setTimeout` 이 진짜로 동작
  - `systemTime 입력은 실행 전체의 현재 시각을 바꾼다`: `systemTime: '2030-05-05T00:00:00Z'` → 테스트 안에서 `new Date().getUTCFullYear()` 가 2030
  - `shuffleSeed 가 같으면 순서가 같고, 다르면 순서가 바뀔 수 있다`: 테스트 5개 실행 순서 기록 비교 (seed 1 두 번 같음, seed 1 과 2 중 적어도 하나의 seed 쌍은 다름)
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** → PASS

### Task 4: 채점 (`gradeTestSuite`) · 스텝 타입 · Worker

**Files:**
- Create: `src/lib/test-runner/grade.ts`
- Create: `src/lib/test-runner/worker.ts` (Worker 진입점: 메시지로 `RunTestsInput` 받고 `TestRunResult` 회신)
- Create: `src/lib/test-runner/run-in-worker.ts`
- Create: `src/lib/test-runner/index.ts` (공개 export)
- Modify: `src/types/curriculum.d.ts` (`StepValidator.testSuite?: TestSuiteSpec` 추가)
- Test: `src/__tests__/test-runner.test.ts` (추가)

**Interfaces:**
- Produces (`curriculum.d.ts`):
  ```ts
  export interface TestSuiteSpec {
    testFile: string                              // 학습자가 쓰는 테스트 파일 경로. 예: 'src/cart.test.ts'
    modules: Record<string, string>               // 정답 구현. 프로젝트 기준 경로 → 소스
    mutants: { description: string; modules: Record<string, string> }[]  // 바꿀 모듈만 담는다
    learnerModules?: string[]                     // 학습자가 직접 쓰는 구현 파일 경로 (TDD). 실행 시 modules 대신 학습자 파일 내용을 쓴다
    hiddenTests?: string                          // learnerModules 를 검사하는 숨은 테스트 소스 (testFile 과 같은 경로 기준)
    runs?: { systemTime?: string; shuffleSeed?: number }[]  // 여러 조건으로 반복 실행 (불안정한 테스트 단계)
  }
  ```
- Produces (`grade.ts`):
  ```ts
  export interface TestSuiteReport {
    baseline: TestRunResult
    mutants: { description: string; caught: boolean }[]
  }
  export interface TestSuiteGrade { errors: string[]; report: TestSuiteReport }
  export type TestRunner = (input: RunTestsInput) => Promise<TestRunResult>
  export function gradeTestSuite(spec: TestSuiteSpec, files: { path: string; content: string }[], runner?: TestRunner): Promise<TestSuiteGrade>
  ```
- 기본 runner: `typeof Worker === 'undefined' ? runTests : runTestsInWorker`.
- `runTestsInWorker(input, { totalTimeoutMs = 10000, createWorker? })` → 시간 초과 시 `worker.terminate()` 후 `{ tests: [], loadError: '시간 초과: 테스트가 10초 안에 끝나지 않았습니다. 끝나지 않는 반복문이 있는지 확인하세요.' }`. Worker 는 `new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })`.
- 채점 순서와 오류 문구 (그대로 사용):
  1. 기준 실행 결과에 `loadError` → `테스트 파일을 실행할 수 없습니다: <loadError>`
  2. 등록된 테스트가 0개 → `테스트가 하나도 없습니다. test(...) 또는 it(...) 로 테스트를 작성하세요.`
  3. `hiddenTests` 실패 → `구현이 요구사항을 만족하지 않습니다: <테스트 이름>` (실패한 것마다)
  4. 기준 실행(모든 `runs` 조건)에서 실패한 테스트 → `올바른 코드인데 실패하는 테스트가 있습니다: <이름> — <error>` (runs 조건이 있으면 이름 뒤에 ` (시각 <systemTime> · 순서 <seed>)`)
  5. 1~4 가 없을 때만 돌연변이 검사. 잡지 못한 돌연변이마다 → `버그를 못 잡았습니다: <description> — 이 버그가 있는 코드에서도 모든 테스트가 통과합니다.`

- [ ] **Step 1: 실패하는 테스트 작성**
  - `정답에서 통과하고 모든 돌연변이를 잡으면 오류가 없다`
  - `의미 없는 테스트는 돌연변이를 못 잡는다`: 테스트 `test('t', () => expect(1).toBe(1))` → 돌연변이 수만큼 `버그를 못 잡았습니다:` 오류
  - `정답에서 실패하는 테스트는 돌연변이 검사 전에 알려 준다` (돌연변이 오류 없음)
  - `빈 테스트 파일은 테스트가 없다고 알려 준다`
  - `learnerModules 는 학습자 파일로 실행하고 hiddenTests 로 검사한다`
  - `runs 의 모든 조건에서 통과해야 한다`: `Date` 에 의존해 2030년에만 실패하는 테스트 + `runs: [{}, { systemTime: '2030-01-01T00:00:00Z' }]` → 4번 오류에 `2030` 포함
  - `Worker 가 시간 안에 답하지 않으면 시간 초과로 끝낸다`: `createWorker` 로 아무 응답 없는 가짜 Worker 주입, `totalTimeoutMs: 50` → `loadError` 에 `'시간 초과'`, 가짜 Worker 의 `terminate` 호출됨
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** → PASS · `npx vue-tsc --noEmit` 통과

### Task 5: 채점 연결과 결과 화면

**Files:**
- Modify: `src/composables/use-validator.ts` (`step.validator.testSuite` 가 있으면 `gradeTestSuite` 실행, `errors` 를 `type: 'dynamic'` 으로 추가)
- Modify: `src/types/runtime.d.ts` (`ValidationResult.testSuiteReport?: TestSuiteReport`)
- Modify: `src/components/learning-environment/ConsolePanel.vue` (기존 `function-test-results` 블록 옆에 테스트 결과 블록)
- Test: `src/__tests__/test-runner.test.ts` (추가)

**Interfaces:**
- Consumes: Task 4 `gradeTestSuite`, `TestSuiteReport`
- 화면: 제목 `🧪 내 테스트 실행 결과` → 정답 코드 기준 테스트마다 `✓ 이름` / `✗ 이름 — 오류`; 그 아래 `🐞 버그 잡기` → 돌연변이마다 `✓ 잡음: 설명` / `✗ 놓침: 설명`. 기존 `.function-test-results` 스타일 재사용, 다크 모드는 `:global(.dark) &`.

- [ ] **Step 1: 실패하는 테스트 작성** — `validateStep 은 testSuite 결과를 오류와 보고서로 돌려준다`: 테스트용 가짜 `CurriculumStep` (testSuite 포함, 돌연변이 1개) 에 의미 없는 테스트 → `errors` 에 `버그를 못 잡았습니다:` · `testSuiteReport.mutants[0].caught === false`
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** — `npx vitest run` 전체 PASS, `npx vue-tsc --noEmit` 통과

### Task 6: 코스 등록 + 묶음 1 (기초: 단위 테스트, 6단계) → **사용자 확인**

**Files:**
- Create: `src/data/steps/test-1-1.ts` … `test-1-5.ts`, `test-1-final.ts`
- Modify: `src/data/curriculum-steps.ts` (`CurriculumType` 에 `'testing'`, `testing` 코스를 `focus8` 다음에 추가, `levelCounts`·`groupTitles`)
- Modify: `src/composables/use-curriculum.ts` (기본 현재 스텝 맵 2곳에 `testing: 'test-1-1'`)
- Create: `src/__tests__/testing-course.test.ts`

**Interfaces:**
- 각 스텝: `initialFiles` = 읽기 전용 구현 파일 + 학습자 테스트 파일(TODO 주석만, 테스트 0개). 구현 소스는 스텝 파일 안 상수 하나로 두고 `initialFiles` 와 `testSuite.modules` 가 같이 쓴다.
- 정답 예시(`hints` 마지막 `codeSnippet`)는 첫 줄 `// <testFile 경로>`.
- `localPractice`: 빈 폴더에서 `npm init -y` → `npm i -D vitest` → 두 파일 복사 → `npx vitest run` 으로 같은 결과 확인 (에디터 내장 터미널).
- 스텝별 검사 대상 (구현 · 돌연변이 예):

| id | 구현 | 돌연변이 예 |
|---|---|---|
| test-1-1 | `sum(a, b)`, `isAdult(age)` | `a - b`, `age > 19` → `age > 20` |
| test-1-2 | `createUser(name)` (객체), `tags` 배열, `average` (소수) | 객체 필드 누락, 배열 순서, 반올림 |
| test-1-3 | `validatePassword(pw)` (8~20자, 숫자 포함, 위반 시 throw) | 경계 `<` ↔ `<=`, 숫자 검사 누락, 메시지 변경 |
| test-1-4 | `Counter` 클래스 | reset 누락, 음수 허용 |
| test-1-5 | `grade(score)` (A~F) | 경계 점수 하나씩 어긋남 |
| test-1-final | `calcOrderTotal(items, coupon?)` (할인 · 5만 원 이상 무료 배송 · 쿠폰) | `>=` ↔ `>`, 쿠폰 중복 적용, 할인 후 배송비 계산 순서 |

- [ ] **Step 1: 실패하는 테스트 작성** (`testing-course.test.ts`)
  - `testing 코스는 focus8 다음에 있고 묶음 제목이 맞다`
  - `testSuite 가 있는 모든 스텝: 정답 예시는 오류 없이 통과하고, 모든 돌연변이를 잡는다` (`gradeTestSuite` 의 report 로 확인)
  - `모든 돌연변이는 정답 구현과 내용이 다르다`
  - `의미 없는 테스트(expect(true).toBe(true))는 모든 testSuite 스텝에서 거부된다`
  - `스텝 id 와 order 가 겹치지 않는다`
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 스텝 6개 작성 + 코스 등록.** 이론 형식은 기존 스텝과 같음 (템플릿 리터럴, 백틱은 `\``, 한국어, 정의 먼저 · 비유 없이 짧게).
- [ ] **Step 4: 통과 확인** — `npx vitest run` 전체 PASS (기존 `answer-baseline` 포함), `npx vue-tsc --noEmit`, `npx vite build` 통과
- [ ] **Step 5: 멈추고 사용자에게 보고 · 확인 요청** (브라우저에서 묶음 1 을 직접 풀어 보도록 안내)

### Task 7: 묶음 2 (중급: 테스트 더블과 비동기, 7단계)

**Files:** Create `src/data/steps/test-2-1.ts` … `test-2-6.ts`, `test-2-final.ts`; Modify `src/data/curriculum-steps.ts`

| id | 구현 | 필수 패턴 (staticChecks) | 돌연변이 예 |
|---|---|---|---|
| test-2-1 | `fetchUser(id, api)` (async, 없으면 reject) | — | reject 대신 null, 에러 메시지 |
| test-2-2 | `notifyAll(users, send)` | `vi.fn(` | 한 명 빠뜨림, 인자 순서 |
| test-2-3 | `logger.info` 를 쓰는 `processOrder` | `vi.spyOn(` | 로그 누락, 두 번 호출 |
| test-2-4 | `signup` 이 `./mailer` 의 `sendWelcome` 호출 | `vi.mock(` | 메일 미발송, 잘못된 주소 |
| test-2-5 | `createUserService(repo)` | — | 중복 이메일 검사 누락 |
| test-2-6 | `retry(fn, times, delayMs)`, `isExpired(token)` | `vi.useFakeTimers(` | 대기 없음, 횟수 하나 적음, 만료 경계 |
| test-2-final | `createSignupService({ repo, mailer, clock })` | `vi.fn(` | 3~5개 (조합) |

- [ ] **Step 1:** Task 6 의 `testing-course.test.ts` 가 새 스텝도 자동으로 검사하는지 확인 (스텝 목록 순회) — 스텝 추가 전 실행 PASS
- [ ] **Step 2:** 스텝 7개 작성 + 등록
- [ ] **Step 3:** `npx vitest run` · `npx vue-tsc --noEmit` · `npx vite build` 통과

### Task 8: 묶음 3 (API 테스트, 4단계, 정규식 + 로컬 실습)

**Files:** Create `src/data/steps/test-3-1.ts` … `test-3-4.ts`; Modify `src/data/curriculum-steps.ts`; Modify `src/__tests__/testing-course.test.ts`

- 파일: 읽기 전용 `src/app.ts` (`export function buildApp(deps)` Fastify) + 학습자 `src/app.test.ts`.
- 정규식 채점 항목 (스텝별로 해당하는 것):
  - test-3-1: `buildApp\s*\(`, `\.inject\s*\(\s*\{[^}]*method\s*:\s*['"]GET['"]`, `afterAll\s*\([^)]*\.close\s*\(`, `statusCode\)\.toBe\(\s*200\s*\)`
  - test-3-2: `method\s*:\s*['"]POST['"]`, `toBe\(\s*201\s*\)`, `toBe\(\s*400\s*\)`, `toBe\(\s*404\s*\)`, `\.json\(\)`
  - test-3-3: `headers\s*:\s*\{[^}]*authorization`, `toBe\(\s*401\s*\)`, `toBe\(\s*403\s*\)`
  - test-3-4: `buildApp\s*\(\s*\{[^}]*\w+Service\s*:`, `vi\.fn\(`, `toHaveBeenCalledWith\(`
- `localPractice`: Fastify 프로젝트에서 `npm i -D vitest` → `npx vitest run`.
- [ ] **Step 1: 테스트 추가** — `정규식 스텝: 정답 예시는 통과, 빈 템플릿은 실패` (기존 `answer-baseline` 이 정답 통과를 이미 확인하므로, 빈 템플릿 실패만 추가 확인)
- [ ] **Step 2:** 스텝 4개 작성 + 등록
- [ ] **Step 3:** 전체 검사 통과

### Task 9: 묶음 4 (DB 테스트, 5단계, 정규식 + 로컬 MySQL)

**Files:** Create `src/data/steps/test-4-1.ts` … `test-4-4.ts`, `test-4-final.ts`; Modify `src/data/curriculum-steps.ts`

- 로컬 DB 이름 `study_test`. `localPractice` 는 Workbench 공통 안내를 따르고 `CREATE DATABASE IF NOT EXISTS study_test;` 를 추가로 실행하게 한다. `.env.test` 의 `DATABASE_URL="mysql://root:내비밀번호@127.0.0.1:3306/study_test"`.
- 정규식 채점 항목:
  - test-4-1: `.env.test` 파일에 `study_test`, `vitest.config.ts` 에 `env` 또는 `setupFiles`
  - test-4-2: `beforeEach\s*\(` 안에 자식 → 부모 순서의 `deleteMany\(` (예: `post.deleteMany` 가 `user.deleteMany` 보다 앞)
  - test-4-3: `function\s+\w*[Ff]actory|const\s+\w*[Ff]actory`, 팩토리에 기본값 덮어쓰기 `\.\.\.overrides`
  - test-4-4: `rejects\.toMatchObject\(\s*\{\s*code\s*:\s*['"]P2002['"]`, 재고 롤백 검사 `stock\)\.toBe\(`
  - test-4-final: `app\.inject\(` + `prisma\.\w+\.(findMany|count)\(` (응답과 DB 상태를 함께 검사)
- [ ] **Step 1:** 스텝 5개 작성 + 등록
- [ ] **Step 2:** 전체 검사 통과

### Task 10: 묶음 5 (고급: 테스트 전략, 5단계)

**Files:** Create `src/data/steps/test-5-1.ts` … `test-5-4.ts`, `test-5-final.ts`; Modify `src/data/curriculum-steps.ts`

| id | 채점 | 내용 |
|---|---|---|
| test-5-1 | 🟢 `learnerModules: ['src/slugify.ts']` + `hiddenTests` + 돌연변이 | 학습자가 `slugify` 테스트와 구현을 모두 작성 (TDD) |
| test-5-2 | 🟢 `runs: [{}, { systemTime: '2030-12-31T23:59:59Z' }, { shuffleSeed: 7 }, { shuffleSeed: 42 }]` | 시각 · 순서 · 공유 상태에 기대는 테스트를 고침 (초기 파일에 불안정한 테스트가 들어 있음) |
| test-5-3 | 🟢 돌연변이 + 정규식 (`toHaveBeenCalledTimes` 같은 내부 호출 횟수 검사 대신 결과 검사) | 구현을 리팩터링한 돌연변이 아닌 "같은 동작, 다른 내부" 버전이 정답에 추가로 들어가 **통과해야** 함 → `TestSuiteSpec` 에 `equivalents?: { description: string; modules: Record<string, string> }[]` 추가 (모든 테스트가 통과해야 하며, 실패하면 `구현 방식만 바꿨는데 실패합니다: <description> — 동작이 아니라 내부 구현을 검사하고 있습니다.`) |
| test-5-4 | 🟡 | `vitest.config.ts` 의 `coverage: { provider: 'v8', thresholds: ... }`, 이론: 커버리지 숫자의 함정 |
| test-5-final | 🟡 | `.github/workflows/test.yml`: `services: mysql:` · `npx prisma db push` · `npx vitest run` |

- [ ] **Step 1: 실패하는 테스트 작성** (`test-runner.test.ts`) — `equivalents 중 하나라도 실패하면 내부 구현 검사 오류를 낸다`
- [ ] **Step 2: 실패 확인 → `grade.ts` 에 equivalents 처리 추가 → 통과 확인** (`TestSuiteSpec`·채점 순서 4번 뒤에 끼움)
- [ ] **Step 3:** 스텝 5개 작성 + 등록
- [ ] **Step 4:** `npx vitest run` · `npx vue-tsc --noEmit` · `npx vite build` 통과 후 사용자에게 최종 보고
