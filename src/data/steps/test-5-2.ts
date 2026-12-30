import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const COUPON = `export interface Coupon {
  code: string
  expiresAt: Date
}

/** 지금이 만료 시각 전이면 쓸 수 있다 */
export function isUsable(coupon: Coupon): boolean {
  return Date.now() < coupon.expiresAt.getTime()
}

export function createCouponStore() {
  const coupons = new Map<string, Coupon>()
  return {
    add(coupon: Coupon): void {
      if (coupons.has(coupon.code)) {
        throw new Error('이미 등록된 쿠폰입니다.')
      }
      coupons.set(coupon.code, coupon)
    },
    find(code: string): Coupon | null {
      return coupons.get(code) ?? null
    },
    get size(): number {
      return coupons.size
    },
  }
}
`

/** 불안정한 테스트: 오늘은 통과하지만 시각 · 실행 순서가 바뀌면 깨진다 */
const FLAKY_TESTS = `import { test, expect } from 'vitest'
import { isUsable, createCouponStore } from './coupon'

// 모든 테스트가 저장소 하나를 같이 쓴다
const store = createCouponStore()
const spring = { code: 'SPRING', expiresAt: new Date('2030-06-01T00:00:00Z') }

test('만료 전 쿠폰은 쓸 수 있다', () => {
  // 오늘 날짜 기준으로는 아직 만료 전
  expect(isUsable({ code: 'NEWYEAR', expiresAt: new Date('2030-12-31T12:00:00Z') })).toBe(true)
})

test('만료된 쿠폰은 쓸 수 없다', () => {
  expect(isUsable({ code: 'OLD', expiresAt: new Date('2020-01-01T00:00:00Z') })).toBe(false)
})

test('쿠폰을 등록한다', () => {
  store.add(spring)
  expect(store.size).toBe(1)
})

test('등록한 쿠폰을 찾는다', () => {
  expect(store.find('SPRING')).toEqual(spring)
})

test('같은 코드는 두 번 등록할 수 없다', () => {
  expect(() => store.add(spring)).toThrow('이미 등록된')
})
`

