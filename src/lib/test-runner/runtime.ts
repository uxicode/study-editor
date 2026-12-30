/**
 * 학습자 테스트를 실행하는 Vitest 호환 런타임.
 * expect 와 vi.fn/vi.spyOn 은 Vitest 가 쓰는 @vitest/expect · @vitest/spy 를 그대로 쓰고,
 * test/describe/훅 등록과 실행 순서만 직접 구현한다.
 */
import * as chai from 'chai'
import {
  ASYMMETRIC_MATCHERS_OBJECT,
  JestAsymmetricMatchers,
  JestChaiExpect,
  JestExtend,
  getState,
  setState
} from '@vitest/expect'
import { fn as spyFn, isMockFunction, spyOn as spySpyOn, type MockInstance } from '@vitest/spy'
import type { TestCaseResult } from './types'
import { explainMissing } from './unsupported'

// 가짜 타이머가 setTimeout 을 바꿔도 시간 제한은 진짜 타이머로 잰다
const realSetTimeout = globalThis.setTimeout.bind(globalThis)
const realClearTimeout = globalThis.clearTimeout.bind(globalThis)

let chaiReady = false
function ensureChai(): void {
  if (chaiReady) return
  chai.use(JestExtend)
  chai.use(JestChaiExpect)
  chai.use(JestAsymmetricMatchers)
  chaiReady = true
}

type Fn = (...args: any[]) => unknown
type Mode = 'run' | 'skip' | 'only'

/** beforeEach 같은 훅. timeout 을 주지 않으면 테스트 하나의 제한 시간과 같다 */
interface HookDef {
  fn: Fn
  timeout?: number
}

interface TestDef {
  kind: 'test'
  name: string
  fn: Fn
  mode: Mode
  timeout?: number
}

interface Suite {
  kind: 'suite'
  name: string
  mode: Mode
  children: (Suite | TestDef)[]
  beforeAll: HookDef[]
  beforeEach: HookDef[]
  afterEach: HookDef[]
  afterAll: HookDef[]
}

/** @vitest/expect 의 withTest 가 await 되지 않은 resolves/rejects 를 모아 두는 곳 */
interface TestContext {
  promises?: Promise<unknown>[]
  onFinished?: (() => void)[]
}

/**
 * @vitest/expect 는 프라미스가 끝나면 promises 배열에서 지워 버리므로,
 * push 될 때 따로 붙잡아 두고 곧바로 처리됨으로 표시한다 (처리되지 않은 거부 경고 방지).
 */
function createTestContext(): { context: TestContext; recorded: Promise<unknown>[] } {
  const recorded: Promise<unknown>[] = []
  const promises: Promise<unknown>[] = []
  const originalPush = promises.push.bind(promises)
  promises.push = (...items: Promise<unknown>[]) => {
    for (const item of items) {
      item.catch(() => undefined)
      recorded.push(item)
    }
    return originalPush(...items)
  }
  return { context: { promises, onFinished: [] }, recorded }
}

export interface RunOptions {
  perTestTimeoutMs?: number
  /** 같은 describe 안 테스트 순서를 섞는다 (같은 seed 면 같은 순서) */
  shuffleSeed?: number
}

export interface TestRuntime {
  /** import 'vitest' 에 넘길 객체 */
  vitestModule: Record<string, unknown>
  /** 등록된 테스트를 순서대로 실행 */
  run(options?: RunOptions): Promise<TestCaseResult[]>
  /** vi.mock(path, factory) 호출을 받을 곳 (로더가 설정한다) */
  setModuleMocker(mocker: (path: string, factory?: () => unknown) => void): void
  /** 실행이 끝난 뒤 정리할 일 (가짜 타이머 해제 등) */
  addCleanup(cleanup: () => void): void
  /** 테스트마다 끝난 뒤 정리할 일 */
  addAfterEachCleanup(cleanup: () => void): void
  /** 지금 테스트(beforeEach · afterEach 포함)를 실행하는 중인지 */
  isInTest(): boolean
  /** 학습자에게 보이는 vi 객체 */
  vi: Record<string, unknown>
  /** vi 객체에 기능을 더한다 (가짜 타이머 등) */
  extendVi(extra: Record<string, unknown>): void
}

