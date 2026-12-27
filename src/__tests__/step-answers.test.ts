import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import { CURRICULUM_STEPS } from '@/data/curriculum-steps'
import { useValidator } from '@/composables/use-validator'
import { splitCodeSnippetIntoFiles } from '@/utils/code-snippet-processor'
import { runFunctionTests } from '@/utils/function-test-runner'

const { validateStep } = useValidator()

async function errorsFor(stepId: string, contents: Record<string, string>): Promise<string[]> {
  const step = CURRICULUM_STEPS.find((s) => s.id === stepId)
  if (!step) throw new Error(`스텝을 찾을 수 없습니다: ${stepId}`)
  const files = step.initialFiles.map((f) => ({
    name: f.name,
    path: f.path,
    content: contents[f.path] ?? f.content,
    readonly: f.readonly
  }))
  const result = await validateStep(step, files, { success: true, output: '', logs: ['Mock Runtime'] })
  return result.errors.map((e) => e.message)
}

describe('여러 파일 정답 분리', () => {
  const paths = ['prisma/schema.prisma', 'src/users/user.service.ts', 'server.ts']

  it('스텝의 실제 파일과 일치하는 `// 경로` 헤더로 나눈다', () => {
    const files = splitCodeSnippetIntoFiles('// server.ts\nconst a = 1\n\n// src/users/user.service.ts\nconst b = 2\n', paths)
    expect(files).toEqual([
      { name: 'server.ts', content: 'const a = 1' },
      { name: 'src/users/user.service.ts', content: 'const b = 2' }
    ])
  })

  it('헤더 뒤의 ` — 설명` 은 무시한다', () => {
    const files = splitCodeSnippetIntoFiles('// server.ts — 라우트 추가\nA\n// prisma/schema.prisma\nB\n', paths)
    expect(files.map((f) => f.name)).toEqual(['server.ts', 'prisma/schema.prisma'])
  })

  it('스텝에 없는 파일명 주석은 구분자로 취급하지 않는다', () => {
    const files = splitCodeSnippetIntoFiles('// server.ts\nA\n// helper.ts\nB\n', paths)
    expect(files).toEqual([])
  })

  it('헤더를 모르는 호출(기존 방식)은 이전과 동일하게 동작한다', () => {
    expect(splitCodeSnippetIntoFiles('// server.ts\nA\n// src/users/user.service.ts\nB\n')).toEqual([])
    expect(splitCodeSnippetIntoFiles('// @file: a.ts\nA\n// @file: b.ts\nB\n').map((f) => f.name)).toEqual(['a.ts', 'b.ts'])
  })
})

