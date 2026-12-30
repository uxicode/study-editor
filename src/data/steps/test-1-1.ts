import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const MATH = `export function sum(a: number, b: number): number {
  return a + b
}

/** 19살 이상이면 성인 */
export function isAdult(age: number): boolean {
  return age >= 19
}
`

export const test_1_1: CurriculumStep = {
  id: 'test-1-1',
  title: '기초 · 첫 테스트 (test · expect · toBe)',
  order: 1001,
  category: 'advanced',
  content: {
    mission:
      '`src/math.test.ts` 에 테스트를 작성하세요. `sum(2, 3)` 이 `5` 인지, `isAdult(19)` 가 `true` 인지, `isAdult(18)` 이 `false` 인지 확인합니다.',
    theory: `
      ## 테스트 코드란

      **테스트 코드는 "이 함수에 이 값을 넣으면 이 결과가 나와야 한다" 를 코드로 적어 두고, 자동으로 확인하는 코드입니다.**

      직접 실행해서 눈으로 확인하는 대신, 명령 한 번으로 모든 확인을 다시 돌릴 수 있습니다.
      코드를 고친 뒤 예전에 되던 기능이 망가졌는지 바로 알 수 있습니다.

      ## Vitest

      **Vitest 는 자바스크립트 · 타입스크립트 테스트 도구입니다.** 이 코스는 Vitest 로 진행합니다.

      \`\`\`ts
      import { test, expect } from 'vitest'
      import { sum } from './math'

      test('sum 은 두 수를 더한다', () => {
        expect(sum(2, 3)).toBe(5)
      })
      \`\`\`

      | 코드 | 뜻 |
      |---|---|
      | \`test('이름', () => { ... })\` | 테스트 하나. 이름은 실패했을 때 무엇이 깨졌는지 알려 주는 문장으로 씁니다 |
      | \`expect(실제값)\` | 확인할 값 |
      | \`.toBe(기대값)\` | 실제값이 기대값과 같아야 한다 (\`===\` 비교) |

      \`expect\` 뒤에 붙는 \`toBe\` 같은 함수를 **매처(matcher)** 라고 부릅니다.

      ## 실행 결과 읽기

      \`\`\`
       ✓ src/math.test.ts (3)
         ✓ sum 은 두 수를 더한다
         ✓ 19살은 성인이다
         × 18살은 성인이 아니다
           → expected true to be false

       Tests  1 failed | 2 passed (3)
      \`\`\`

      - \`✓\` 통과, \`×\` 실패
      - \`expected true to be false\`: 실제값이 \`true\` 였는데 기대값은 \`false\` 였다는 뜻입니다.

      ## 경계값을 테스트하기

      \`isAdult\` 는 "19살 **이상**" 이 기준입니다. 이런 함수는 **기준이 바뀌는 바로 그 값**(19)과 **바로 아래 값**(18)을 꼭 확인합니다.
      \`age >= 19\` 를 실수로 \`age > 19\` 로 쓰면 30살 테스트는 통과하지만 19살 테스트에서 걸립니다.

      ## 이 앱의 채점 방식

      내 테스트를 **올바른 코드**와 **버그를 심은 코드 여러 개**에 각각 돌립니다.

      - 올바른 코드 → 모두 통과해야 합니다.
      - 버그를 심은 코드 → 버그마다 테스트가 하나 이상 실패해야 합니다.

      그래서 \`expect(1).toBe(1)\` 처럼 아무것도 확인하지 않는 테스트는 통과하지 못합니다.
      정답 확인을 누르면 아래 결과 창에 **어떤 버그를 놓쳤는지** 나옵니다.

      ## Jest 를 써 봤다면

      Vitest 의 문법은 Jest 와 거의 같습니다. 다른 점은 두 가지입니다.

      | Jest | Vitest |
      |---|---|
      | \`test\` · \`expect\` 를 import 없이 씀 | \`import { test, expect } from 'vitest'\` 로 가져옴 (설정으로 생략 가능) |
      | \`jest.fn()\` | \`vi.fn()\` |
    `,
    objectives: [
      '테스트 코드가 무엇이고 왜 쓰는지 설명하기',
      'test · expect · toBe 로 테스트 작성하기',
      '실행 결과의 ✓ · × · expected ... to be ... 읽기',
      '기준이 되는 경계값을 테스트하기'
    ],
    exercise: `
1. \`src/math.test.ts\` 맨 위에서 \`vitest\` 의 \`test\`, \`expect\` 와 \`./math\` 의 \`sum\`, \`isAdult\` 를 import 하세요.
2. \`sum(2, 3)\` 이 \`5\` 인지 확인하는 테스트를 쓰세요.
3. \`isAdult(19)\` 가 \`true\` 인지, \`isAdult(18)\` 이 \`false\` 인지 확인하는 테스트를 쓰세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 테스트 3개 통과 + 버그 4개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/math.ts', 'src/math.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'math.ts', path: 'src/math.ts', language: 'typescript', readonly: true, content: MATH },
    {
      name: 'math.test.ts',
      path: 'src/math.test.ts',
      language: 'typescript',
      content: `// TODO: vitest 에서 test, expect 를, ./math 에서 sum, isAdult 를 import 하세요.

// TODO: sum(2, 3) 이 5 인지 확인하세요.

// TODO: isAdult 의 기준(19살)과 바로 아래(18살)를 확인하세요.
`
    }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/math.test.ts',
      modules: { 'src/math.ts': MATH },
      mutants: [
        { description: 'sum 이 빼기를 함 (a - b)', modules: { 'src/math.ts': MATH.replace('return a + b', 'return a - b') } },
        { description: 'sum 이 곱하기를 함 (a * b)', modules: { 'src/math.ts': MATH.replace('return a + b', 'return a * b') } },
        { description: '19살을 성인으로 보지 않음 (age > 19)', modules: { 'src/math.ts': MATH.replace('age >= 19', 'age > 19') } },
        { description: '18살도 성인으로 봄 (age >= 18)', modules: { 'src/math.ts': MATH.replace('age >= 19', 'age >= 18') } }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`test(\'이름\', () => { expect(sum(2, 3)).toBe(5) })` 형태로 씁니다. isAdult 는 19와 18 두 값을 모두 확인해야 기준이 틀린 버그를 잡을 수 있습니다.'
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- sum 이 빼기 · 곱하기를 함
- 19살을 성인으로 보지 않음
- 18살도 성인으로 봄`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/math.test.ts
import { test, expect } from 'vitest'
import { sum, isAdult } from './math'

test('sum 은 두 수를 더한다', () => {
  expect(sum(2, 3)).toBe(5)
})

test('19살은 성인이다', () => {
  expect(isAdult(19)).toBe(true)
})

test('18살은 성인이 아니다', () => {
  expect(isAdult(18)).toBe(false)
})
`
    }
  ]
}
