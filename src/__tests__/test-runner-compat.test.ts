import { describe, it, expect, vi } from 'vitest'
import { CURRICULUMS } from '@/data/curriculum-steps'
import { runTests } from '@/lib/test-runner/run-tests'
import { useValidator } from '@/composables/use-validator'

const HEADER = `import { test, describe, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest'\n`
const run = (body: string, modules: Record<string, string> = {}) =>
  runTests({ testSource: HEADER + body, testPath: 'src/x.test.ts', modules })

/** 모두 통과해야 한다. 실패하면 이유가 보이도록 결과를 그대로 비교한다 */
async function expectAllPass(body: string, count: number, modules?: Record<string, string>) {
  const result = await run(body, modules)
  expect(result.loadError).toBeUndefined()
  expect(result.tests.filter((t) => !t.passed)).toEqual([])
  expect(result.tests).toHaveLength(count)
}

describe('가짜 타이머', () => {
  it.each([['beforeAll', 'beforeAll(() => { vi.useFakeTimers() })'], ['파일 맨 위', 'vi.useFakeTimers()']])(
    '%s 에서 켜면 모든 테스트에서 유지되고 실행 뒤에는 해제된다', async (_name, setup) => {
      const body = `const f = () => { const s = vi.fn(); setTimeout(s, 10); vi.advanceTimersByTime(10); expect(s).toHaveBeenCalled() }\n`
      await expectAllPass(`${setup}\n${body}test('a', f)\ntest('b', f)`, 2)
      await new Promise((resolve) => setTimeout(resolve, 1))
    })

  it('setImmediate 가 없는 브라우저에서도 켤 수 있다', async () => {
    vi.stubGlobal('setImmediate', undefined)
    vi.stubGlobal('clearImmediate', undefined)
    Reflect.deleteProperty(globalThis, 'setImmediate')
    Reflect.deleteProperty(globalThis, 'clearImmediate')
    try {
      await expectAllPass(`test('t', () => { vi.useFakeTimers(); const s = vi.fn(); setTimeout(s, 5); vi.advanceTimersByTime(5); expect(s).toHaveBeenCalled() })`, 1)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('now · toFake 옵션과 이어 부르기를 지원한다', async () => {
    await expectAllPass(`test('now', () => {
  vi.useFakeTimers({ now: new Date('2020-06-01') })
  expect(new Date().getFullYear()).toBe(2020)
})
test('chain', async () => {
  vi.useFakeTimers().setSystemTime(new Date('2021-06-01')).advanceTimersByTime(1)
  expect(new Date().getFullYear()).toBe(2021)
  expect(await vi.advanceTimersByTimeAsync(1)).toBe(vi)
})
test('toFake', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: 0 })
  await new Promise((r) => setTimeout(r, 1))
  expect(Date.now()).toBe(0)
})`, 3)
  })
})

describe('vi.mock · vi.hoisted 끌어올리기', () => {
  const modules = { 'src/a.ts': `export const mail = () => 'real'`, 'src/b.ts': `import { mail } from './a'\nexport const send = () => mail()` }
  it.each([
    ['괄호 주석', `// 1) 가짜 메일\n mail: () => 'fake',`],
    ['따옴표 주석', `// don't\n mail: () => 'fake',`],
    ['블록 주석', `/* it's :) */ mail: () => 'fake',`],
    ['정규식', `mail: () => ("x)'".replace(/[)'"/]/g, '') === 'x' ? 'fake' : 'bad'),`],
    ['템플릿 중첩', 'mail: () => `${[")"].length ? `fake` : ")"}`,'],
    ['나눗셈', `n: (4) / 2, mail: () => 'fake', m: 1 / 1,`]
  ])('팩토리 안의 %s', async (_name, inner) => {
    await expectAllPass(`import { send } from './b'\nvi.mock('./a', () => ({\n ${inner}\n}))\ntest('t', () => { expect(send()).toBe('fake') })`, 1, modules)
  })

  it('vi.hoisted 로 만든 값을 팩토리에서 쓴다', async () => {
    await expectAllPass(`import { send } from './b'
const { mail } = vi.hoisted(() => ({
  mail: vi.fn(() => 'fake'),
}))
vi.mock('./a', () => ({ mail }))
test('t', () => { expect(send()).toBe('fake'); expect(mail).toHaveBeenCalledTimes(1) })`, 1, modules)
  })

  it('async 팩토리는 쓸 수 없다고 알려 준다', async () => {
    const result = await run(`import { send } from './b'\nvi.mock('./a', async () => ({ mail: () => 'x' }))\ntest('t', () => { send() })`, modules)
    expect(result.loadError).toContain('async 함수')
  })
})

it("'./math.js' 로 math.ts 를 import · mock 할 수 있다", async () => {
  const modules = { 'src/math.ts': 'export const one = () => 1' }
  await expectAllPass(`import { one } from './math.js'\ntest('t', () => { expect(one()).toBe(1) })`, 1, modules)
  await expectAllPass(`import { one } from './math'\nvi.mock('./math.js', () => ({ one: () => 2 }))\ntest('t', () => { expect(one()).toBe(2) })`, 1, modules)
})

describe('Vitest API', () => {
  it('expect.assertions · hasAssertions', async () => {
    const { tests } = await run(`test('ok', async () => { expect.assertions(2); expect(1).toBe(1); await expect(Promise.reject(new Error('x'))).rejects.toThrow('x') })
test('부족', () => { expect.assertions(1) })
test('없음', () => { expect.hasAssertions() })
test('초기화', () => { expect(1).toBe(1) })`)
    expect(tests.map((t) => t.passed)).toEqual([true, false, false, true])
    expect(tests[1].error).toContain('1번 불려야 하는데 0번')
  })

  it('옵션 형식 · concurrent · skipIf · 테스트 컨텍스트', async () => {
    await expectAllPass(`test('a', { timeout: 100 }, () => {})
test('skip', { skip: true }, () => { throw new Error('x') })
test.concurrent('b', async ({ expect }) => { expect(1).toBe(1) })
test.each([1, 2])('c%i', { timeout: 100 }, (n) => { expect(n).toBeGreaterThan(0) })
test.skipIf(true)('d', () => { throw new Error('x') })
describe('묶음', { timeout: 100 }, () => { test('e', () => {}) })`, 5)
    const { tests } = await run(`test('느림', { timeout: 20 }, () => new Promise(() => {}))`)
    expect(tests[0].error).toContain('20ms')
  })

  it('beforeEach 가 돌려준 정리 함수를 afterEach 뒤에 부른다', async () => {
    await expectAllPass(`const log = []
beforeEach(() => { log.push('set'); return () => { log.push('clean') } })
afterEach(() => { log.push('after') })
test('a', () => {})
test('b', () => { expect(log).toEqual(['set', 'after', 'clean', 'set']) })`, 2)
  })

  it('stubGlobal 은 되돌릴 수 있고 실행 뒤에 남지 않는다', async () => {
    const original = globalThis.fetch
    await expectAllPass(`test('a', () => {
  vi.stubGlobal('fetch', () => 'fake'); vi.stubGlobal('zzNew', 1)
  expect(fetch()).toBe('fake')
  vi.unstubAllGlobals()
  expect('zzNew' in globalThis).toBe(false)
  vi.stubGlobal('fetch', 1)
})`, 1)
    expect(globalThis.fetch).toBe(original)
  })

  it('waitFor · waitUntil 은 진짜 · 가짜 타이머에서 동작한다', async () => {
    await expectAllPass(`test('real', async () => {
  let done = false; setTimeout(() => { done = true }, 30)
  await vi.waitFor(() => { expect(done).toBe(true) }, { interval: 10 })
})
test('fake', async () => {
  vi.useFakeTimers()
  let done = false; setTimeout(() => { done = true }, 100)
  expect(await vi.waitUntil(() => done, { interval: 50 })).toBe(true)
})`, 2)
    const { tests } = await run(`test('t', () => vi.waitFor(() => { throw new Error('아직') }, { timeout: 20, interval: 10 }))`)
    expect(tests[0].error).toBe('아직')
  })

  it.each([['vi.importActual', `vi.importActual('./a')`], ['expect.poll', 'expect.poll(() => 1)'], ['test.fails', `test.fails('x', () => {})`]])(
    '%s 는 지원하지 않는다고 알려 준다', async (name, code) => {
      const result = await run(`${code}\ntest('t', () => {})`)
      expect(result.loadError).toContain(`${name}() 를 지원하지 않습니다`)
    })
})

describe('끝나지 않는 코드 · 처리되지 않은 에러', () => {
  const quick = (body: string, extra = {}) =>
    runTests({ testSource: HEADER + body, testPath: 'src/x.test.ts', modules: {}, perTestTimeoutMs: 30, ...extra })
  const NEVER = '() => new Promise(() => {})'

  it('await 하지 않은 resolves 가 끝나지 않아도 그 테스트만 시간 초과로 실패한다', async () => {
    const { tests } = await quick(`test('멈춤', () => { expect(new Promise(() => {})).resolves.toBe(1) })\ntest('다음', () => {})`)
    expect(tests.map((t) => [t.name, t.passed])).toEqual([['멈춤', false], ['다음', true]])
    expect(tests[0].error).toContain('시간 제한(30ms)')
  })

  it.each(['beforeEach', 'afterEach', 'beforeAll'])('%s 가 끝나지 않으면 시간 초과로 실패한다', async (hook) => {
    const { tests } = await quick(`${hook}(${NEVER})\ntest('t', () => {})`)
    expect(tests).toHaveLength(1)
    expect(tests[0].error).toContain('시간 제한(30ms)')
  })

  it('훅의 두 번째 인자로 시간을 늘릴 수 있다', async () => {
    const { tests } = await quick(`beforeEach(() => new Promise((r) => setTimeout(r, 60)), 1000)\ntest('t', () => {})`)
    expect(tests).toEqual([{ name: 't', passed: true }])
  })

  it('처리되지 않은 프라미스 거부는 실패로 기록하고, 듣기를 그만둔다', async () => {
    const stop = vi.fn()
    const result = await runTests({ testSource: HEADER + `test('t', () => {})`, testPath: 'src/x.test.ts', modules: {} }, (onRejection) => {
      setTimeout(() => onRejection(new Error('zzz')), 0)
      return stop
    })
    expect(result.tests.map((t) => [t.name, t.passed])).toEqual([['t', true], ['처리되지 않은 에러', false]])
    expect(result.tests[1].error).toContain('zzz')
    expect(stop).toHaveBeenCalledTimes(1)
  })

  it('getRealSystemTime 은 가짜 시계 중에도 진짜 시각을 돌려준다', async () => {
    const body = `test('t', () => { vi.useFakeTimers({ now: 0 }); expect(vi.getRealSystemTime()).toBeGreaterThan(1.7e12) })`
    for (const extra of [{}, { systemTime: '2030-01-01T00:00:00Z' }]) expect((await quick(body, extra)).tests[0].error).toBeUndefined()
  })
})

describe('로컬 실습 안내', () => {
  const steps = CURRICULUMS.find((c) => c.id === 'testing')!.steps
  const guide = (id: string) => steps.find((s) => s.id === id)!.content.localPractice!

  it('명령 블록에 Windows 셸에서 안 되는 문법이 없다', () => {
    for (const step of steps) {
      for (const [, block] of (step.content.localPractice ?? '').matchAll(/```bash\n([\s\S]*?)```/g)) {
        expect(block, step.id).not.toMatch(/&&|^[A-Z_]+=/m)
      }
    }
  })

  it('Fastify 설치는 실행 전에, 폴더 만들기와 따로 안내한다', () => {
    for (const id of ['test-3-1', 'test-3-2', 'test-3-3', 'test-3-4', 'test-4-final']) {
      const text = guide(id)
      expect(text, id).toMatch(/이미 만들었어도[^`]*```bash\nnpm install fastify/)
      expect(text.indexOf('npm install fastify'), id).toBeLessThan(text.indexOf('npx vitest run'))
    }
    expect(guide('test-1-1')).not.toContain('fastify')
  })
})

describe('정규식 채점이 다른 올바른 표기도 받는다', () => {
  const steps = CURRICULUMS.find((c) => c.id === 'testing')!.steps
  const failures = async (id: string, edit: (answer: string) => string) => {
    const step = steps.find((s) => s.id === id)!
    const files = step.initialFiles.map((f) => ({ ...f }))
    const target = files.find((f) => !f.readonly)!
    const answer = step.hints.at(-1)!.codeSnippet!
    target.content = edit(answer)
    expect(target.content).not.toBe(answer)
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const result = await useValidator().validateStep(step, files as any, { success: true, output: '', logs: ['Mock Runtime'] })
    log.mockRestore()
    return result.errors.map((e) => e.message)
  }

  it.each<[string, string, (a: string) => string]>([
    ['test-3-3', 'Authorization', (a) => a.replace(/authorization:/g, 'Authorization:')],
    ['test-3-3', 'toEqual', (a) => a.replace(/statusCode\)\.toBe\(/g, 'statusCode).toEqual(')],
    ['test-3-4', 'verifyToken 먼저', (a) => a.replace(/buildApp\(\{ .*? \}\) \}\)/, 'buildApp({ verifyToken: () => ({ userId: 1 }), postService })')],
    ['test-3-4', '변수로 전달', (a) => a.replace(/app = buildApp\(.*\)/, 'const deps = { postService, verifyToken }\n  app = buildApp(deps)')],
    ['test-4-4', 'findUniqueOrThrow', (a) => a.replace(/findUnique\(/g, 'findUniqueOrThrow(')],
    ['test-4-4', 'toHaveProperty', (a) => a.replace("toMatchObject({ code: 'P2002' })", "toHaveProperty('code', 'P2002')")],
    ['test-4-4', 'stock toMatchObject', (a) => a.replace(/expect\(after!\.stock\)\.toBe\((\d+)\)/g, 'expect(after).toMatchObject({ stock: $1 })')],
    ['test-5-final', '따옴표', (a) => a.replace(/image: (mysql:\S+)/, 'image: "$1"').replace('MYSQL_DATABASE: study_test', 'MYSQL_DATABASE: "study_test"')],
    ['test-5-final', '여러 줄 run', (a) => a.replace(/- run: npx prisma db push[\s\S]*npx vitest run/, '- run: |\n          npx prisma db push\n          npx vitest run')]
  ])('%s · %s', async (id, _name, edit) => {
    expect(await failures(id, edit)).toEqual([])
  })

  it.each<[string, string, (a: string) => string]>([
    ['test-3-3', '토큰', (a) => a.replace(/, headers: \{[^}]*\}/g, '')],
    ['test-3-4', '가짜 서비스', (a) => a.replace(/buildApp\(.*\)/, 'buildApp()')],
    ['test-4-4', '다시 읽어', (a) => a.replace(/findUnique\(/g, 'update(')],
    ['test-4-4', '재고를 다시', (a) => a.replace(/ {2}expect\(after!.*\n/g, '')],
    ['test-4-4', 'P2002', (a) => a.replace(".rejects.toMatchObject({ code: 'P2002' })", '.rejects.toThrow()')],
    ['test-5-final', 'prisma db push', (a) => a.replace(/.*npx prisma db push.*\n/, '')]
  ])('%s 에서 %s 확인을 빠뜨리면 여전히 거부한다', async (id, message, edit) => {
    expect((await failures(id, edit)).join('\n')).toContain(message)
  })
})