describe('검증 패턴 보정', () => {
  beforeAll(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
  })
  afterAll(() => {
    vi.restoreAllMocks()
  })

  const themeStore = (toggle: string) => `import { create } from 'zustand';
interface ThemeState { isDarkMode: boolean; toggleTheme: () => void }
export const useThemeStore = create<ThemeState>()((set) => ({
  isDarkMode: false,
  toggleTheme: () => ${toggle},
}));`

  it('week-8-1: 객체를 반환하는 올바른 토글을 통과시킨다', async () => {
    expect(await errorsFor('week-8-1', { 'stores/themeStore.ts': themeStore('set((state) => ({ isDarkMode: !state.isDarkMode }))') })).toEqual([])
  })

  it('week-8-1: 객체가 아닌 블록 문장(`=> { isDarkMode: ... }`)이라 동작하지 않는 토글은 거부한다', async () => {
    const errors = await errorsFor('week-8-1', { 'stores/themeStore.ts': themeStore('set((state) => { isDarkMode: !state.isDarkMode })') })
    expect(errors).toEqual(['set 함수를 호출하여 현재 isDarkMode의 상태를 반전시켜야 합니다.'])
  })

  it('week-8-3: 제네릭을 쓴 useQuery<T>({ ... }) 도 통과시킨다', async () => {
    const errors = await errorsFor('week-8-3', {
      'hooks/useUsers.ts': `import { useQuery } from '@tanstack/react-query';
export function useFetchUsers() {
  return useQuery<{ id: string }[]>({ queryKey: ['users'], queryFn: () => fetch('/api/users').then((r) => r.json()) });
}`
    })
    expect(errors).toEqual([])
  })

  it('week-7-final: useState<User[]>(initialUsers) 제네릭 표기를 통과시킨다', async () => {
    const step = CURRICULUM_STEPS.find((s) => s.id === 'week-7-final')
    const answer = step?.hints[step.hints.length - 1].codeSnippet ?? ''
    expect(answer).toContain('useState<User[]>(initialUsers)')
    expect(await errorsFor('week-7-final', { 'components/Dashboard.tsx': answer })).toEqual([])
  })

  const orderServer = (body: string) => `import { Prisma, PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
export async function order(productId: number, quantity: number) {
  return prisma.$transaction(async (tx) => {
${body}
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead })
}
// MySQL 기본 격리 수준은 REPEATABLE READ`

  it('week-4-8: 남은 수량을 확인하지 않는 decrement 만으로는 통과하지 못한다', async () => {
    const errors = await errorsFor('week-4-8', {
      'server.ts': orderServer(`    await tx.product.update({ where: { id: productId }, data: { stock: { decrement: quantity } } })
    return tx.order.create({ data: { productId, quantity } })`)
    })
    expect(errors).toEqual([
      '재고 차감은 tx.product.updateMany(...) 로 해야 합니다 (조건에 맞는 행이 없을 때 count 로 알 수 있습니다).',
      'updateMany 의 where 에 stock: { gte: quantity } 조건을 걸어 재고가 충분할 때만 줄여야 합니다 (없으면 재고가 음수가 됩니다).',
      'updateMany 가 돌려준 count 가 0 이면 throw 로 에러를 던져 트랜잭션을 롤백해야 합니다.'
    ])
  })

  it('week-4-8: 조건은 걸었지만 count 를 확인하지 않으면 거부한다', async () => {
    const errors = await errorsFor('week-4-8', {
      'server.ts': orderServer(`    await tx.product.updateMany({ where: { id: productId, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } })
    return tx.order.create({ data: { productId, quantity } })`)
    })
    expect(errors).toEqual(['updateMany 가 돌려준 count 가 0 이면 throw 로 에러를 던져 트랜잭션을 롤백해야 합니다.'])
  })

  it('week-4-8: result.count 를 쓰는 다른 형태의 정답도 통과한다', async () => {
    const errors = await errorsFor('week-4-8', {
      'server.ts': orderServer(`    const result = await tx.product.updateMany({
      where: { id: productId, stock: { gte: quantity } },
      data: { stock: { decrement: quantity } }
    })
    if (!result.count) throw new Error('재고 부족')
    return tx.order.create({ data: { productId, quantity } })`)
    })
    expect(errors).toEqual([])
  })
})

