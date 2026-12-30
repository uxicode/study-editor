import type { CurriculumStep } from '@/types/curriculum'
import { DB_READONLY_FILES, dbLocalPractice } from './testing-db-shared'

const ORDER_SERVICE = `import { prisma } from './lib/prisma'

/**
 * 재고를 줄이고 주문을 만든다. 둘 중 하나라도 실패하면 모두 되돌린다(트랜잭션).
 * 재고가 모자라면 '재고가 부족합니다.' 에러.
 */
export function placeOrder(userId: number, productId: number, quantity: number) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.product.updateMany({
      where: { id: productId, stock: { gte: quantity } },
      data: { stock: { decrement: quantity } },
    })
    if (count === 0) {
      throw new Error('재고가 부족합니다.')
    }
    return tx.order.create({ data: { userId, productId, quantity } })
  })
}
`

export const test_4_4: CurriculumStep = {
  id: 'test-4-4',
  title: 'DB · 제약 조건과 트랜잭션 롤백 테스트',
  order: 1034,
  category: 'advanced',
  content: {
    mission:
      '`src/order-service.test.ts` 에서 ① 중복 이메일이 `P2002` 로 거부되는지, ② `placeOrder` 가 실패하면 재고가 **그대로** 남는지(롤백) 실제 DB 로 확인하세요.',
    theory: `
      ## 목으로는 확인할 수 없는 것

      \`@unique\` · 외래 키 · 트랜잭션 롤백은 **DB 가 직접 하는 일**입니다. \`vi.fn()\` 으로 만든 가짜 저장소는 이것을 흉내 내지 못합니다.
      그래서 이런 규칙은 **진짜 DB(\`study_test\`)에 연결한 테스트**로 확인합니다.

      ## Prisma 에러 코드

      **Prisma 는 DB 에러를 \`code\` 속성이 있는 에러로 던집니다.**

      | 코드 | 뜻 |
      |---|---|
      | \`P2002\` | unique 제약 위반 (이미 있는 값) |
      | \`P2003\` | 외래 키 제약 위반 (가리키는 행이 없음) |
      | \`P2025\` | 수정 · 삭제할 행이 없음 |

      \`\`\`ts
      await expect(prisma.user.create({ data: { email: 'kim@test.com', name: '김2' } }))
        .rejects.toMatchObject({ code: 'P2002' })
      \`\`\`

      \`toMatchObject\` 로 에러 객체의 \`code\` 만 비교합니다. 메시지 문장은 Prisma 버전마다 달라질 수 있어서 코드로 확인하는 편이 안정적입니다.

      ## 롤백 테스트

      **트랜잭션 테스트의 핵심은 "실패한 뒤 DB 가 처음 상태 그대로인가" 입니다.**

      \`placeOrder\` 는 ① 재고를 줄이고 ② 주문을 만듭니다. ②가 실패하게 만들면 ①도 되돌려져야 합니다.
      없는 사용자 id 로 주문하면 ②에서 외래 키 에러(\`P2003\`)가 납니다.

      \`\`\`ts
      await expect(placeOrder(999999, product.id, 3)).rejects.toMatchObject({ code: 'P2003' })

      const after = await prisma.product.findUnique({ where: { id: product.id } })
      expect(after!.stock).toBe(10)    // 줄지 않았다
      \`\`\`

      \`$transaction\` 을 빼먹은 코드라면 재고가 7 로 남아 이 테스트가 실패합니다.

      ## 재고 부족

      재고보다 많이 주문하면 \`'재고가 부족합니다.'\` 로 실패하고, 재고와 주문 수는 그대로여야 합니다.
    `,
    objectives: [
      'DB 제약 · 트랜잭션은 진짜 DB 로 테스트해야 하는 이유 설명하기',
      'rejects.toMatchObject({ code }) 로 Prisma 에러 코드 확인하기',
      '실패 뒤 DB 상태를 다시 읽어 롤백 확인하기'
    ],
    exercise: `
1. \`beforeEach\` 에서 테이블을 비우고, 사용자 1명 · 재고 10개 상품 1개를 만드세요.
2. 같은 이메일로 사용자를 또 만들면 \`P2002\` 로 거부되는지 확인하세요.
3. 정상 주문 후 재고가 줄었는지 확인하세요.
4. 없는 사용자로 주문하면 실패하고, 재고가 10 그대로인지 확인하세요.
5. 재고보다 많이 주문하면 \`'재고가 부족합니다'\` 로 실패하고 주문이 0개인지 확인하세요.
    `.trim(),
    expectedOutput: 'P2002 확인 + 실패 후 재고 그대로(롤백) 확인',
    localPractice: dbLocalPractice(
      ['src/order-service.ts', 'src/order-service.test.ts'],
      `### 롤백이 없으면 어떻게 되나

\`order-service.ts\` 에서 \`prisma.$transaction(async (tx) => { ... })\` 을 빼고 \`tx\` 를 \`prisma\` 로 바꿔 실행해 보세요. 롤백 테스트가 \`expected 7 to be 10\` 으로 실패합니다.`
    )
  },
  initialFiles: [
    ...DB_READONLY_FILES,
    { name: 'order-service.ts', path: 'src/order-service.ts', language: 'typescript', readonly: true, content: ORDER_SERVICE },
    {
      name: 'order-service.test.ts',
      path: 'src/order-service.test.ts',
      language: 'typescript',
      content: `import { test, expect, beforeEach, afterAll } from 'vitest'
import { prisma } from './lib/prisma'
import { placeOrder } from './order-service'

// TODO: 테스트마다 테이블을 비우고 사용자 · 재고 10개 상품을 만드세요.

// TODO: 같은 이메일로 다시 만들면 unique 위반 코드로 거부되는지 확인하세요.

// TODO: 주문이 실패하면 재고가 그대로인지(롤백) 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      {
        type: 'regex',
        target: 'src/order-service.test.ts',
        pattern: /\.\s*rejects\s*\.\s*\w+\([^;]*?['"]P2002['"]/,
        message: "중복 이메일은 rejects.toMatchObject({ code: 'P2002' }) 로 확인하세요."
      },
      { type: 'regex', target: 'src/order-service.test.ts', pattern: /placeOrder\s*\(/, message: 'placeOrder 를 호출해 주문을 테스트하세요.' },
      { type: 'regex', target: 'src/order-service.test.ts', pattern: /\bstock\s*\)\s*\.\s*(?:toBe|toEqual|toStrictEqual)\(|\.\s*(?:toMatchObject|toEqual|toHaveProperty|objectContaining)\([^)]*\bstock\b/, message: '실패 뒤 재고를 다시 읽어 expect(...stock).toBe(...) 로 확인하세요.' },
      { type: 'regex', target: 'src/order-service.test.ts', pattern: /\.\s*find(?:(?:Unique|First)(?:OrThrow)?|Many)\s*\(/, message: '실패 뒤 상품을 DB 에서 다시 읽어 확인하세요.' },
      { type: 'regex', target: 'src/order-service.test.ts', pattern: /재고가 부족/, message: "재고 부족은 '재고가 부족합니다' 에러인지 확인하세요." }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: '`beforeEach` 에서 만든 상품을 `let product` 에 담아 두고, 실패한 주문 뒤에 `prisma.product.findUnique({ where: { id: product.id } })` 로 다시 읽으세요.'
    },
    {
      level: 2,
      content: '없는 사용자 id 는 `999999` 처럼 절대 생기지 않을 큰 수를 쓰면 됩니다. 재고 감소는 이미 실행된 뒤 주문 생성에서 실패하므로, 롤백이 없다면 재고가 줄어 있습니다.'
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/order-service.test.ts
import { test, expect, beforeEach, afterAll } from 'vitest'
import type { Product, User } from '@prisma/client'
import { prisma } from './lib/prisma'
import { placeOrder } from './order-service'

let user: User
let product: Product

beforeEach(async () => {
  await prisma.order.deleteMany()
  await prisma.post.deleteMany()
  await prisma.product.deleteMany()
  await prisma.user.deleteMany()

  user = await prisma.user.create({ data: { email: 'kim@test.com', name: '김' } })
  product = await prisma.product.create({ data: { name: '키보드', stock: 10 } })
})

afterAll(async () => {
  await prisma.$disconnect()
})

test('같은 이메일은 P2002 로 거부된다', async () => {
  await expect(prisma.user.create({ data: { email: 'kim@test.com', name: '김2' } })).rejects.toMatchObject({ code: 'P2002' })
})

test('주문하면 재고가 줄어든다', async () => {
  await placeOrder(user.id, product.id, 3)

  const after = await prisma.product.findUnique({ where: { id: product.id } })
  expect(after!.stock).toBe(7)
})

test('주문 생성이 실패하면 재고 감소도 되돌린다', async () => {
  await expect(placeOrder(999999, product.id, 3)).rejects.toMatchObject({ code: 'P2003' })

  const after = await prisma.product.findUnique({ where: { id: product.id } })
  expect(after!.stock).toBe(10)
})

test('재고보다 많이 주문하면 실패하고 아무것도 바뀌지 않는다', async () => {
  await expect(placeOrder(user.id, product.id, 11)).rejects.toThrow('재고가 부족합니다')

  const after = await prisma.product.findUnique({ where: { id: product.id } })
  expect(after!.stock).toBe(10)
  expect(await prisma.order.count()).toBe(0)
})
`
    }
  ]
}
