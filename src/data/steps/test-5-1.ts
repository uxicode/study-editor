import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

/** 정답 구현 (돌연변이의 기준). 학습자에게는 보여 주지 않는다 */
const SLUGIFY = `export function slugify(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣\\s-]/g, '')
    .replace(/[\\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (slug === '') {
    throw new Error('슬러그로 만들 수 있는 글자가 없습니다.')
  }
  return slug
}
`

const STUB = `/**
 * 글 제목을 URL 용 슬러그로 바꾼다. 요구사항은 설명의 표를 보세요.
 */
export function slugify(title: string): string {
  // TODO: 테스트를 먼저 하나 쓰고, 그 테스트만 통과하게 구현하세요.
  return title
}
`

/** 학습자 구현을 검사하는 숨은 테스트 (요구사항 표와 1:1) */
const HIDDEN_TESTS = `import { test, expect } from 'vitest'
import { slugify } from './slugify'

test('규칙 1: 영문은 소문자로 바꾼다', () => {
  expect(slugify('Hello')).toBe('hello')
})
test('규칙 2: 공백은 - 하나로 바꾼다 (여러 개여도 하나)', () => {
  expect(slugify('hello   world')).toBe('hello-world')
})
test('규칙 3: 영문 · 숫자 · 한글 · - 이외의 문자는 지운다', () => {
  expect(slugify('C++ & Go!')).toBe('c-go')
  expect(slugify('Vue 3.5 출시')).toBe('vue-35-출시')
})
test('규칙 4: 앞뒤 공백과 - 는 지운다', () => {
  expect(slugify('  -hi-  ')).toBe('hi')
})
test('규칙 5: 남는 글자가 없으면 에러', () => {
  expect(() => slugify('!!!')).toThrow('슬러그로 만들 수 있는 글자가 없습니다.')
})
test('한글 제목', () => {
  expect(slugify('테스트 코드 익히기')).toBe('테스트-코드-익히기')
})
`

