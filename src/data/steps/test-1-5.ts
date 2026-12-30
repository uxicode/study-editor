import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const GRADE = `/** 0~100 점을 학점으로 바꾼다. 범위를 벗어나면 에러 */
export function grade(score: number): string {
  if (score < 0 || score > 100) {
    throw new Error('점수는 0~100 사이여야 합니다.')
  }
  if (score >= 90) return 'A'
  if (score >= 80) return 'B'
  if (score >= 70) return 'C'
  if (score >= 60) return 'D'
  return 'F'
}
`

export const test_1_5: CurriculumStep = {
  id: 'test-1-5',
  title: '기초 · 표로 테스트하기 (test.each)',
  order: 1005,
  category: 'advanced',
  content: {
    mission:
      '`src/grade.test.ts` 에 `grade` 의 테스트를 `test.each` 로 작성하세요. 학점이 바뀌는 경계 점수를 표로 정리해 한 번에 확인합니다.',
    theory: `
      ## test.each

      **\`test.each(표)('이름', (입력, 기대값) => { ... })\` 는 표의 줄마다 같은 테스트를 한 번씩 실행합니다.**

      \`\`\`ts
      test.each([
        [90, 'A'],
        [89, 'B'],
        [80, 'B'],
      ])('%i 점은 %s', (score, expected) => {
        expect(grade(score)).toBe(expected)
      })
      \`\`\`

      결과에는 줄마다 테스트가 하나씩 나옵니다.

      \`\`\`
      ✓ 90 점은 A
      ✓ 89 점은 B
      ✓ 80 점은 B
      \`\`\`

      ## 이름에 값 넣기

      | 표시 | 들어가는 값 |
      |---|---|
      | \`%i\` | 정수 |
      | \`%s\` | 문자열 |
      | \`%d\` | 숫자 |
      | \`%j\` | JSON |

      표의 각 줄을 객체로 쓰면 \`$이름\` 으로 넣습니다.

      \`\`\`ts
      test.each([
        { score: 90, expected: 'A' },
      ])('$score 점은 $expected', ({ score, expected }) => { ... })
      \`\`\`

      ## 언제 쓰나

      **입력만 다르고 확인 방법이 같은 테스트가 여러 개일 때 씁니다.**
      같은 테스트를 복사해서 숫자만 바꾸는 대신, 표에 한 줄을 더합니다. 빠진 경계값이 표에서 바로 보입니다.

      확인 방법이 다른 경우(정상 값은 학점, 범위 밖은 에러)는 테스트를 따로 씁니다.
      \`describe.each\` 로 묶음 전체를 표만큼 반복할 수도 있습니다.

      ## 경계 고르기

      \`grade\` 의 경계는 90 · 80 · 70 · 60 입니다. 각 경계마다 **경계값과 바로 아래 값**(90 과 89)을 넣으세요.
      범위 검사(0~100)도 경계가 있습니다: 0 과 100 은 통과, -1 과 101 은 에러입니다.
    `,
    objectives: [
      'test.each 로 표의 줄마다 테스트 실행하기',
      '%i · %s · $이름 으로 테스트 이름에 값 넣기',
      '여러 경계값을 표로 빠짐없이 정리하기'
    ],
    exercise: `
1. \`test.each\` 로 경계 점수와 학점을 표로 확인하세요. (예: 100 · 90 · 89 · 80 · 79 · 70 · 69 · 60 · 59 · 0)
2. 범위를 벗어난 점수(-1, 101)는 에러를 던지는지 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 5개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/grade.ts', 'src/grade.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'grade.ts', path: 'src/grade.ts', language: 'typescript', readonly: true, content: GRADE },
    {
      name: 'grade.test.ts',
      path: 'src/grade.test.ts',
      language: 'typescript',
      content: `import { test, expect } from 'vitest'
import { grade } from './grade'

// TODO: test.each([[점수, 학점], ...])('%i 점은 %s', (score, expected) => { ... }) 로 경계 점수를 확인하세요.

// TODO: -1 과 101 은 에러를 던지는지 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      { type: 'regex', target: 'src/grade.test.ts', pattern: /\b(test|it)\.each\s*\(/, message: 'test.each 로 표의 줄마다 테스트를 실행하세요.' }
    ],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/grade.test.ts',
      modules: { 'src/grade.ts': GRADE },
      mutants: [
        { description: '90점을 B 로 봄 (score > 90)', modules: { 'src/grade.ts': GRADE.replace('score >= 90', 'score > 90') } },
        { description: '80점을 C 로 봄 (score > 80)', modules: { 'src/grade.ts': GRADE.replace('score >= 80', 'score > 80') } },
        { description: '70점을 D 로 봄 (score > 70)', modules: { 'src/grade.ts': GRADE.replace('score >= 70', 'score > 70') } },
        { description: '60~64점을 F 로 봄 (score >= 65)', modules: { 'src/grade.ts': GRADE.replace('score >= 60', 'score >= 65') } },
        { description: '범위 검사를 빠뜨림', modules: { 'src/grade.ts': GRADE.replace('score < 0 || score > 100', 'false') } }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: "경계마다 두 줄씩 넣으세요: `[90, 'A'], [89, 'B']`. 범위 밖은 `expect(() => grade(101)).toThrow()` 로 따로 확인합니다."
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 90 · 80 · 70 경계에서 \`>=\` 를 \`>\` 로 씀 → 경계값(90, 80, 70) 줄이 있어야 잡힙니다.
- D 의 기준이 65 → 60~64 사이 점수가 있어야 잡힙니다.
- 범위 검사를 빠뜨림 → -1 · 101 에러 테스트`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/grade.test.ts
import { test, expect } from 'vitest'
import { grade } from './grade'

test.each([
  [100, 'A'],
  [90, 'A'],
  [89, 'B'],
  [80, 'B'],
  [79, 'C'],
  [70, 'C'],
  [69, 'D'],
  [60, 'D'],
  [59, 'F'],
  [0, 'F'],
])('%i 점은 %s', (score, expected) => {
  expect(grade(score)).toBe(expected)
})

test.each([-1, 101])('%i 점은 범위를 벗어나 에러', (score) => {
  expect(() => grade(score)).toThrow('0~100')
})
`
    }
  ]
}
