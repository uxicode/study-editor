import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const COUNTER = `/** 0 아래로 내려가지 않는 카운터 */
export class Counter {
  private value = 0

  increment(): void {
    this.value += 1
  }

  decrement(): void {
    if (this.value > 0) {
      this.value -= 1
    }
  }

  reset(): void {
    this.value = 0
  }

  get current(): number {
    return this.value
  }
}
`

export const test_1_4: CurriculumStep = {
  id: 'test-1-4',
  title: '기초 · 테스트 묶기 (describe · beforeEach)',
  order: 1004,
  category: 'advanced',
  content: {
    mission:
      '`src/counter.test.ts` 에 `Counter` 의 테스트를 `describe` 로 묶어 작성하세요. 테스트마다 새 카운터를 쓰도록 `beforeEach` 에서 만듭니다.',
    theory: `
      ## describe

      **\`describe('이름', () => { ... })\` 는 관련된 테스트를 하나로 묶습니다.**

      결과에 \`Counter > increment 는 1 올린다\` 처럼 묶음 이름이 앞에 붙어서, 무엇이 깨졌는지 찾기 쉽습니다.
      \`describe\` 안에 \`describe\` 를 또 넣을 수도 있습니다.

      ## beforeEach

      **\`beforeEach(() => { ... })\` 는 같은 묶음 안의 테스트 하나하나가 시작하기 직전에 실행됩니다.**

      \`\`\`ts
      describe('Counter', () => {
        let counter: Counter

        beforeEach(() => {
          counter = new Counter()   // 테스트마다 새 카운터
        })

        test('increment 는 1 올린다', () => {
          counter.increment()
          expect(counter.current).toBe(1)
        })
      })
      \`\`\`

      ## 테스트는 서로 독립이어야 한다

      **각 테스트는 다른 테스트의 결과에 기대면 안 됩니다.**
      카운터 하나를 모든 테스트가 같이 쓰면, 앞 테스트가 올린 값이 남아 있어서 뒤 테스트의 결과가 실행 순서에 따라 달라집니다.
      \`beforeEach\` 에서 새로 만들면 모든 테스트가 같은 상태(0)에서 시작합니다.

      ## 나머지 훅

      | 훅 | 실행 시점 |
      |---|---|
      | \`beforeEach\` | 각 테스트 직전 |
      | \`afterEach\` | 각 테스트 직후 (정리) |
      | \`beforeAll\` | 묶음의 첫 테스트 전에 한 번 |
      | \`afterAll\` | 묶음의 마지막 테스트 후에 한 번 |

      ## 준비 · 실행 · 확인

      테스트 본문은 보통 세 부분입니다.

      1. **준비(Arrange)**: 테스트할 상태를 만든다 → \`counter.increment()\` 두 번
      2. **실행(Act)**: 확인할 동작을 한다 → \`counter.reset()\`
      3. **확인(Assert)**: 결과를 확인한다 → \`expect(counter.current).toBe(0)\`

      \`reset\` 을 테스트할 때 0 에서 바로 \`reset\` 하면 아무것도 안 하는 \`reset\` 도 통과합니다. **준비 단계에서 값을 먼저 바꿔 두세요.**
    `,
    objectives: [
      'describe 로 테스트를 묶기',
      'beforeEach 로 테스트마다 새 상태 만들기',
      '테스트끼리 상태를 공유하면 안 되는 이유 이해하기',
      '준비 · 실행 · 확인 순서로 테스트 쓰기'
    ],
    exercise: `
1. \`describe('Counter', ...)\` 안에서 \`beforeEach\` 로 \`new Counter()\` 를 만드세요.
2. 새 카운터는 0 에서 시작하는지, \`increment\` 는 1 올리는지 확인하세요.
3. \`decrement\` 가 1 내리는지, 0 에서는 더 내려가지 않는지 확인하세요.
4. 값을 올려 둔 뒤 \`reset\` 하면 0 이 되는지 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 5개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/counter.ts', 'src/counter.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'counter.ts', path: 'src/counter.ts', language: 'typescript', readonly: true, content: COUNTER },
    {
      name: 'counter.test.ts',
      path: 'src/counter.test.ts',
      language: 'typescript',
      content: `import { describe, test, expect, beforeEach } from 'vitest'
import { Counter } from './counter'

// TODO: describe('Counter', ...) 로 묶고, beforeEach 에서 새 Counter 를 만드세요.

// TODO: 처음 값 · increment · decrement · 0 에서 decrement · reset 을 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      { type: 'includes', target: 'src/counter.test.ts', pattern: 'describe(', message: 'describe 로 테스트를 묶으세요.' },
      { type: 'includes', target: 'src/counter.test.ts', pattern: 'beforeEach(', message: 'beforeEach 에서 테스트마다 새 Counter 를 만드세요.' }
    ],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/counter.test.ts',
      modules: { 'src/counter.ts': COUNTER },
      mutants: [
        { description: '0 아래로 내려감 (decrement 의 0 검사 빠짐)', modules: { 'src/counter.ts': COUNTER.replace('if (this.value > 0) {', 'if (true) {') } },
        { description: 'reset 이 아무것도 안 함', modules: { 'src/counter.ts': COUNTER.replace('  reset(): void {\n    this.value = 0\n  }', '  reset(): void {}') } },
        { description: 'increment 가 2씩 올림', modules: { 'src/counter.ts': COUNTER.replace('this.value += 1', 'this.value += 2') } },
        { description: 'decrement 가 값을 내리지 않음', modules: { 'src/counter.ts': COUNTER.replace('this.value -= 1', 'this.value -= 0') } },
        { description: '카운터가 1 에서 시작함', modules: { 'src/counter.ts': COUNTER.replace('private value = 0', 'private value = 1') } }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`let counter: Counter` 를 describe 안에 선언하고 `beforeEach(() => { counter = new Counter() })` 로 매번 새로 만드세요. reset 은 먼저 increment 해 둔 뒤 확인합니다.'
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 0 아래로 내려감 → 0 에서 decrement 한 뒤 0 인지 확인
- reset 이 아무것도 안 함 → 값을 올려 둔 뒤 reset
- increment 가 2씩 · decrement 가 안 내림 · 1 에서 시작`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/counter.test.ts
import { describe, test, expect, beforeEach } from 'vitest'
import { Counter } from './counter'

describe('Counter', () => {
  let counter: Counter

  beforeEach(() => {
    counter = new Counter()
  })

  test('0 에서 시작한다', () => {
    expect(counter.current).toBe(0)
  })

  test('increment 는 1 올린다', () => {
    counter.increment()
    expect(counter.current).toBe(1)
  })

  test('decrement 는 1 내린다', () => {
    counter.increment()
    counter.increment()
    counter.decrement()
    expect(counter.current).toBe(1)
  })

  test('0 에서 decrement 해도 0 이다', () => {
    counter.decrement()
    expect(counter.current).toBe(0)
  })

  test('reset 하면 0 이 된다', () => {
    counter.increment()
    counter.increment()
    counter.reset()
    expect(counter.current).toBe(0)
  })
})
`
    }
  ]
}
