import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const PASSWORD = `/**
 * 비밀번호 규칙: 8~20자, 숫자를 하나 이상 포함.
 * 규칙을 어기면 이유를 담은 Error 를 던진다.
 */
export function validatePassword(password: string): true {
  if (password.length < 8) {
    throw new Error('비밀번호는 8자 이상이어야 합니다.')
  }
  if (password.length > 20) {
    throw new Error('비밀번호는 20자 이하여야 합니다.')
  }
  if (!/[0-9]/.test(password)) {
    throw new Error('비밀번호에 숫자가 하나 이상 있어야 합니다.')
  }
  return true
}
`

export const test_1_3: CurriculumStep = {
  id: 'test-1-3',
  title: '기초 · 예외와 경계값 (toThrow)',
  order: 1003,
  category: 'advanced',
  content: {
    mission:
      '`src/password.test.ts` 에 `validatePassword` 의 테스트를 작성하세요. 길이 기준(8자 · 20자)의 경계와, 규칙을 어겼을 때 던지는 에러 메시지를 확인합니다.',
    theory: `
      ## 에러를 던지는지 테스트하기

      **\`expect(() => 함수호출).toThrow()\` 는 "이 호출이 에러를 던져야 한다" 를 확인합니다.**

      \`\`\`ts
      expect(() => validatePassword('abc')).toThrow()
      expect(() => validatePassword('abc')).toThrow('8자 이상')   // 메시지에 이 글자가 포함되어야 함
      \`\`\`

      반드시 **함수로 감싸서** 넘겨야 합니다.
      \`expect(validatePassword('abc'))\` 처럼 바로 호출하면 \`expect\` 가 실행되기 전에 에러가 터져서 테스트가 그냥 실패합니다.

      | 코드 | 뜻 |
      |---|---|
      | \`.toThrow()\` | 어떤 에러든 던져야 함 |
      | \`.toThrow('글자')\` | 에러 메시지에 그 글자가 포함되어야 함 |
      | \`.toThrow(/정규식/)\` | 에러 메시지가 정규식과 맞아야 함 |
      | \`.not.toThrow()\` | 에러를 던지면 안 됨 |

      ## 메시지까지 확인하는 이유

      \`toThrow()\` 만 쓰면 "**어떤** 에러든" 통과합니다.
      길이가 짧은 비밀번호에 "숫자가 없다" 는 엉뚱한 에러를 던져도 테스트는 통과합니다.
      **어떤 규칙에 걸렸는지** 확인하려면 메시지 일부를 넘깁니다.

      ## 경계값 테스트

      **경계값은 결과가 바뀌는 바로 그 지점의 값입니다.** "8자 이상" 이면 경계는 7자(실패)와 8자(통과)입니다.

      | 길이 | 기대 결과 |
      |---|---|
      | 7 | 에러 (8자 이상) |
      | 8 | 통과 |
      | 20 | 통과 |
      | 21 | 에러 (20자 이하) |

      \`<\` 를 \`<=\` 로 잘못 쓰는 버그는 경계값에서만 드러납니다. 5자나 30자로 테스트하면 놓칩니다.

      문자열을 원하는 길이로 만들 때는 \`'a'.repeat(7) + '1'\` (8자) 처럼 씁니다.
    `,
    objectives: [
      'toThrow 로 에러를 던지는지 확인하기',
      '에러 메시지까지 확인해서 어떤 규칙에 걸렸는지 구분하기',
      '경계값(7 · 8 · 20 · 21)을 골라 테스트하기'
    ],
    exercise: `
1. 8자 · 20자 비밀번호(숫자 포함)는 \`true\` 를 돌려주는지 확인하세요.
2. 7자 비밀번호는 \`'8자 이상'\` 메시지로, 21자 비밀번호는 \`'20자 이하'\` 메시지로 에러가 나는지 확인하세요.
3. 숫자가 없는 비밀번호는 \`'숫자'\` 메시지로 에러가 나는지 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 5개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/password.ts', 'src/password.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'password.ts', path: 'src/password.ts', language: 'typescript', readonly: true, content: PASSWORD },
    {
      name: 'password.test.ts',
      path: 'src/password.test.ts',
      language: 'typescript',
      content: `import { test, expect } from 'vitest'
import { validatePassword } from './password'

// 원하는 길이의 비밀번호 만들기: 'a'.repeat(7) + '1'  → 8자, 숫자 포함

// TODO: 8자 · 20자는 통과하는지 확인하세요.

// TODO: 7자 · 21자는 각각 알맞은 메시지로 에러가 나는지 확인하세요.

// TODO: 숫자가 없으면 에러가 나는지 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      { type: 'includes', target: 'src/password.test.ts', pattern: 'toThrow(', message: 'toThrow 로 에러를 던지는지 확인하세요.' }
    ],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/password.test.ts',
      modules: { 'src/password.ts': PASSWORD },
      mutants: [
        { description: '8자를 거부함 (length <= 8)', modules: { 'src/password.ts': PASSWORD.replace('password.length < 8', 'password.length <= 8') } },
        { description: '7자를 허용함 (length < 7)', modules: { 'src/password.ts': PASSWORD.replace('password.length < 8', 'password.length < 7') } },
        { description: '21자를 허용함 (length > 21)', modules: { 'src/password.ts': PASSWORD.replace('password.length > 20', 'password.length > 21') } },
        {
          description: '숫자 검사를 빠뜨림',
          modules: {
            'src/password.ts': PASSWORD.replace("  if (!/[0-9]/.test(password)) {\n    throw new Error('비밀번호에 숫자가 하나 이상 있어야 합니다.')\n  }\n", '')
          }
        },
        {
          description: '너무 긴 비밀번호에 "8자 이상" 메시지를 냄',
          modules: { 'src/password.ts': PASSWORD.replace("'비밀번호는 20자 이하여야 합니다.'", "'비밀번호는 8자 이상이어야 합니다.'") }
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: "`expect(() => validatePassword('a'.repeat(6) + '1')).toThrow('8자 이상')` 처럼 함수로 감싸고 메시지 일부를 넘기세요. 통과하는 경우는 `toBe(true)` 로 확인합니다."
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 8자를 거부 · 7자를 허용 · 21자를 허용 → 7 · 8 · 20 · 21 을 모두 테스트해야 잡힙니다.
- 숫자 검사를 빠뜨림
- 너무 긴 비밀번호에 엉뚱한 메시지 → \`toThrow('20자 이하')\` 처럼 메시지를 확인해야 잡힙니다.`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/password.test.ts
import { test, expect } from 'vitest'
import { validatePassword } from './password'

test('8자는 통과한다', () => {
  expect(validatePassword('a'.repeat(7) + '1')).toBe(true)
})

test('20자는 통과한다', () => {
  expect(validatePassword('a'.repeat(19) + '1')).toBe(true)
})

test('7자는 8자 이상이어야 한다는 에러', () => {
  expect(() => validatePassword('a'.repeat(6) + '1')).toThrow('8자 이상')
})

test('21자는 20자 이하여야 한다는 에러', () => {
  expect(() => validatePassword('a'.repeat(20) + '1')).toThrow('20자 이하')
})

test('숫자가 없으면 에러', () => {
  expect(() => validatePassword('abcdefgh')).toThrow('숫자')
})
`
    }
  ]
}
