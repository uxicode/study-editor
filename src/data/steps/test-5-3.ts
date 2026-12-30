import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const PRICE = `export interface CartItem {
  price: number
  category: string
}

export const taxRules = {
  /** 식품은 면세, 나머지는 10% */
  rate(category: string): number {
    return category === 'food' ? 0 : 0.1
  },
}

/** 세금 포함 가격 (원 단위 반올림) */
export function priceWithTax(price: number, category: string): number {
  return Math.round(price * (1 + taxRules.rate(category)))
}

/** 상품마다 세금 포함 가격을 구해 더한다 */
export function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + priceWithTax(item.price, item.category), 0)
}
`

/** 내부 구현을 검사하는 나쁜 테스트 (학습자가 고칠 대상) */
const BAD_TESTS = `import { test, expect, vi, afterEach } from 'vitest'
import { priceWithTax, cartTotal, taxRules } from './price'

afterEach(() => {
  vi.restoreAllMocks()
})

test('priceWithTax 는 taxRules.rate 를 부른다', () => {
  const spy = vi.spyOn(taxRules, 'rate')
  priceWithTax(1000, 'book')
  expect(spy).toHaveBeenCalledWith('book')
})

test('cartTotal 은 상품마다 rate 를 한 번씩 부른다', () => {
  const spy = vi.spyOn(taxRules, 'rate').mockReturnValue(0.1)
  cartTotal([
    { price: 1000, category: 'book' },
    { price: 2000, category: 'book' },
  ])
  expect(spy).toHaveBeenCalledTimes(2)
})
`

