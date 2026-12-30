import { describe, it, expect, vi } from 'vitest'
import { createTestRuntime } from '@/lib/test-runner/runtime'

/** 런타임의 vitest 모듈을 꺼내 테스트를 등록한 뒤 실행한다 */
function setup(register: (v: Record<string, any>) => void, options?: Parameters<ReturnType<typeof createTestRuntime>['run']>[0]) {
  const runtime = createTestRuntime()
  register(runtime.vitestModule as Record<string, any>)
  return runtime.run(options)
}

describe('테스트 런타임', () => {
  it('통과와 실패를 구분한다', async () => {
    const results = await setup(({ test, expect: e }) => {
      test('a', () => e(1 + 1).toBe(2))
      test('b', () => e([1]).toEqual([2]))
    })
    expect(results).toHaveLength(2)
    expect(results[0]).toEqual({ name: 'a', passed: true })
    expect(results[1].name).toBe('b')
    expect(results[1].passed).toBe(false)
    expect(results[1].error).toContain('expected')
  })

  it('describe 이름을 붙이고 beforeEach/afterEach 순서를 지킨다', async () => {
    const calls: string[] = []
    const results = await setup(({ describe: d, test, beforeAll, beforeEach, afterEach, afterAll }) => {
      d('장바구니', () => {
        beforeAll(() => { calls.push('beforeAll') })
        beforeEach(() => { calls.push('beforeEach') })
        afterEach(() => { calls.push('afterEach') })
        afterAll(() => { calls.push('afterAll') })
        test('t1', () => { calls.push('t1') })
        test('t2', () => { calls.push('t2') })
      })
    })
    expect(calls).toEqual(['beforeAll', 'beforeEach', 't1', 'afterEach', 'beforeEach', 't2', 'afterEach', 'afterAll'])
    expect(results.map((r) => r.name)).toEqual(['장바구니 > t1', '장바구니 > t2'])
  })

  it('test.each 는 행마다 테스트를 만든다', async () => {
    const results = await setup(({ test, expect: e }) => {
      test.each([[1, 2], [2, 3]])('%i + 1 = %i', (a: number, b: number) => e(a + 1).toBe(b))
    })
    expect(results.map((r) => r.name)).toEqual(['1 + 1 = 2', '2 + 1 = 3'])
    expect(results.every((r) => r.passed)).toBe(true)
  })

  it('toThrow · resolves · rejects 가 동작한다', async () => {
    const results = await setup(({ test, expect: e }) => {
      test('throw', () => e(() => { throw new Error('너무 짧음') }).toThrow('짧음'))
      test('resolves', async () => { await e(Promise.resolve(3)).resolves.toBe(3) })
      test('rejects', async () => { await e(Promise.reject(new Error('x'))).rejects.toThrow('x') })
      test('resolves 실패', async () => { await e(Promise.resolve(3)).resolves.toBe(4) })
    })
    expect(results.map((r) => r.passed)).toEqual([true, true, true, false])
  })

  it('vi.fn 매처가 동작한다', async () => {
    const results = await setup(({ test, expect: e, vi }) => {
      test('호출 검사', async () => {
        const send = vi.fn()
        send('a@a.com', 1)
        e(send).toHaveBeenCalledWith('a@a.com', 1)
        e(send).toHaveBeenCalledTimes(1)
        const get = vi.fn().mockReturnValue(5)
        e(get()).toBe(5)
        const load = vi.fn().mockResolvedValue('ok')
        e(await load()).toBe('ok')
      })
      test('호출 안 됨', () => {
        const send = vi.fn()
        e(send).toHaveBeenCalled()
      })
    })
    expect(results.map((r) => r.passed)).toEqual([true, false])
  })

  it('async 테스트가 시간 제한을 넘으면 실패한다', async () => {
    const results = await setup(({ test }) => {
      test('느림', async () => { await new Promise((r) => setTimeout(r, 200)) })
    }, { perTestTimeoutMs: 50 })
    expect(results[0].passed).toBe(false)
    expect(results[0].error).toContain('시간 제한')
  })

  it('await 없는 rejects 실패도 그 테스트의 실패로 기록한다', async () => {
    const results = await setup(({ test, expect: e }) => {
      test('x', () => { e(Promise.resolve(1)).rejects.toThrow() })
      test('y', () => { e(1).toBe(1) })
    })
    expect(results.map((r) => r.passed)).toEqual([false, true])
  })

  it('test.only 가 있으면 그것만, test.skip 은 건너뛴다', async () => {
    const onlyResults = await setup(({ test, expect: e }) => {
      test('a', () => e(1).toBe(1))
      test.only('b', () => e(1).toBe(1))
    })
    expect(onlyResults.map((r) => r.name)).toEqual(['b'])

    const skipResults = await setup(({ test, it: i, expect: e }) => {
      test.skip('a', () => e(1).toBe(2))
      i('b', () => e(1).toBe(1))
    })
    expect(skipResults.map((r) => r.name)).toEqual(['b'])
  })
})