export const test_5_2: CurriculumStep = {
  id: 'test-5-2',
  title: '고급 · 불안정한(flaky) 테스트 고치기',
  order: 1042,
  category: 'advanced',
  content: {
    mission:
      '`src/coupon.test.ts` 의 테스트는 오늘은 통과하지만 **실행 시각이나 순서가 바뀌면** 깨집니다. 시각을 고정하고 테스트끼리 상태를 나누지 않도록 고치세요. 채점은 시각과 순서를 바꿔 가며 4번 실행합니다.',
    theory: `
      ## 불안정한 테스트

      **불안정한(flaky) 테스트는 코드를 바꾸지 않았는데도 실행할 때마다 결과가 달라지는 테스트입니다.**
      한 번 실패를 본 팀은 "또 그거겠지" 하고 실패를 무시하게 되고, 진짜 버그도 같이 묻힙니다.

      ## 흔한 원인

      | 원인 | 예 | 고치는 방법 |
      |---|---|---|
      | **현재 시각** | \`Date.now()\` 결과에 따라 만료 여부가 바뀜 | \`vi.useFakeTimers()\` + \`vi.setSystemTime(...)\` 로 고정 |
      | **실행 순서** | 앞 테스트가 저장한 데이터를 뒤 테스트가 기대함 | \`beforeEach\` 에서 상태를 새로 만듦 |
      | **공유 상태** | 파일 맨 위의 저장소 · 배열을 모든 테스트가 같이 씀 | 테스트마다 새로 만듦 |
      | 실제 네트워크 · 랜덤 값 | 외부 API, \`Math.random()\` | 테스트 더블로 바꿈 |

      ## 이 파일의 문제

      1. **\`'만료 전 쿠폰은 쓸 수 있다'\`** 는 오늘 날짜에 기대고 있습니다. 2030년 12월 31일 밤에 돌리면 실패합니다.
      2. **\`'등록한 쿠폰을 찾는다'\`** 는 \`'쿠폰을 등록한다'\` 가 **먼저** 실행돼야 통과합니다.
      3. **\`'같은 코드는 두 번 등록할 수 없다'\`** 도 앞 테스트가 이미 등록해 둔 것에 기댑니다.

      ## 고친 모습

      \`\`\`ts
      afterEach(() => {
        vi.useRealTimers()
      })

      test('만료 1초 전에는 쓸 수 있다', () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date('2030-12-31T11:59:59Z'))
        expect(isUsable({ code: 'NEWYEAR', expiresAt: new Date('2030-12-31T12:00:00Z') })).toBe(true)
      })
      \`\`\`

      \`\`\`ts
      describe('쿠폰 저장소', () => {
        let store: ReturnType<typeof createCouponStore>

        beforeEach(() => {
          store = createCouponStore()   // 테스트마다 새 저장소
        })

        test('같은 코드는 두 번 등록할 수 없다', () => {
          store.add(spring)                                  // 이 테스트가 직접 준비
          expect(() => store.add(spring)).toThrow('이미 등록된')
        })
      })
      \`\`\`

      **각 테스트는 필요한 준비를 스스로 합니다.** 그러면 어떤 순서로 돌려도 결과가 같습니다.

      ## 이 스텝의 채점

      내 테스트를 아래 4가지 조건에서 모두 돌립니다. 어느 조건에서든 실패하면 "(시각 ...)" 또는 "(순서 ...)" 가 붙은 오류가 나옵니다.

      | 실행 | 조건 |
      |---|---|
      | 1 | 그대로 |
      | 2 | 현재 시각을 \`2030-12-31T23:59:59Z\` 로 바꿈 |
      | 3 · 4 | 테스트 실행 순서를 섞음 |

      실제 Vitest 에서도 \`npx vitest run --sequence.shuffle\` 로 순서를 섞어 돌릴 수 있습니다.
    `,
    objectives: [
      '불안정한 테스트의 흔한 원인(시각 · 순서 · 공유 상태) 설명하기',
      '가짜 타이머로 현재 시각을 고정하기',
      '테스트마다 상태를 새로 만들어 순서 의존 없애기'
    ],
    exercise: `
1. 시각에 기대는 테스트를 \`vi.useFakeTimers()\` + \`vi.setSystemTime\` 으로 고치세요. 만료 1초 전 · 만료 시각 정각을 각각 확인하세요.
2. 저장소 테스트를 \`describe\` + \`beforeEach\` 로 바꿔 테스트마다 새 저장소를 쓰게 하세요.
3. 각 테스트가 필요한 쿠폰을 스스로 등록하게 하세요. 없는 코드를 찾으면 \`null\` 인지도 확인하세요.
    `.trim(),
    expectedOutput: '4가지 실행 조건에서 모두 통과 + 버그 4개를 모두 잡음',
    localPractice: vitestLocalPractice(
      ['src/coupon.ts', 'src/coupon.test.ts'],
      `### 순서를 섞어 돌려 보기

고치기 전의 테스트로 \`npx vitest run --sequence.shuffle\` 을 몇 번 실행해 보세요. 실행할 때마다 결과가 달라지는 것을 볼 수 있습니다. 고친 뒤에는 매번 통과해야 합니다.`
    ),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'coupon.ts', path: 'src/coupon.ts', language: 'typescript', readonly: true, content: COUPON },
    { name: 'coupon.test.ts', path: 'src/coupon.test.ts', language: 'typescript', content: FLAKY_TESTS }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/coupon.test.ts',
      modules: { 'src/coupon.ts': COUPON },
      runs: [{}, { systemTime: '2030-12-31T23:59:59Z' }, { shuffleSeed: 7 }, { shuffleSeed: 42 }],
      mutants: [
        { description: '만료 시각 정각에도 쓸 수 있음 (<=)', modules: { 'src/coupon.ts': COUPON.replace('Date.now() < coupon.expiresAt.getTime()', 'Date.now() <= coupon.expiresAt.getTime()') } },
        { description: '만료 여부를 확인하지 않음', modules: { 'src/coupon.ts': COUPON.replace('return Date.now() < coupon.expiresAt.getTime()', 'return true') } },
        {
          description: '같은 코드를 두 번 등록해도 막지 않음',
          modules: { 'src/coupon.ts': COUPON.replace("      if (coupons.has(coupon.code)) {\n        throw new Error('이미 등록된 쿠폰입니다.')\n      }\n", '') }
        },
        { description: '없는 쿠폰을 찾으면 undefined 를 돌려줌', modules: { 'src/coupon.ts': COUPON.replace('coupons.get(code) ?? null', 'coupons.get(code) as Coupon') } }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '시각 테스트는 테스트 안에서 `vi.useFakeTimers()` 와 `vi.setSystemTime(...)` 을 부르고, `afterEach` 에서 `vi.useRealTimers()` 로 되돌리세요. 저장소는 `beforeEach` 에서 새로 만드세요.'
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝은 추가로, 올바른 코드에서 **4가지 조건 모두** 통과해야 합니다.

이 스텝에 심은 버그:
- 만료 시각 정각에도 쓸 수 있음 → 정각으로 고정한 테스트
- 만료 확인을 안 함 → 만료된 쿠폰 테스트
- 중복 등록을 막지 않음 · 없는 쿠폰에 undefined → 저장소 테스트`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/coupon.test.ts
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { isUsable, createCouponStore } from './coupon'

const spring = { code: 'SPRING', expiresAt: new Date('2030-06-01T00:00:00Z') }

afterEach(() => {
  vi.useRealTimers()
})

describe('isUsable', () => {
  const newYear = { code: 'NEWYEAR', expiresAt: new Date('2030-12-31T12:00:00Z') }

  test('만료 1초 전에는 쓸 수 있다', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2030-12-31T11:59:59Z'))
    expect(isUsable(newYear)).toBe(true)
  })

  test('만료 시각이 되면 쓸 수 없다', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2030-12-31T12:00:00Z'))
    expect(isUsable(newYear)).toBe(false)
  })
})

describe('쿠폰 저장소', () => {
  let store: ReturnType<typeof createCouponStore>

  beforeEach(() => {
    store = createCouponStore()
  })

  test('등록한 쿠폰을 찾는다', () => {
    store.add(spring)
    expect(store.size).toBe(1)
    expect(store.find('SPRING')).toEqual(spring)
  })

  test('없는 쿠폰은 null', () => {
    expect(store.find('NONE')).toBeNull()
  })

  test('같은 코드는 두 번 등록할 수 없다', () => {
    store.add(spring)
    expect(() => store.add(spring)).toThrow('이미 등록된')
  })
})
`
    }
  ]
}