export const test_5_3: CurriculumStep = {
  id: 'test-5-3',
  title: '고급 · 구현이 아니라 동작을 테스트하기',
  order: 1043,
  category: 'advanced',
  content: {
    mission:
      '`src/price.test.ts` 의 테스트는 **내부 함수를 몇 번 불렀는지** 를 검사합니다. 이 테스트를 **입력과 결과**를 검사하는 테스트로 다시 쓰세요. 채점은 동작은 같고 내부만 다른 구현에서도 테스트가 통과하는지 확인합니다.',
    theory: `
      ## 구현을 검사하는 테스트의 문제

      \`\`\`ts
      const spy = vi.spyOn(taxRules, 'rate')
      cartTotal(items)
      expect(spy).toHaveBeenCalledTimes(2)
      \`\`\`

      이 테스트는 "\`cartTotal\` 이 **어떻게** 계산하는가" 를 검사합니다.
      세율을 한 번만 구해 재사용하도록 **동작은 그대로 두고 더 빠르게** 고치면 이 테스트가 실패합니다.

      **리팩터링할 때마다 깨지는 테스트는 버그를 알려 주지 않고, 수정만 방해합니다.**
      반대로 \`taxRules.rate\` 를 가짜로 바꿨기 때문에, 진짜 세율 계산이 틀려도 이 테스트는 통과합니다.

      ## 동작을 검사하는 테스트

      **동작 테스트는 "이 입력이면 이 결과" 만 확인합니다.**

      \`\`\`ts
      expect(priceWithTax(1000, 'book')).toBe(1100)
      expect(priceWithTax(1000, 'food')).toBe(1000)
      expect(cartTotal([{ price: 1000, category: 'book' }, { price: 1000, category: 'food' }])).toBe(2100)
      \`\`\`

      내부를 어떻게 바꿔도 결과가 같으면 통과하고, 결과가 틀리면 실패합니다.

      ## 목은 언제 쓰나

      | 상황 | 목을 쓴다 |
      |---|---|
      | 메일 발송 · 결제 · 외부 API 처럼 **진짜로 하면 안 되는 일** | ✅ |
      | 결과로 확인할 수 없는 일 (로그를 남겼는가, 메일을 보냈는가) | ✅ |
      | 같은 모듈 안의 계산 함수 | ❌ 결과를 확인한다 |

      **목은 경계(바깥 세상과 만나는 곳)에만** 씁니다. 묶음 2 의 메일 · 저장소가 경계였고, 이번의 \`taxRules\` 는 경계가 아닙니다.

      ## 이 스텝의 채점

      1. 정답 구현에서 모두 통과해야 합니다.
      2. **동작은 같고 내부만 다른 구현** 2개에서도 모두 통과해야 합니다. 실패하면 "구현 방식만 바꿨는데 실패합니다" 가 나옵니다.
      3. 버그를 심은 구현은 모두 잡아야 합니다.
    `,
    objectives: [
      '내부 호출을 검사하는 테스트가 리팩터링을 막는 이유 설명하기',
      '입력과 결과만 확인하는 테스트로 바꾸기',
      '목을 써야 하는 경계와 쓰지 말아야 할 곳 구분하기'
    ],
    exercise: `
1. \`vi.spyOn(taxRules, ...)\` 과 \`toHaveBeenCalled...\` 를 지우세요.
2. 책(10%) · 식품(면세)의 세금 포함 가격을 결과로 확인하세요.
3. 반올림이 맞는지 확인하세요. (예: 1005원 책 → 1106원)
4. 여러 상품이 든 \`cartTotal\` 의 합계를 확인하세요.
    `.trim(),
    expectedOutput: '내부 구현이 다른 버전에서도 통과 + 버그 4개를 모두 잡음',
    localPractice: vitestLocalPractice(
      ['src/price.ts', 'src/price.test.ts'],
      `### 리팩터링해 보기

\`cartTotal\` 을 \`for\` 반복문으로 바꾸거나, 카테고리별 세율을 \`Map\` 에 한 번만 구해 두도록 고쳐 보세요. 고치기 전 테스트는 깨지고, 고친 테스트는 그대로 통과합니다.`
    ),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'price.ts', path: 'src/price.ts', language: 'typescript', readonly: true, content: PRICE },
    { name: 'price.test.ts', path: 'src/price.test.ts', language: 'typescript', content: BAD_TESTS }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      {
        type: 'regex',
        target: 'src/price.test.ts',
        pattern: /^(?![\s\S]*spyOn\(\s*taxRules)/,
        message: 'taxRules 를 spyOn 으로 감시하지 말고, 결과 값을 확인하세요.'
      },
      {
        type: 'regex',
        target: 'src/price.test.ts',
        pattern: /^(?![\s\S]*toHaveBeenCalled)/,
        message: '같은 모듈 안의 계산 함수는 호출 횟수(toHaveBeenCalled...) 대신 결과로 확인하세요.'
      }
    ],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/price.test.ts',
      modules: { 'src/price.ts': PRICE },
      equivalents: [
        {
          description: '세율을 taxRules 를 거치지 않고 바로 계산',
          modules: { 'src/price.ts': PRICE.replace('price * (1 + taxRules.rate(category))', "price * (1 + (category === 'food' ? 0 : 0.1))") }
        },
        {
          description: '카테고리별 세율을 한 번만 구해 재사용',
          modules: {
            'src/price.ts': PRICE.replace(
              '  return items.reduce((sum, item) => sum + priceWithTax(item.price, item.category), 0)\n',
              `  const rates = new Map<string, number>()
  let sum = 0
  for (const item of items) {
    if (!rates.has(item.category)) rates.set(item.category, taxRules.rate(item.category))
    sum += Math.round(item.price * (1 + rates.get(item.category)!))
  }
  return sum
`
            )
          }
        }
      ],
      mutants: [
        { description: '식품에도 10% 세금', modules: { 'src/price.ts': PRICE.replace("return category === 'food' ? 0 : 0.1", 'return 0.1') } },
        { description: '세율이 1%', modules: { 'src/price.ts': PRICE.replace("category === 'food' ? 0 : 0.1", "category === 'food' ? 0 : 0.01") } },
        { description: '반올림 대신 내림', modules: { 'src/price.ts': PRICE.replace('return Math.round(price', 'return Math.floor(price') } },
        { description: '장바구니 첫 상품을 빠뜨림', modules: { 'src/price.ts': PRICE.replace('return items.reduce(', 'return items.slice(1).reduce(') } }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`expect(priceWithTax(1000, \'book\')).toBe(1100)` 처럼 손으로 계산한 결과를 적으세요. `taxRules` 는 import 할 필요도 없습니다.'
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝은 추가로, 동작은 같고 내부만 다른 구현 2개에서도 모두 통과해야 합니다.

이 스텝에 심은 버그:
- 식품에도 세금 · 세율 1% → 책과 식품의 결과 확인
- 반올림 대신 내림 → 소수점이 .5 이상 나오는 가격 (1005원 책 = 1105.5 → 1106)
- 첫 상품 누락 → 상품이 2개 이상인 장바구니`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/price.test.ts
import { test, expect } from 'vitest'
import { priceWithTax, cartTotal } from './price'

test('책은 10% 세금이 붙는다', () => {
  expect(priceWithTax(1000, 'book')).toBe(1100)
})

test('식품은 면세', () => {
  expect(priceWithTax(1000, 'food')).toBe(1000)
})

test('원 단위로 반올림한다', () => {
  expect(priceWithTax(1005, 'book')).toBe(1106)
})

test('장바구니 합계는 상품마다 세금 포함 가격의 합', () => {
  expect(
    cartTotal([
      { price: 1000, category: 'book' },
      { price: 2000, category: 'book' },
      { price: 1000, category: 'food' },
    ])
  ).toBe(4300)
})
`
    }
  ]
}
