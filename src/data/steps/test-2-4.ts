import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const MAILER = `/** 실제 메일 서버로 환영 메일을 보낸다 */
export async function sendWelcome(email: string, name: string): Promise<void> {
  throw new Error(\`실제 메일 서버에 연결하려고 했습니다 (\${email}, \${name}). 테스트에서는 vi.mock 으로 바꾸세요.\`)
}
`

const SIGNUP = `import { sendWelcome } from './mailer'

export interface SignupInput {
  email: string
  name: string
}

/** 이메일을 정리(공백 제거 · 소문자)해서 가입시키고 환영 메일을 보낸다 */
export async function signup(input: SignupInput) {
  const email = input.email.trim().toLowerCase()
  if (!email.includes('@')) {
    throw new Error('이메일 형식이 올바르지 않습니다.')
  }
  const user = { email, name: input.name }
  await sendWelcome(user.email, user.name)
  return user
}
`

export const test_2_4: CurriculumStep = {
  id: 'test-2-4',
  title: '중급 · 모듈 통째로 바꾸기 (vi.mock)',
  order: 1014,
  category: 'advanced',
  content: {
    mission:
      '`src/signup.test.ts` 에 `signup` 의 테스트를 작성하세요. `signup` 이 import 하는 `./mailer` 모듈을 `vi.mock` 으로 가짜로 바꿔서, 실제 메일 없이 어떤 주소 · 이름으로 메일을 보냈는지 확인합니다.',
    theory: `
      ## vi.mock

      **\`vi.mock('경로', () => ({ ... }))\` 는 그 경로의 모듈을 두 번째 인자가 돌려주는 객체로 통째로 바꿉니다.**

      \`\`\`ts
      import { signup } from './signup'
      import { sendWelcome } from './mailer'

      vi.mock('./mailer', () => ({
        sendWelcome: vi.fn(),
      }))
      \`\`\`

      이제 \`signup\` 안에서 부르는 \`sendWelcome\` 도, 테스트에서 import 한 \`sendWelcome\` 도 **같은 \`vi.fn()\`** 입니다.
      그래서 테스트에서 \`expect(sendWelcome).toHaveBeenCalledWith(...)\` 로 확인할 수 있습니다.

      ## 언제 쓰나

      | 상황 | 도구 |
      |---|---|
      | 함수를 인자로 받는다 | \`vi.fn()\` 을 넘긴다 |
      | 객체의 메서드를 부른다 | \`vi.spyOn\` |
      | 다른 파일의 함수를 **직접 import 해서** 부른다 | \`vi.mock\` |

      이 실습의 \`signup\` 은 \`sendWelcome\` 을 인자로 받지 않고 직접 import 합니다. 그래서 모듈째 바꿔야 합니다.

      ## vi.mock 은 맨 위로 끌어올려진다

      \`vi.mock\` 은 파일 어디에 써도 **모든 import 보다 먼저** 실행됩니다. 그래서 \`import { signup }\` 이 위에 있어도 \`signup\` 은 가짜 mailer 를 받습니다.
      대신 \`vi.mock\` 의 함수 안에서는 파일 위쪽에서 만든 변수를 쓸 수 없습니다(아직 만들어지기 전).

      ## 테스트 사이에 기록 지우기

      \`vi.mock\` 의 \`vi.fn()\` 은 파일 전체에서 하나입니다. 테스트마다 호출 기록을 지우려면 다음을 씁니다.

      \`\`\`ts
      beforeEach(() => {
        vi.clearAllMocks()
      })
      \`\`\`

      ## 타입스크립트에서

      \`sendWelcome\` 의 타입은 여전히 원래 함수라서 \`.mockResolvedValue\` 같은 메서드가 타입 오류로 보일 수 있습니다.
      **\`vi.mocked(sendWelcome)\` 은 같은 함수를 가짜 함수 타입으로 바꿔 줍니다.**

      \`\`\`ts
      vi.mocked(sendWelcome).mockRejectedValue(new Error('메일 서버 다운'))
      \`\`\`
    `,
    objectives: [
      'vi.mock 으로 import 하는 모듈을 가짜로 바꾸기',
      'vi.fn / vi.spyOn / vi.mock 중 알맞은 도구 고르기',
      'vi.mock 이 import 보다 먼저 실행된다는 점 이해하기',
      'beforeEach 에서 clearAllMocks 로 기록 지우기'
    ],
    exercise: `
1. \`vi.mock('./mailer', () => ({ sendWelcome: vi.fn() }))\` 으로 mailer 를 바꾸세요.
2. \`' Kim@Example.com '\` 으로 가입하면 \`('kim@example.com', 이름)\` 으로 메일을 보내는지 확인하세요.
3. 형식이 틀린 이메일은 에러를 던지고 메일을 보내지 않는지 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 4개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/signup.ts', 'src/mailer.ts', 'src/signup.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'signup.ts', path: 'src/signup.ts', language: 'typescript', readonly: true, content: SIGNUP },
    { name: 'mailer.ts', path: 'src/mailer.ts', language: 'typescript', readonly: true, content: MAILER },
    {
      name: 'signup.test.ts',
      path: 'src/signup.test.ts',
      language: 'typescript',
      content: `import { test, expect, vi, beforeEach } from 'vitest'
import { signup } from './signup'
import { sendWelcome } from './mailer'

// TODO: vi.mock 으로 './mailer' 의 sendWelcome 을 vi.fn() 으로 바꾸세요.

// TODO: beforeEach 에서 vi.clearAllMocks() 를 부르세요.

// TODO: 정리된 이메일 · 이름으로 메일을 보내는지, 형식이 틀리면 보내지 않는지 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [{ type: 'includes', target: 'src/signup.test.ts', pattern: 'vi.mock(', message: "vi.mock('./mailer', ...) 로 메일 모듈을 가짜로 바꾸세요." }],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/signup.test.ts',
      modules: { 'src/signup.ts': SIGNUP, 'src/mailer.ts': MAILER },
      mutants: [
        { description: '환영 메일을 보내지 않음', modules: { 'src/signup.ts': SIGNUP.replace('  await sendWelcome(user.email, user.name)\n', '') } },
        { description: '정리하기 전 주소로 메일을 보냄', modules: { 'src/signup.ts': SIGNUP.replace('sendWelcome(user.email, user.name)', 'sendWelcome(input.email, user.name)') } },
        { description: '이름 자리에 이메일을 넣음', modules: { 'src/signup.ts': SIGNUP.replace('sendWelcome(user.email, user.name)', 'sendWelcome(user.email, user.email)') } },
        {
          description: '형식 검사를 빠뜨림 (틀린 이메일에도 메일 발송)',
          modules: { 'src/signup.ts': SIGNUP.replace("  if (!email.includes('@')) {\n    throw new Error('이메일 형식이 올바르지 않습니다.')\n  }\n", '') }
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: "`vi.mock('./mailer', () => ({ sendWelcome: vi.fn() }))` 를 쓰면 import 한 `sendWelcome` 이 가짜가 됩니다. `expect(sendWelcome).toHaveBeenCalledWith('kim@example.com', '김')` 로 확인하세요."
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 메일을 안 보냄
- 정리 전 주소로 보냄 → 앞뒤 공백 · 대문자가 있는 이메일로 가입시키세요.
- 이름 자리에 이메일 → 두 인자 모두 확인
- 형식 검사 누락 → rejects + \`not.toHaveBeenCalled()\`

vi.mock 을 빼면 진짜 mailer 가 에러를 던져서 "올바른 코드인데 실패" 가 나옵니다.`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/signup.test.ts
import { test, expect, vi, beforeEach } from 'vitest'
import { signup } from './signup'
import { sendWelcome } from './mailer'

vi.mock('./mailer', () => ({
  sendWelcome: vi.fn(),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

test('정리된 이메일과 이름으로 환영 메일을 보낸다', async () => {
  await signup({ email: ' Kim@Example.com ', name: '김' })

  expect(sendWelcome).toHaveBeenCalledTimes(1)
  expect(sendWelcome).toHaveBeenCalledWith('kim@example.com', '김')
})

test('형식이 틀린 이메일은 에러를 던지고 메일을 보내지 않는다', async () => {
  await expect(signup({ email: 'not-an-email', name: '김' })).rejects.toThrow('형식')

  expect(sendWelcome).not.toHaveBeenCalled()
})
`
    }
  ]
}