interface TestOptions {
  timeout?: number
  skip?: boolean
  only?: boolean
  todo?: boolean
}

/** test(이름, fn, 시간) 과 test(이름, 옵션, fn) 두 형식을 하나로 맞춘다 */
function parseTestArgs(mode: Mode, second?: Fn | TestOptions, third?: Fn | number | TestOptions) {
  const fn = typeof second === 'function' ? second : typeof third === 'function' ? third : undefined
  const extra = typeof second === 'function' ? third : second
  const options: TestOptions = typeof extra === 'number' ? { timeout: extra } : ((extra ?? {}) as TestOptions)
  const picked: Mode = !fn || options.skip || options.todo ? 'skip' : options.only && mode === 'run' ? 'only' : mode
  return { fn: fn ?? (() => undefined), mode: picked, timeout: options.timeout }
}

function newSuite(name: string, mode: Mode): Suite {
  return { kind: 'suite', name, mode, children: [], beforeAll: [], beforeEach: [], afterEach: [], afterAll: [] }
}

function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message.split('\n')[0] || '알 수 없는 오류'
}

/** test.each 이름 형식: %s %d %i %f %j %o %p %%, 객체 행은 $key */
function formatEachName(template: string, row: unknown[], object: unknown): string {
  let index = 0
  let name = template.replace(/%[sdifjop%]/g, (token) => {
    if (token === '%%') return '%'
    const value = row[index++]
    switch (token) {
      case '%d':
      case '%i':
        return String(Math.trunc(Number(value)))
      case '%f':
        return String(Number(value))
      case '%j':
      case '%o':
      case '%p':
        return JSON.stringify(value)
      default:
        return typeof value === 'string' ? value : JSON.stringify(value) ?? String(value)
    }
  })
  if (object && typeof object === 'object') {
    name = name.replace(/\$(\w+)/g, (match, key: string) =>
      key in (object as Record<string, unknown>) ? String((object as Record<string, unknown>)[key]) : match
    )
  }
  return name
}

/** 결정적 난수 (mulberry32) */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function withTimeout(promise: Promise<unknown>, ms: number): Promise<unknown> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise((_, reject) => {
    timer = realSetTimeout(() => reject(new Error(`시간 제한(${ms}ms)을 넘었습니다. await 를 빠뜨렸거나 끝나지 않는 코드가 있는지 확인하세요.`)), ms)
  })
  return Promise.race([promise, timeout]).finally(() => realClearTimeout(timer))
}