describe('runTests (소스 로더)', () => {
  const run = async (testSource: string, modules: Record<string, string>) => {
    const { runTests } = await import('@/lib/test-runner/run-tests')
    return runTests({ testSource, testPath: 'src/x.test.ts', modules })
  }

  it('상대 경로 import 로 구현을 불러와 실행한다', async () => {
    const result = await run(
      `import { test, expect } from 'vitest'\nimport { sum } from './sum'\ntest('더하기', () => { expect(sum(1, 2)).toBe(3) })`,
      { 'src/sum.ts': 'export function sum(a: number, b: number) { return a + b }' }
    )
    expect(result.loadError).toBeUndefined()
    expect(result.tests).toEqual([{ name: '더하기', passed: true }])
  })

  it('TS 문법이 섞인 테스트도 실행한다', async () => {
    const result = await run(
      `import { test, expect, vi } from 'vitest'
interface Item { price: number }
const items: Item[] = [{ price: 1 }]
const mode = 'a' as const
test('타입', () => {
  const get = vi.fn<() => number>(() => 3)
  expect(get()).toBe(3)
  expect(items.length as number).toBe(1)
  expect(mode).toBe('a')
})`,
      {}
    )
    expect(result.loadError).toBeUndefined()
    expect(result.tests[0].passed).toBe(true)
  })

  it('vi.mocked 는 받은 값을 그대로 돌려준다 (타입 도우미)', async () => {
    const result = await run(
      `import { test, expect, vi } from 'vitest'
import { sendMail } from './mailer'
vi.mock('./mailer', () => ({ sendMail: vi.fn() }))
test('mocked', () => {
  vi.mocked(sendMail).mockReturnValue('ok')
  expect(vi.mocked(sendMail)).toBe(sendMail)
  expect(sendMail('a')).toBe('ok')
})`,
      { 'src/mailer.ts': `export function sendMail(to: string) { return to }` }
    )
    expect(result.loadError).toBeUndefined()
    expect(result.tests).toEqual([{ name: 'mocked', passed: true }])
  })

  it('vi.mock 은 import 보다 먼저 적용된다', async () => {
    const result = await run(
      `import { test, expect, vi } from 'vitest'
import { signup } from './signup'
import { sendMail } from './mailer'
vi.mock('./mailer', () => ({ sendMail: vi.fn() }))
test('메일', () => {
  signup('a@a.com')
  expect(sendMail).toHaveBeenCalledWith('a@a.com')
})`,
      {
        'src/signup.ts': `import { sendMail } from './mailer'\nexport function signup(email: string) { sendMail(email) }`,
        'src/mailer.ts': `export function sendMail(to: string) { throw new Error('진짜 메일 발송') }`
      }
    )
    expect(result.loadError).toBeUndefined()
    expect(result.tests).toEqual([{ name: '메일', passed: true }])
  })

  it('실행마다 모듈을 새로 불러온다', async () => {
    const modules = { 'src/counter.ts': 'let count = 0\nexport function inc() { return ++count }' }
    const source = `import { test, expect } from 'vitest'\nimport { inc } from './counter'\ntest('한 번', () => { expect(inc()).toBe(1) })`
    expect((await run(source, modules)).tests[0].passed).toBe(true)
    expect((await run(source, modules)).tests[0].passed).toBe(true)
  })

  it('알 수 없는 모듈은 loadError 로 알려 준다', async () => {
    // 쓰이지 않는 import 는 TS 규칙대로 지워지므로(진짜 Vitest 도 같음) 실제로 쓴다
    const result = await run(`import _ from 'lodash'\nimport { test } from 'vitest'\ntest('a', () => { _.sum([1]) })`, {})
    expect(result.tests).toEqual([])
    expect(result.loadError).toContain('lodash')
  })

  it('없는 상대 경로도 loadError 로 알려 준다', async () => {
    const result = await run(`import { sum } from './crat'\nimport { test } from 'vitest'\ntest('a', () => { sum(1, 2) })`, {})
    expect(result.loadError).toContain('./crat')
  })

  it('문법 오류는 loadError 로 알려 준다', async () => {
    const result = await run(`import { test } from 'vitest'\ntest('a', () => {`, {})
    expect(result.tests).toEqual([])
    expect(result.loadError).toBeTruthy()
  })
})

