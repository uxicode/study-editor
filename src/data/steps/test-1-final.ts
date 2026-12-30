import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const ORDER = `export interface OrderItem {
  price: number
  quantity: number
}

export type Coupon =
  | { type: 'percent'; value: number }  // value% 할인
  | { type: 'amount'; value: number }   // value 원 할인

export const FREE_SHIPPING_THRESHOLD = 50000
export const SHIPPING_FEE = 3000

/**
 * 주문 총액 = 상품 합계 - 쿠폰 할인 + 배송비
 * - 할인 후 금액은 0 아래로 내려가지 않는다.
 * - 할인 후 금액이 50,000원 이상이면 배송비 무료, 아니면 3,000원.
 * - 상품이 없으면 에러.
 */
export function calcOrderTotal(items: OrderItem[], coupon?: Coupon): number {
  if (items.length === 0) {
    throw new Error('주문할 상품이 없습니다.')
  }
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)

  let discounted = subtotal
  if (coupon?.type === 'percent') {
    discounted = subtotal - Math.floor((subtotal * coupon.value) / 100)
  } else if (coupon?.type === 'amount') {
    discounted = subtotal - coupon.value
  }
  discounted = Math.max(0, discounted)

  const shipping = discounted >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE
  return discounted + shipping
}
`

export const test_1_final: CurriculumStep = {
  id: 'test-1-final',
  title: '기초 · 종합: 주문 금액 계산 테스트',
  order: 1006,
  category: 'advanced',
  content: {
    mission:
      '`src/order.test.ts` 에 `calcOrderTotal` 의 테스트를 작성하세요. 지금까지 배운 매처 · 예외 · 경계값 · describe · test.each 를 모두 써서, 심어 둔 버그 5개를 전부 잡아야 합니다.',
    theory: `
      ## 종합 실습

      이번 스텝은 새 문법이 없습니다. **요구사항을 읽고, 무엇을 테스트할지 스스로 고르는 연습**입니다.

      ## 요구사항에서 테스트 뽑기

      \`calcOrderTotal\` 의 주석에 적힌 규칙을 하나씩 테스트로 바꿉니다.

      | 규칙 | 테스트할 것 |
      |---|---|
      | 상품 합계 = 가격 × 수량 의 합 | 수량이 2 이상인 상품을 넣는다 |
      | 50,000원 이상이면 배송비 무료 | 경계값: 49,999원 / 50,000원 |
      | 할인 **후** 금액 기준으로 배송비 | 할인 전에는 50,000원 이상, 할인 후에는 미만인 주문 |
      | 0 아래로 내려가지 않음 | 상품보다 큰 금액 쿠폰 |
      | 상품이 없으면 에러 | 빈 배열 |

      ## 테스트 이름은 규칙 그대로

      \`test('케이스 3')\` 대신 \`test('할인 후 50,000원 미만이면 배송비가 붙는다')\` 처럼 **규칙을 문장으로** 씁니다.
      실패했을 때 이름만 보고 어떤 규칙이 깨졌는지 알 수 있습니다.

      ## 상수도 import 해서 쓰기

      \`FREE_SHIPPING_THRESHOLD\` · \`SHIPPING_FEE\` 처럼 구현이 내보내는 상수는 import 해서 기대값 계산에 써도 됩니다.
      다만 \`calcOrderTotal\` 의 계산 과정을 테스트 안에서 그대로 다시 구현하지는 마세요. 구현과 같은 실수를 테스트도 똑같이 하게 됩니다.
      **기대값은 손으로 계산한 숫자**로 적는 것이 기본입니다.
    `,
    objectives: [
      '요구사항의 규칙마다 테스트를 하나씩 만들기',
      '배송비 기준 같은 경계값 고르기',
      '"할인 후 기준" 처럼 순서가 중요한 규칙을 테스트하기',
      '테스트 이름을 규칙 문장으로 쓰기'
    ],
    exercise: `
1. 수량이 2 이상인 상품이 있는 주문의 총액을 확인하세요.
2. 할인 후 49,999원 · 50,000원 일 때의 배송비 차이를 확인하세요.
3. 할인 전에는 50,000원 이상이지만 할인 후에는 미만인 주문에 배송비가 붙는지 확인하세요.
4. 상품 금액보다 큰 금액 쿠폰을 쓰면 0원 + 배송비가 되는지 확인하세요.
5. 상품이 없으면 에러가 나는지 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 5개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/order.ts', 'src/order.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'order.ts', path: 'src/order.ts', language: 'typescript', readonly: true, content: ORDER },
    {
      name: 'order.test.ts',
      path: 'src/order.test.ts',
      language: 'typescript',
      content: `import { describe, test, expect } from 'vitest'
import { calcOrderTotal } from './order'

// TODO: calcOrderTotal 의 규칙을 하나씩 테스트로 만드세요.
// - 가격 × 수량
// - 50,000원 경계에서 배송비
// - 할인 후 금액 기준 배송비
// - 0원 아래로 내려가지 않음
// - 상품이 없으면 에러
`
    }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/order.test.ts',
      modules: { 'src/order.ts': ORDER },
      mutants: [
        { description: '정확히 50,000원일 때 배송비를 받음 (> 50000)', modules: { 'src/order.ts': ORDER.replace('discounted >= FREE_SHIPPING_THRESHOLD', 'discounted > FREE_SHIPPING_THRESHOLD') } },
        { description: '할인 전 금액으로 배송비를 정함', modules: { 'src/order.ts': ORDER.replace('discounted >= FREE_SHIPPING_THRESHOLD', 'subtotal >= FREE_SHIPPING_THRESHOLD') } },
        { description: '수량을 무시함', modules: { 'src/order.ts': ORDER.replace('sum + item.price * item.quantity', 'sum + item.price') } },
        { description: '할인 후 금액이 음수가 될 수 있음', modules: { 'src/order.ts': ORDER.replace('  discounted = Math.max(0, discounted)\n', '') } },
        {
          description: '상품이 없어도 에러를 던지지 않음',
          modules: { 'src/order.ts': ORDER.replace("  if (items.length === 0) {\n    throw new Error('주문할 상품이 없습니다.')\n  }\n", '') }
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '규칙 표의 줄마다 테스트를 하나씩 만드세요. 배송비 경계는 할인 후 금액이 정확히 50,000원인 주문과 49,999원인 주문으로 확인합니다.'
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 정확히 50,000원에 배송비를 받음
- 할인 전 금액으로 배송비를 정함 → 60,000원 상품 + 20,000원 쿠폰 같은 주문
- 수량을 무시함
- 0원 아래로 내려감 → 10,000원 상품 + 20,000원 쿠폰
- 빈 주문에 에러 없음`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/order.test.ts
import { describe, test, expect } from 'vitest'
import { calcOrderTotal } from './order'

describe('calcOrderTotal', () => {
  test('상품 합계는 가격 × 수량의 합이다', () => {
    // 10,000 × 2 + 5,000 × 1 = 25,000 → 배송비 3,000
    expect(calcOrderTotal([{ price: 10000, quantity: 2 }, { price: 5000, quantity: 1 }])).toBe(28000)
  })

  test.each([
    [49999, 49999 + 3000],
    [50000, 50000],
  ])('상품 %i 원이면 총액 %i 원', (price, expected) => {
    expect(calcOrderTotal([{ price, quantity: 1 }])).toBe(expected)
  })

  test('할인 후 50,000원 미만이면 배송비가 붙는다', () => {
    // 60,000 - 20,000 = 40,000 → 배송비 3,000
    expect(calcOrderTotal([{ price: 60000, quantity: 1 }], { type: 'amount', value: 20000 })).toBe(43000)
  })

  test('퍼센트 쿠폰을 적용한다', () => {
    // 100,000 - 10% = 90,000 → 배송비 무료
    expect(calcOrderTotal([{ price: 100000, quantity: 1 }], { type: 'percent', value: 10 })).toBe(90000)
  })

  test('할인 후 금액은 0원 아래로 내려가지 않는다', () => {
    expect(calcOrderTotal([{ price: 10000, quantity: 1 }], { type: 'amount', value: 20000 })).toBe(3000)
  })

  test('상품이 없으면 에러', () => {
    expect(() => calcOrderTotal([])).toThrow('상품이 없습니다')
  })
})
`
    }
  ]
}