describe('week-5 정답 코드는 실제로 올바르게 동작한다', () => {
  function answerOf(stepId: string) {
    const step = CURRICULUM_STEPS.find((s) => s.id === stepId)
    const content = step?.hints[step.hints.length - 1].codeSnippet ?? ''
    return [{ name: 'index.ts', path: 'index.ts', content }]
  }

  it('week-5-3: 활성 사용자 평균 나이', () => {
    const results = runFunctionTests(answerOf('week-5-3'), [
      {
        target: 'index.ts',
        functionName: 'calculateAverageAgeOfActiveUsers',
        cases: [
          { description: '활성 사용자만 평균', args: [[{ name: 'a', age: 20, isActive: true }, { name: 'b', age: 40, isActive: true }, { name: 'c', age: 90, isActive: false }]], expected: 30 },
          { description: '활성 사용자 없음', args: [[{ name: 'a', age: 20, isActive: false }]], expected: 0 }
        ]
      }
    ])
    expect(results.filter((r) => !r.passed)).toEqual([])
    expect(results).toHaveLength(2)
  })

  it('week-5-4: some / every / find', () => {
    const items = [
      { id: '1', name: 'a', price: 1, isOutOfStock: false, isFreeShipping: true },
      { id: '2', name: 'b', price: 2, isOutOfStock: true, isFreeShipping: true }
    ]
    const results = runFunctionTests(answerOf('week-5-4'), [
      { target: 'index.ts', functionName: 'hasOutOfStockItem', cases: [{ description: '품절 있음', args: [items], expected: true }, { description: '품절 없음', args: [[items[0]]], expected: false }] },
      { target: 'index.ts', functionName: 'areAllFreeShipping', cases: [{ description: '모두 무료', args: [items], expected: true }, { description: '일부 유료', args: [[{ ...items[0], isFreeShipping: false }]], expected: false }] },
      { target: 'index.ts', functionName: 'findItemById', cases: [{ description: '찾기', args: [items, '2'], expected: items[1] }, { description: '없음', args: [items, '9'], expected: undefined }] }
    ])
    expect(results.filter((r) => !r.passed)).toEqual([])
    expect(results).toHaveLength(6)
  })

  it('week-5-5: 재고 0 이하 제외', () => {
    const results = runFunctionTests(answerOf('week-5-5'), [
      { target: 'index.ts', functionName: 'filterAvailableStock', cases: [{ description: '품절 제외', args: [{ apple: 10, banana: 0, orange: 5 }], expected: { apple: 10, orange: 5 } }] }
    ])
    expect(results.filter((r) => !r.passed)).toEqual([])
    expect(results).toHaveLength(1)
  })
})

describe('week-4-9 멱등성 채점', () => {
  beforeAll(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
  })
  afterAll(() => {
    vi.restoreAllMocks()
  })

  const schema = (field: string) => `model Order {
  id Int @id @default(autoincrement())
${field}
  userId Int
  amount Int
}`
  const server = (body: string) => `import { Prisma, PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
export async function createOrder(idempotencyKey: string, userId: number, amount: number) {
${body}
}`
  const GOOD_BODY = `  try {
    return await prisma.order.create({ data: { idempotencyKey, userId, amount } })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return prisma.order.findUnique({ where: { idempotencyKey } })
    }
    throw err
  }`

  it('변수 이름을 err 로 바꾸고 findUnique 를 써도 통과한다', async () => {
    const errors = await errorsFor('week-4-9', {
      'prisma/schema.prisma': schema('  idempotencyKey String @unique'),
      'server.ts': server(GOOD_BODY)
    })
    expect(errors).toEqual([])
  })

  it('"확인 후 생성" 방식은 통과하지 못한다', async () => {
    const errors = await errorsFor('week-4-9', {
      'prisma/schema.prisma': schema('  idempotencyKey String @unique'),
      'server.ts': server(`  const existing = await prisma.order.findFirst({ where: { idempotencyKey } })
  if (existing) return existing
  return prisma.order.create({ data: { idempotencyKey, userId, amount } })`)
    })
    expect(errors).toContain("에러 코드가 'P2002'(유니크 제약 위반)인지 확인해야 합니다.")
    expect(errors.some((e) => e.startsWith('try 안에서 return await'))).toBe(true)
  })

  it('@unique 가 없거나, await 없이 return 하거나, 다른 에러를 삼키면 거부한다', async () => {
    const errors = await errorsFor('week-4-9', {
      'prisma/schema.prisma': schema('  idempotencyKey String'),
      'server.ts': server(GOOD_BODY.replace('return await', 'return').replace('    throw err\n', ''))
    })
    expect(errors).toEqual([
      'Order 모델에 idempotencyKey String @unique 필드가 있어야 합니다.',
      'try 안에서 return await prisma.order.create({ data: { idempotencyKey, ... } }) 로 주문을 만들어야 합니다 (await 가 없으면 catch 로 에러가 오지 않습니다).',
      'P2002 가 아닌 에러는 catch 에서 받은 에러를 그대로 다시 던져야 합니다 (예: throw e).'
    ])
  })
})