describe('가짜 타이머와 실행 변형', () => {
  const run = async (testSource: string, extra: { systemTime?: string; shuffleSeed?: number } = {}) => {
    const { runTests } = await import('@/lib/test-runner/run-tests')
    return runTests({ testSource, testPath: 'src/x.test.ts', modules: {}, ...extra })
  }
  const header = `import { test, expect, vi } from 'vitest'\n`

  it('advanceTimersByTime 으로 setTimeout 을 앞당긴다', async () => {
    const result = await run(header + `test('타이머', () => {
  vi.useFakeTimers()
  const done = vi.fn()
  setTimeout(done, 1000)
  vi.advanceTimersByTime(999)
  expect(done).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(done).toHaveBeenCalledTimes(1)
  vi.useRealTimers()
})`)
    expect(result.tests).toEqual([{ name: '타이머', passed: true }])
  })

  it('setSystemTime 으로 날짜를 고정한다', async () => {
    const result = await run(header + `test('날짜', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
  expect(new Date().toISOString()).toBe('2026-01-01T00:00:00.000Z')
})`)
    expect(result.tests[0].passed).toBe(true)
  })

  it('가짜 타이머는 다음 테스트로 새지 않는다', async () => {
    const result = await run(header + `test('켜기만 함', () => { vi.useFakeTimers() })
test('진짜 타이머', async () => {
  await new Promise((resolve) => setTimeout(resolve, 5))
})`)
    expect(result.tests.map((t) => t.passed)).toEqual([true, true])
    // 실행이 끝난 뒤에도 바깥 타이머가 진짜인지
    await new Promise((resolve) => setTimeout(resolve, 1))
  })

  it('systemTime 입력은 실행 전체의 현재 시각을 바꾼다', async () => {
    const result = await run(header + `test('연도', () => { expect(new Date().getUTCFullYear()).toBe(2030) })`, {
      systemTime: '2030-05-05T00:00:00Z'
    })
    expect(result.tests[0].passed).toBe(true)
    expect(new Date().getUTCFullYear()).not.toBe(2030)
  })

  it('systemTime 실행에서 가짜 타이머를 안 쓴 테스트 뒤 useRealTimers 를 불러도 깨지지 않는다', async () => {
    const result = await run(
      `import { test, expect, vi, afterEach } from 'vitest'
afterEach(() => { vi.useRealTimers() })
test('가짜 타이머 사용', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
  expect(new Date().getUTCFullYear()).toBe(2026)
})
test('안 씀 1', () => { expect(new Date().getUTCFullYear()).toBe(2030) })
test('안 씀 2', () => { expect(new Date().getUTCFullYear()).toBe(2030) })`,
      { systemTime: '2030-05-05T00:00:00Z' }
    )
    expect(result.tests.map((t) => [t.name, t.passed, t.error])).toEqual([
      ['가짜 타이머 사용', true, undefined],
      ['안 씀 1', true, undefined],
      ['안 씀 2', true, undefined]
    ])
    expect(new Date().getUTCFullYear()).not.toBe(2030)
  })

  it('shuffleSeed 가 같으면 순서가 같고, 다르면 순서가 바뀔 수 있다', async () => {
    const source = header + `const order: string[] = []
${['a', 'b', 'c', 'd', 'e'].map((n) => `test('${n}', () => { order.push('${n}') })`).join('\n')}`
    const names = async (seed: number) => (await run(source, { shuffleSeed: seed })).tests.map((t) => t.name).join('')
    expect(await names(1)).toBe(await names(1))
    const seeds = await Promise.all([1, 2, 3, 4].map(names))
    expect(new Set(seeds).size).toBeGreaterThan(1)
  })
})

