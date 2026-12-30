import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const USER = `export interface User {
  id: number
  name: string
}

/** 새 사용자. 역할은 'user', 태그는 ['new'] 로 시작한다 */
export function createUser(name: string) {
  return { name, role: 'user', tags: ['new'] }
}

/** 점수 평균 (반올림하지 않음) */
export function average(scores: number[]): number {
  return scores.reduce((sum, s) => sum + s, 0) / scores.length
}

/** id 로 사용자를 찾는다. 없으면 null */
export function findUser(users: User[], id: number): User | null {
  return users.find((u) => u.id === id) ?? null
}
`

export const test_1_2: CurriculumStep = {
  id: 'test-1-2',
  title: '기초 · 매처 (toEqual · toBeCloseTo · toBeNull)',
  order: 1002,
  category: 'advanced',
  content: {
    mission:
      '`src/user.test.ts` 에 `createUser`, `average`, `findUser` 를 검사하는 테스트를 작성하세요. 값의 종류에 맞는 매처를 고르는 것이 핵심입니다.',
    theory: `
      ## 매처

      **매처는 \`expect(실제값)\` 뒤에 붙어 "어떻게 비교할지" 를 정하는 함수입니다.**

      ## toBe 와 toEqual

      - **\`toBe\` 는 \`===\` 로 비교합니다.** 숫자 · 문자열 · \`true/false\` 에 씁니다.
      - **\`toEqual\` 은 객체 · 배열의 내용을 하나씩 비교합니다.**

      객체는 내용이 같아도 \`===\` 로 비교하면 서로 다른 값입니다. 그래서 객체에 \`toBe\` 를 쓰면 실패합니다.

      \`\`\`ts
      expect({ a: 1 }).toBe({ a: 1 })     // ✗ 실패 (다른 객체)
      expect({ a: 1 }).toEqual({ a: 1 })  // ✓ 통과 (내용이 같음)
      \`\`\`

      ## 자주 쓰는 매처

      | 매처 | 통과 조건 | 예 |
      |---|---|---|
      | \`toBe(x)\` | \`=== x\` | \`expect(sum(1, 2)).toBe(3)\` |
      | \`toEqual(x)\` | 내용이 같음 | \`expect(user).toEqual({ name: 'kim', role: 'user' })\` |
      | \`toBeCloseTo(x)\` | 소수점 둘째 자리까지 같음 | \`expect(0.1 + 0.2).toBeCloseTo(0.3)\` |
      | \`toBeNull()\` | \`null\` | \`expect(find(9)).toBeNull()\` |
      | \`toBeUndefined()\` | \`undefined\` | |
      | \`toBeTruthy()\` / \`toBeFalsy()\` | 참 / 거짓으로 취급되는 값 | |
      | \`toContain(x)\` | 배열에 x 가 있음 · 문자열에 x 가 있음 | \`expect(tags).toContain('new')\` |
      | \`toHaveLength(n)\` | 길이가 n | |
      | \`toMatch(/정규식/)\` | 문자열이 정규식과 맞음 | |
      | \`.not.매처\` | 반대 | \`expect(x).not.toBe(0)\` |

      ## 소수는 toBeCloseTo

      \`0.1 + 0.2\` 는 \`0.30000000000000004\` 입니다. 소수 계산 결과를 \`toBe\` 로 비교하면 실패할 수 있으므로 \`toBeCloseTo\` 를 씁니다.

      ## null 과 undefined 는 다르다

      "없으면 \`null\`" 이 규칙인 함수가 \`undefined\` 를 돌려주면 버그입니다.
      \`toBeFalsy()\` 는 둘 다 통과시키므로 이 버그를 못 잡습니다. **정확히 \`toBeNull()\`** 을 씁니다.

      ## 매처를 고르는 기준

      **느슨한 매처는 버그를 놓칩니다.** \`toBeTruthy()\` 는 \`'admin'\` 도 \`'user'\` 도 통과시킵니다.
      확인하려는 값이 정확히 무엇이어야 하는지 적는 매처를 고르세요.
    `,
    objectives: [
      'toBe 와 toEqual 의 차이 설명하기',
      '소수 비교에 toBeCloseTo 쓰기',
      'null 을 정확히 확인하기 (toBeNull)',
      '느슨한 매처가 버그를 놓치는 이유 이해하기'
    ],
    exercise: `
1. \`createUser('kim')\` 의 결과 객체 전체를 \`toEqual\` 로 확인하세요. (이름 · 역할 · 태그)
2. \`average([1, 2, 2])\` 가 \`1.666...\` 인지 \`toBeCloseTo\` 로 확인하세요.
3. \`findUser\` 가 있는 id 는 그 사용자를, 없는 id 는 \`null\` 을 돌려주는지 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 5개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/user.ts', 'src/user.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'user.ts', path: 'src/user.ts', language: 'typescript', readonly: true, content: USER },
    {
      name: 'user.test.ts',
      path: 'src/user.test.ts',
      language: 'typescript',
      content: `import { test, expect } from 'vitest'
import { createUser, average, findUser } from './user'

// TODO: createUser('kim') 결과 전체를 toEqual 로 확인하세요.

// TODO: average([1, 2, 2]) 를 toBeCloseTo 로 확인하세요.

// TODO: findUser 가 있는 id · 없는 id 에서 각각 무엇을 돌려주는지 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      { type: 'includes', target: 'src/user.test.ts', pattern: 'toEqual(', message: 'toEqual 로 객체 · 배열의 내용을 비교하세요.' },
      { type: 'includes', target: 'src/user.test.ts', pattern: 'toBeCloseTo(', message: '소수 결과는 toBeCloseTo 로 비교하세요.' },
      { type: 'includes', target: 'src/user.test.ts', pattern: 'toBeNull(', message: '없을 때 null 인지 toBeNull() 로 확인하세요.' }
    ],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/user.test.ts',
      modules: { 'src/user.ts': USER },
      mutants: [
        { description: "새 사용자의 역할이 'admin'", modules: { 'src/user.ts': USER.replace("role: 'user'", "role: 'admin'") } },
        { description: '새 사용자의 태그가 빈 배열', modules: { 'src/user.ts': USER.replace("tags: ['new']", 'tags: []') } },
        { description: '이름을 대문자로 바꿔 저장', modules: { 'src/user.ts': USER.replace('return { name,', 'return { name: name.toUpperCase(),') } },
        {
          description: '평균을 반올림함',
          modules: { 'src/user.ts': USER.replace('return scores.reduce((sum, s) => sum + s, 0) / scores.length', 'return Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)') }
        },
        { description: '없는 사용자를 찾으면 undefined 를 돌려줌', modules: { 'src/user.ts': USER.replace('?? null', '?? undefined') } }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '객체는 `toEqual`, 소수는 `toBeCloseTo`, 없음은 `toBeNull()` 입니다. `findUser` 는 찾는 경우와 못 찾는 경우를 각각 테스트하세요.'
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 역할이 'admin' · 태그가 빈 배열 · 이름이 대문자 → 객체 전체를 \`toEqual\` 로 비교하면 한 번에 잡힙니다.
- 평균을 반올림 → \`average([1, 2, 2])\` 처럼 나누어떨어지지 않는 값으로 확인해야 잡힙니다.
- 없을 때 undefined → \`toBeNull()\` 로만 잡힙니다.`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/user.test.ts
import { test, expect } from 'vitest'
import { createUser, average, findUser } from './user'

test('createUser 는 역할 user, 태그 new 로 만든다', () => {
  expect(createUser('kim')).toEqual({ name: 'kim', role: 'user', tags: ['new'] })
})

test('average 는 반올림하지 않은 평균을 돌려준다', () => {
  expect(average([1, 2, 2])).toBeCloseTo(1.667)
})

test('findUser 는 id 가 같은 사용자를 돌려준다', () => {
  const users = [{ id: 1, name: 'kim' }, { id: 2, name: 'lee' }]
  expect(findUser(users, 2)).toEqual({ id: 2, name: 'lee' })
})

test('findUser 는 없으면 null 을 돌려준다', () => {
  expect(findUser([{ id: 1, name: 'kim' }], 9)).toBeNull()
})
`
    }
  ]
}