export const test_5_1: CurriculumStep = {
  id: 'test-5-1',
  title: '고급 · TDD: 테스트 먼저 쓰고 구현하기',
  order: 1041,
  category: 'advanced',
  content: {
    mission:
      '요구사항 표를 보고 `src/slugify.test.ts` 에 테스트를 먼저 쓰고, 그 테스트를 통과하도록 `src/slugify.ts` 를 구현하세요. **테스트와 구현을 둘 다** 작성합니다.',
    theory: `
      ## TDD

      **TDD(테스트 주도 개발)는 실패하는 테스트를 먼저 쓰고, 그 테스트를 통과시키는 만큼만 구현하는 개발 방식입니다.**

      | 단계 | 할 일 |
      |---|---|
      | 🔴 빨강 | 아직 없는 동작의 테스트를 하나 쓴다 → 실패하는 것을 확인 |
      | 🟢 초록 | 그 테스트가 통과하는 **가장 단순한** 코드를 쓴다 |
      | 🔵 정리 | 테스트가 통과하는 상태를 유지하며 코드를 정리한다 |

      이 세 단계를 규칙 하나마다 반복합니다.

      ## 빨강을 꼭 보는 이유

      처음부터 통과하는 테스트는 **아무것도 확인하지 않는 테스트일 수 있습니다.**
      실패하는 것을 한 번 봐야 "이 테스트가 이 동작을 정말 검사한다" 는 것을 알 수 있습니다.

      ## 예: 규칙 1

      \`\`\`ts
      // 🔴 빨강: 지금 구현은 title 을 그대로 돌려줘서 실패
      test('영문은 소문자로', () => {
        expect(slugify('Hello')).toBe('hello')
      })
      \`\`\`

      \`\`\`ts
      // 🟢 초록: 이 테스트만 통과하면 된다
      export function slugify(title: string) {
        return title.toLowerCase()
      }
      \`\`\`

      다음 규칙의 테스트를 쓰면 다시 빨강이 되고, 구현을 한 줄 더합니다.

      ## 요구사항

      | 규칙 | 예 |
      |---|---|
      | 1. 영문은 소문자로 | \`'Hello'\` → \`'hello'\` |
      | 2. 공백은 \`-\` 하나로 (여러 개여도 하나) | \`'hello   world'\` → \`'hello-world'\` |
      | 3. 영문 · 숫자 · 한글 · \`-\` 이외 문자는 지운다 | \`'C++ & Go!'\` → \`'c-go'\` |
      | 4. 앞뒤 공백과 \`-\` 는 지운다 | \`'  -hi-  '\` → \`'hi'\` |
      | 5. 남는 글자가 없으면 에러 \`'슬러그로 만들 수 있는 글자가 없습니다.'\` | \`'!!!'\` → 에러 |

      ## 이 스텝의 채점

      1. 내 구현을 **숨은 테스트**(요구사항 표와 같은 내용)로 검사합니다. 실패하면 어느 규칙이 틀렸는지 나옵니다.
      2. 내 테스트가 **내 구현**에서 모두 통과해야 합니다.
      3. 내 테스트가 **버그를 심은 정답 구현**들을 모두 잡아야 합니다. 규칙마다 테스트가 있어야 한다는 뜻입니다.

      빨강 → 초록을 직접 느끼려면 아래 로컬 실습에서 \`npx vitest\` (감시 모드)를 켜 두고 진행해 보세요.
    `,
    objectives: [
      '빨강 → 초록 → 정리 순서 설명하기',
      '규칙 하나마다 테스트를 먼저 쓰고 구현하기',
      '실패를 먼저 확인해야 하는 이유 이해하기'
    ],
    exercise: `
1. 규칙 1 의 테스트를 쓰고 실패하는 것을 확인한 뒤, 통과하도록 구현하세요.
2. 규칙 2 ~ 5 도 같은 순서로 하나씩 진행하세요.
3. 다 끝나면 구현을 읽기 좋게 정리하고, 테스트가 여전히 통과하는지 확인하세요.
    `.trim(),
    expectedOutput: '숨은 테스트 통과 + 내 테스트가 내 구현에서 통과 + 버그 5개를 모두 잡음',
    localPractice: vitestLocalPractice(
      ['src/slugify.ts', 'src/slugify.test.ts'],
      `### 감시 모드로 TDD 하기

\`npx vitest\` 를 켜 두면 파일을 저장할 때마다 다시 실행됩니다. 테스트를 쓰고 저장 → 빨강, 구현하고 저장 → 초록을 바로 볼 수 있습니다.`
    ),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'slugify.ts', path: 'src/slugify.ts', language: 'typescript', content: STUB },
    {
      name: 'slugify.test.ts',
      path: 'src/slugify.test.ts',
      language: 'typescript',
      content: `import { test, expect } from 'vitest'
import { slugify } from './slugify'

// TODO: 규칙 1 의 테스트부터 하나씩 쓰세요.
`
    }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/slugify.test.ts',
      modules: { 'src/slugify.ts': SLUGIFY },
      learnerModules: ['src/slugify.ts'],
      hiddenTests: HIDDEN_TESTS,
      mutants: [
        { description: '소문자로 바꾸지 않음 (규칙 1)', modules: { 'src/slugify.ts': SLUGIFY.replace('    .toLowerCase()\n', '') } },
        { description: '연속된 공백을 - 하나로 합치지 않음 (규칙 2)', modules: { 'src/slugify.ts': SLUGIFY.replace('.replace(/[\\s-]+/g, \'-\')', ".replace(/\\s/g, '-')") } },
        { description: '특수문자를 지우지 않음 (규칙 3)', modules: { 'src/slugify.ts': SLUGIFY.replace("    .replace(/[^a-z0-9가-힣\\s-]/g, '')\n", '') } },
        { description: '앞뒤 - 를 지우지 않음 (규칙 4)', modules: { 'src/slugify.ts': SLUGIFY.replace("    .replace(/^-+|-+$/g, '')\n", '') } },
        {
          description: '남는 글자가 없어도 빈 문자열을 돌려줌 (규칙 5)',
          modules: { 'src/slugify.ts': SLUGIFY.replace("  if (slug === '') {\n    throw new Error('슬러그로 만들 수 있는 글자가 없습니다.')\n  }\n", '') }
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: "규칙 표의 예를 그대로 테스트로 옮기면 됩니다. 구현은 `title.trim().toLowerCase()` 에서 시작해 `.replace(...)` 를 규칙마다 하나씩 붙여 가세요."
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝은 추가로, 내 구현을 숨은 테스트로 먼저 검사합니다. "구현이 요구사항을 만족하지 않습니다: 규칙 N ..." 이 나오면 그 규칙의 구현을 고치세요.

규칙 4 는 \`'-hi-'\` 처럼 **앞뒤에 - 가 있는** 입력으로 테스트해야 버그를 잡을 수 있습니다.`
    },
    {
      level: 3,
      content: '정답 예시입니다. 두 파일 모두 적용됩니다.',
      codeSnippet: `// src/slugify.test.ts
import { test, expect } from 'vitest'
import { slugify } from './slugify'

test('영문은 소문자로 바꾼다', () => {
  expect(slugify('Hello')).toBe('hello')
})

test('공백은 - 하나로 바꾼다', () => {
  expect(slugify('hello   world')).toBe('hello-world')
})

test('영문 · 숫자 · 한글 · - 이외 문자는 지운다', () => {
  expect(slugify('C++ & Go!')).toBe('c-go')
})

test('앞뒤 공백과 - 는 지운다', () => {
  expect(slugify('  -hi-  ')).toBe('hi')
})

test('남는 글자가 없으면 에러', () => {
  expect(() => slugify('!!!')).toThrow('슬러그로 만들 수 있는 글자가 없습니다.')
})

// src/slugify.ts
export function slugify(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣\\s-]/g, '')
    .replace(/[\\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (slug === '') {
    throw new Error('슬러그로 만들 수 있는 글자가 없습니다.')
  }
  return slug
}
`
    }
  ]
}