describe('gradeTestSuite (채점)', () => {
  const CART = `export function shipping(total: number) { return total >= 50000 ? 0 : 3000 }`
  const spec = {
    testFile: 'src/cart.test.ts',
    modules: { 'src/cart.ts': CART },
    mutants: [
      { description: '5만 원 "이상" 을 "초과" 로 계산', modules: { 'src/cart.ts': CART.replace('>=', '>') } },
      { description: '배송비 2500원', modules: { 'src/cart.ts': CART.replace('3000', '2500') } }
    ]
  }
  const file = (content: string) => [{ path: 'src/cart.test.ts', content }]
  const GOOD = `import { test, expect } from 'vitest'
import { shipping } from './cart'
test('5만 원부터 무료', () => { expect(shipping(50000)).toBe(0) })
test('그 아래는 3000원', () => { expect(shipping(49999)).toBe(3000) })`

  const grade = async (...args: any[]) => {
    const { gradeTestSuite } = await import('@/lib/test-runner/grade')
    return (gradeTestSuite as any)(...args)
  }

  it('정답에서 통과하고 모든 돌연변이를 잡으면 오류가 없다', async () => {
    const result = await grade(spec, file(GOOD))
    expect(result.errors).toEqual([])
    expect(result.report.mutants.map((m: any) => m.caught)).toEqual([true, true])
    expect(result.report.baseline.tests).toHaveLength(2)
  })

  it('equivalents 중 하나라도 실패하면 내부 구현 검사 오류를 낸다', async () => {
    const RATES = `export const rates = { fee: () => 3000 }
export function shipping(total: number) { return total >= 50000 ? 0 : rates.fee() }`
    const eqSpec = {
      testFile: 'src/cart.test.ts',
      modules: { 'src/cart.ts': RATES },
      mutants: [{ description: '배송비 2500원', modules: { 'src/cart.ts': RATES.replace('3000', '2500') } }],
      equivalents: [{ description: 'fee() 대신 상수 사용', modules: { 'src/cart.ts': RATES.replace('rates.fee()', '3000') } }]
    }
    const SPYING = `import { test, expect, vi } from 'vitest'
import { shipping, rates } from './cart'
test('fee 를 부른다', () => {
  const spy = vi.spyOn(rates, 'fee')
  expect(shipping(1000)).toBe(3000)
  expect(spy).toHaveBeenCalledTimes(1)
})`
    const bad = await grade(eqSpec, file(SPYING))
    expect(bad.errors).toEqual([
      '구현 방식만 바꿨는데 실패합니다: fee() 대신 상수 사용 — 동작이 아니라 내부 구현을 검사하고 있습니다.'
    ])

    const good = await grade(eqSpec, file(GOOD))
    expect(good.errors).toEqual([])
  })

  it('의미 없는 테스트는 돌연변이를 못 잡는다', async () => {
    const result = await grade(spec, file(`import { test, expect } from 'vitest'\ntest('t', () => expect(1).toBe(1))`))
    expect(result.errors).toEqual([
      '버그를 못 잡았습니다: 5만 원 "이상" 을 "초과" 로 계산 — 이 버그가 있는 코드에서도 모든 테스트가 통과합니다.',
      '버그를 못 잡았습니다: 배송비 2500원 — 이 버그가 있는 코드에서도 모든 테스트가 통과합니다.'
    ])
  })

  it('정답에서 실패하는 테스트는 돌연변이 검사 전에 알려 준다', async () => {
    const result = await grade(spec, file(GOOD.replace('toBe(0)', 'toBe(1)')))
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toMatch(/^올바른 코드인데 실패하는 테스트가 있습니다: 5만 원부터 무료 — /)
    expect(result.report.mutants).toEqual([])
  })

  it('빈 테스트 파일은 테스트가 없다고 알려 준다', async () => {
    const result = await grade(spec, file(`// TODO`))
    expect(result.errors).toEqual(['테스트가 하나도 없습니다. test(...) 또는 it(...) 로 테스트를 작성하세요.'])
  })

  it('불러오지 못하면 실행할 수 없다고 알려 준다', async () => {
    const result = await grade(spec, file(`import { test } from 'vitest'\ntest('a', () => {`))
    expect(result.errors[0]).toMatch(/^테스트 파일을 실행할 수 없습니다: /)
  })

  it('learnerModules 는 학습자 파일로 실행하고 hiddenTests 로 검사한다', async () => {
    const tdd = {
      ...spec,
      learnerModules: ['src/cart.ts'],
      hiddenTests: `import { test, expect } from 'vitest'\nimport { shipping } from './cart'\ntest('숨은: 기준 금액', () => { expect(shipping(50000)).toBe(0) })`
    }
    const wrong = await grade(tdd, [...file(GOOD), { path: 'src/cart.ts', content: CART.replace('>=', '>') }])
    expect(wrong.errors).toEqual(['구현이 요구사항을 만족하지 않습니다: 숨은: 기준 금액'])

    const right = await grade(tdd, [...file(GOOD), { path: 'src/cart.ts', content: CART }])
    expect(right.errors).toEqual([])
  })

  it('runs 의 모든 조건에서 통과해야 한다', async () => {
    const flaky = `import { test, expect } from 'vitest'
import { shipping } from './cart'
test('연말 아님', () => { expect(new Date().getUTCFullYear()).toBeLessThan(2030); expect(shipping(50000)).toBe(0); expect(shipping(1)).toBe(3000) })`
    const result = await grade({ ...spec, runs: [{}, { systemTime: '2030-01-01T00:00:00Z' }] }, file(flaky))
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toContain('2030')
  })

  it('Worker 가 시간 안에 답하지 않으면 시간 초과로 끝낸다', async () => {
    const { runTestsInWorker } = await import('@/lib/test-runner/run-in-worker')
    const fake = { terminate: vi.fn(), postMessage: vi.fn(), onmessage: null, onerror: null }
    const result = await runTestsInWorker(
      { testSource: '', testPath: 'src/a.test.ts', modules: {} },
      { totalTimeoutMs: 50, createWorker: () => fake as any }
    )
    expect(result.loadError).toContain('시간 초과')
    expect(fake.terminate).toHaveBeenCalled()
  })
})