export function createTestRuntime(): TestRuntime {
  ensureChai()

  const root = newSuite('', 'run')
  const stack: Suite[] = [root]
  const current = (): Suite => stack[stack.length - 1]
  const cleanups: (() => void)[] = []
  const afterEachCleanups: (() => void)[] = []
  const createdMocks = new Set<MockInstance>()
  let currentTest: TestContext | null = null
  let moduleMocker: (path: string, factory?: () => unknown) => void = () => {
    throw new Error('vi.mock 은 테스트 파일의 맨 위에서 호출해야 합니다.')
  }

  // --- expect ---
  const expect: any = (value: unknown, message?: string) => {
    expect.setState({ assertionCalls: (expect.getState().assertionCalls ?? 0) + 1 })
    const assertion: any = chai.expect(value, message)
    return currentTest ? assertion.withTest(currentTest) : assertion
  }
  Object.assign(expect, chai.expect)
  Object.assign(expect, (globalThis as any)[ASYMMETRIC_MATCHERS_OBJECT])
  setState({ assertionCalls: 0, isExpectingAssertions: false, expectedAssertionsNumber: null, currentTestName: '' }, expect)
  expect.getState = () => getState(expect)
  expect.setState = (state: object) => setState(state, expect)
  expect.extend = (matchers: object) => (chai.expect as any).extend(expect, matchers)

  expect.assertions = (count: number) => expect.setState({ expectedAssertionsNumber: count })
  expect.hasAssertions = () => expect.setState({ isExpectingAssertions: true })

  /** expect.assertions · expect.hasAssertions 로 정한 횟수를 지켰는지 */
  function checkAssertionCount(): void {
    const { assertionCalls, expectedAssertionsNumber, isExpectingAssertions } = expect.getState()
    if (typeof expectedAssertionsNumber === 'number' && assertionCalls !== expectedAssertionsNumber) {
      throw new Error(`expect 가 ${expectedAssertionsNumber}번 불려야 하는데 ${assertionCalls}번 불렸습니다. (expect.assertions)`)
    }
    if (isExpectingAssertions && assertionCalls === 0) throw new Error('expect 가 한 번도 불리지 않았습니다. (expect.hasAssertions)')
  }
  const publicExpect = explainMissing(expect, 'expect.')

  // --- 등록 ---
  function addTest(mode: Mode) {
    return (name: string, second?: Fn | TestOptions, third?: Fn | number | TestOptions) => {
      const { fn, ...rest } = parseTestArgs(mode, second, third)
      current().children.push({ kind: 'test', name: String(name), fn: () => fn({ expect: publicExpect }), ...rest })
    }
  }
  function each(mode: Mode) {
    return (table: unknown[]) => (template: string, second?: Fn | TestOptions, third?: Fn | number | TestOptions) => {
      const { fn, ...rest } = parseTestArgs(mode, second, third)
      for (const row of table) {
        const args = Array.isArray(row) ? row : [row]
        const name = formatEachName(String(template), args, Array.isArray(row) ? undefined : row)
        current().children.push({ kind: 'test', name, fn: () => fn(...args), ...rest })
      }
    }
  }
  function makeTestApi() {
    const api: any = addTest('run')
    api.skip = addTest('skip')
    api.only = addTest('only')
    api.todo = (name: string) => addTest('skip')(name)
    api.each = each('run')
    api.skip.each = each('skip')
    api.only.each = each('only')
    api.skipIf = (condition: unknown) => (condition ? api.skip : publicApi)
    api.runIf = (condition: unknown) => (condition ? publicApi : api.skip)
    // 순서대로 실행해도 결과는 같다
    const publicApi: any = explainMissing(api, 'test.')
    api.concurrent = publicApi
    api.sequential = publicApi
    return publicApi
  }
  function addDescribe(mode: Mode) {
    return (name: string, second?: Fn | TestOptions, third?: Fn | number | TestOptions) => {
      const { fn, mode: suiteMode } = parseTestArgs(mode, second, third)
      const suite = newSuite(String(name), suiteMode)
      current().children.push(suite)
      stack.push(suite)
      try {
        fn()
      } finally {
        stack.pop()
      }
    }
  }
  const describe: any = addDescribe('run')
  describe.skip = addDescribe('skip')
  describe.only = addDescribe('only')
  describe.each = (table: unknown[]) => (template: string, fn: Fn) => {
    for (const row of table) {
      const args = Array.isArray(row) ? row : [row]
      describe(formatEachName(String(template), args, Array.isArray(row) ? undefined : row), () => fn(...args))
    }
  }

  const hook = (key: 'beforeAll' | 'beforeEach' | 'afterEach' | 'afterAll') => (fn: Fn, timeout?: number) => {
    current()[key].push({ fn, timeout })
  }

  // --- vi ---
  /** vi.stubGlobal 로 바꾸기 전의 속성 (원래 없던 것은 undefined) */
  const stubbedGlobals = new Map<string, PropertyDescriptor | undefined>()
  const unstubAllGlobals = () => {
    stubbedGlobals.forEach((original, name) => {
      if (original) Object.defineProperty(globalThis, name, original)
      else Reflect.deleteProperty(globalThis, name)
    })
    stubbedGlobals.clear()
  }
  cleanups.push(unstubAllGlobals)

  /** 조건을 만족할 때까지 다시 부른다. 가짜 타이머를 쓰는 중이면 Vitest 처럼 그 시계도 함께 앞당긴다 */
  async function retryUntil(attempt: () => unknown, options: number | { timeout?: number; interval?: number } = {}): Promise<unknown> {
    const { timeout = 1000, interval = 50 } = typeof options === 'number' ? { timeout: options } : options
    for (let waited = 0; ; waited += interval) {
      try {
        return await attempt()
      } catch (error) {
        if (waited >= timeout) throw error
      }
      if ((vi.isFakeTimers as (() => boolean) | undefined)?.()) (vi.advanceTimersByTime as (ms: number) => void)(interval)
      await new Promise<void>((resolve) => realSetTimeout(resolve, interval))
    }
  }

  const track = <T extends MockInstance>(mock: T): T => {
    createdMocks.add(mock)
    return mock
  }
  const vi: Record<string, unknown> = {
    fn: (impl?: Fn) => track(spyFn(impl as any) as any),
    spyOn: (object: any, method: any, accessType?: any) => track(spySpyOn(object, method, accessType) as any),
    isMockFunction,
    /** 타입 도우미: 받은 값을 그대로 돌려준다 (Vitest 의 vi.mocked 와 같음) */
    mocked: <T>(item: T): T => item,
    clearAllMocks: () => forEachMock((m) => m.mockClear()),
    resetAllMocks: () => forEachMock((m) => m.mockReset()),
    restoreAllMocks: () => forEachMock((m) => m.mockRestore()),
    mock: (path: string, factory?: () => unknown) => moduleMocker(path, factory),
    /** 로더가 다른 import 보다 먼저 실행되게 끌어올린다 */
    hoisted: (factory: Fn) => factory(),
    stubGlobal: (name: string, value: unknown) => {
      if (!stubbedGlobals.has(name)) stubbedGlobals.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
      Object.defineProperty(globalThis, name, { value, writable: true, configurable: true, enumerable: true })
      return publicVi
    },
    unstubAllGlobals: () => {
      unstubAllGlobals()
      return publicVi
    },
    waitFor: retryUntil,
    waitUntil: (condition: Fn, options?: number | { timeout?: number; interval?: number }) =>
      retryUntil(async () => {
        const value = await condition()
        if (!value) throw new Error('vi.waitUntil 의 조건이 시간 안에 참이 되지 않았습니다.')
        return value
      }, options)
  }
  const publicVi = explainMissing(vi, 'vi.')
  const forEachMock = (action: (mock: MockInstance) => void) => {
    createdMocks.forEach(action)
    return publicVi
  }

  const test = makeTestApi()
  const vitestModule: Record<string, unknown> = explainMissing<Record<string, unknown>>({
    test,
    it: test,
    describe: explainMissing(describe, 'describe.'),
    expect: publicExpect,
    vi: publicVi,
    vitest: publicVi,
    beforeAll: hook('beforeAll'),
    beforeEach: hook('beforeEach'),
    afterEach: hook('afterEach'),
    afterAll: hook('afterAll')
  }, '')

  // --- 실행 ---
  function hasOnly(suite: Suite): boolean {
    return suite.children.some((child) => child.mode === 'only' || (child.kind === 'suite' && hasOnly(child)))
  }

  async function run(options: RunOptions = {}): Promise<TestCaseResult[]> {
    const timeoutMs = options.perTestTimeoutMs ?? 2000
    const random = options.shuffleSeed === undefined ? null : seededRandom(options.shuffleSeed)
    const onlyMode = hasOnly(root)
    const results: TestCaseResult[] = []

    const callHook = ({ fn, timeout }: HookDef) => withTimeout(Promise.resolve().then(() => fn()), timeout ?? timeoutMs)

    async function callAll(hooks: HookDef[]): Promise<void> {
      for (const hook of hooks) await callHook(hook)
    }

    /** beforeEach · beforeAll 을 부르고, 돌려준 정리 함수를 setupCleanups 에 모은다 (나중에 거꾸로 부르도록 앞에 넣는다) */
    async function callSetup(hooks: HookDef[], setupCleanups: HookDef[]): Promise<void> {
      for (const hook of hooks) {
        const cleanup = await callHook(hook)
        if (typeof cleanup === 'function') setupCleanups.unshift({ fn: cleanup as Fn, timeout: hook.timeout })
      }
    }

    function ordered(children: (Suite | TestDef)[]): (Suite | TestDef)[] {
      if (!random) return children
      const copy = [...children]
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        ;[copy[i], copy[j]] = [copy[j], copy[i]]
      }
      return copy
    }

    function selected(item: Suite | TestDef, parentOnly: boolean): boolean {
      if (item.mode === 'skip') return false
      const only = parentOnly || item.mode === 'only'
      if (item.kind === 'test') return !onlyMode || only
      return item.children.some((child) => selected(child, only))
    }

    async function runTest(test: TestDef, names: string[], parents: Suite[]): Promise<void> {
      const name = [...names, test.name].join(' > ')
      const { context, recorded } = createTestContext()
      currentTest = context
      expect.setState({ currentTestName: name, assertionCalls: 0, expectedAssertionsNumber: null, isExpectingAssertions: false })
      const setupCleanups: HookDef[] = []
      let error: unknown
      try {
        for (const suite of parents) await callSetup(suite.beforeEach, setupCleanups)
        const body = async () => {
          await test.fn()
          // await 하지 않은 resolves/rejects 도 끝까지 기다려 실패를 반영한다 (Vitest 2 와 같은 동작)
          const pending = await Promise.allSettled(recorded)
          const rejected = pending.find((p): p is PromiseRejectedResult => p.status === 'rejected')
          if (rejected) throw rejected.reason
        }
        await withTimeout(body(), test.timeout ?? timeoutMs)
        checkAssertionCount()
      } catch (e) {
        error = e
      }
      try {
        for (const suite of [...parents].reverse()) await callAll(suite.afterEach)
        await callAll(setupCleanups)
      } catch (e) {
        error ??= e
      }
      afterEachCleanups.forEach((cleanup) => cleanup())
      currentTest = null
      results.push(error === undefined ? { name, passed: true } : { name, passed: false, error: errorMessage(error) })
    }

    /** 실행할 수 없게 된 테스트를 중첩 describe 안쪽까지 모두 실패로 기록한다 */
    function failAll(children: (Suite | TestDef)[], names: string[], parentOnly: boolean, error: string): void {
      for (const child of children) {
        const path = [...names, child.name]
        if (child.kind === 'test') {
          results.push({ name: path.join(' > '), passed: false, error })
          continue
        }
        const only = parentOnly || child.mode === 'only'
        failAll(ordered(child.children).filter((item) => selected(item, only)), path, only, error)
      }
    }

    async function runSuite(suite: Suite, names: string[], parents: Suite[], parentOnly: boolean): Promise<void> {
      const only = parentOnly || suite.mode === 'only'
      const children = ordered(suite.children).filter((child) => selected(child, only))
      if (children.length === 0) return
      const chain = [...parents, suite]
      const path = suite.name ? [...names, suite.name] : names

      const setupCleanups: HookDef[] = []
      try {
        await callSetup(suite.beforeAll, setupCleanups)
      } catch (e) {
        failAll(children, path, only, `beforeAll 실패: ${errorMessage(e)}`)
        return
      }
      for (const child of children) {
        if (child.kind === 'test') await runTest(child, path, chain)
        else await runSuite(child, path, chain, only)
      }
      try {
        await callAll(suite.afterAll)
        await callAll(setupCleanups)
      } catch (e) {
        results.push({ name: [...path, 'afterAll'].join(' > '), passed: false, error: `afterAll 실패: ${errorMessage(e)}` })
      }
    }

    try {
      await runSuite(root, [], [], false)
    } finally {
      cleanups.forEach((cleanup) => cleanup())
    }
    return results
  }

  return {
    vitestModule,
    run,
    setModuleMocker: (mocker) => {
      moduleMocker = mocker
    },
    addCleanup: (cleanup) => cleanups.push(cleanup),
    addAfterEachCleanup: (cleanup) => afterEachCleanups.push(cleanup),
    isInTest: () => currentTest !== null,
    vi: publicVi,
    extendVi: (extra) => Object.assign(vi, extra)
  }
}