describe('validateStep 연결', () => {
  it('validateStep 은 testSuite 결과를 오류와 보고서로 돌려준다', async () => {
    const { useValidator } = await import('@/composables/use-validator')
    const step: any = {
      id: 'zz-test-suite', title: 't', order: 0, category: 'advanced',
      content: { mission: '', theory: '', objectives: [] },
      initialFiles: [],
      validator: {
        staticChecks: [], dynamicChecks: [],
        testSuite: {
          testFile: 'src/a.test.ts',
          modules: { 'src/a.ts': 'export const one = () => 1' },
          mutants: [{ description: '2 를 돌려줌', modules: { 'src/a.ts': 'export const one = () => 2' } }]
        }
      },
      hints: []
    }
    const files = [{ name: 'a.test.ts', path: 'src/a.test.ts', content: `import { test, expect } from 'vitest'\ntest('t', () => expect(1).toBe(1))` }]
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const result = await useValidator().validateStep(step, files as any, { success: true, output: '', logs: ['Mock Runtime'] })
    log.mockRestore()
    expect(result.passed).toBe(false)
    expect(result.errors.map((e) => e.message)).toEqual(['버그를 못 잡았습니다: 2 를 돌려줌 — 이 버그가 있는 코드에서도 모든 테스트가 통과합니다.'])
    expect(result.testSuiteReport?.mutants[0].caught).toBe(false)
  })
})
