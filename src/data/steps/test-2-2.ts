import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const NOTIFY = `export interface Member {
  name: string
  email: string
  subscribed: boolean
}

export type SendFn = (email: string, message: string) => void

/** 구독 중인 회원에게만 send(email, message) 로 알림을 보낸다. 보낸 수를 돌려준다 */
export function notifyAll(members: Member[], message: string, send: SendFn): number {
  let count = 0
  for (const member of members) {
    if (!member.subscribed) continue
    send(member.email, message)
    count++
  }
  return count
}
`

export const test_2_2: CurriculumStep = {
  id: 'test-2-2',
  title: '중급 · 가짜 함수 (vi.fn · toHaveBeenCalledWith)',
  order: 1012,
  category: 'advanced',
  content: {
    mission:
      '`src/notify.test.ts` 에 `notifyAll` 의 테스트를 작성하세요. `send` 자리에 `vi.fn()` 을 넘기고, 누구에게 어떤 인자로 몇 번 호출됐는지 확인합니다.',
    theory: `
      ## vi.fn

      **\`vi.fn()\` 은 호출 기록을 남기는 가짜 함수를 만듭니다.**

      \`\`\`ts
      const send = vi.fn()
      notifyAll(members, '공지', send)

      expect(send).toHaveBeenCalledTimes(2)
      expect(send).toHaveBeenCalledWith('kim@a.com', '공지')
      \`\`\`

      실제 메일 · 문자 발송 같은 함수를 테스트에서 진짜로 부르면 안 될 때, 그 자리에 \`vi.fn()\` 을 넘깁니다.

      ## 호출 확인 매처

      | 매처 | 통과 조건 |
      |---|---|
      | \`toHaveBeenCalled()\` | 한 번 이상 호출됨 |
      | \`toHaveBeenCalledTimes(n)\` | 정확히 n 번 호출됨 |
      | \`toHaveBeenCalledWith(a, b)\` | 이 인자로 호출된 적이 있음 |
      | \`toHaveBeenNthCalledWith(n, a, b)\` | n 번째 호출의 인자가 이것 |
      | \`not.toHaveBeenCalled()\` | 한 번도 호출되지 않음 |

      ## 호출 기록 직접 보기

      **\`send.mock.calls\` 는 호출마다 받은 인자 배열을 담은 배열입니다.**

      \`\`\`ts
      expect(send.mock.calls).toEqual([
        ['kim@a.com', '공지'],
        ['lee@a.com', '공지'],
      ])
      \`\`\`

      누구에게 · 어떤 순서로 · 몇 번 보냈는지를 한 번에 확인할 수 있습니다.

      ## 돌려줄 값 정하기

      \`\`\`ts
      const getPrice = vi.fn().mockReturnValue(1000)        // 항상 1000
      const load = vi.fn().mockResolvedValue({ id: 1 })     // Promise 로 { id: 1 }
      const fail = vi.fn().mockRejectedValue(new Error('x')) // Promise 실패
      \`\`\`

      ## 호출 여부만 보면 놓치는 것

      \`toHaveBeenCalled()\` 만 쓰면 엉뚱한 사람에게 보내도, 인자 순서가 바뀌어도 통과합니다.
      **받는 사람과 인자까지** 확인하세요.
    `,
    objectives: [
      'vi.fn 으로 가짜 함수 만들어 넘기기',
      'toHaveBeenCalledTimes · toHaveBeenCalledWith 로 호출 확인하기',
      'mock.calls 로 호출 기록 전체 확인하기',
      'mockReturnValue · mockResolvedValue 로 돌려줄 값 정하기'
    ],
    exercise: `
1. 구독 중 2명 + 구독 안 함 1명인 회원 목록을 만드세요.
2. \`send\` 에 \`vi.fn()\` 을 넘겨 \`notifyAll\` 을 실행하세요.
3. 구독 중인 두 명에게만 \`(email, message)\` 순서로 보냈는지, 돌려준 수가 2 인지 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 4개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/notify.ts', 'src/notify.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'notify.ts', path: 'src/notify.ts', language: 'typescript', readonly: true, content: NOTIFY },
    {
      name: 'notify.test.ts',
      path: 'src/notify.test.ts',
      language: 'typescript',
      content: `import { test, expect, vi } from 'vitest'
import { notifyAll, type Member } from './notify'

// TODO: 구독 중 2명 + 구독 안 함 1명인 회원 목록을 만드세요.

// TODO: send 에 vi.fn() 을 넘기고, 누구에게 어떤 인자로 보냈는지 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [{ type: 'includes', target: 'src/notify.test.ts', pattern: 'vi.fn(', message: 'send 자리에 vi.fn() 으로 만든 가짜 함수를 넘기세요.' }],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/notify.test.ts',
      modules: { 'src/notify.ts': NOTIFY },
      mutants: [
        { description: '첫 번째 회원을 빠뜨림', modules: { 'src/notify.ts': NOTIFY.replace('for (const member of members)', 'for (const member of members.slice(1))') } },
        { description: 'send 의 인자 순서가 바뀜 (message, email)', modules: { 'src/notify.ts': NOTIFY.replace('send(member.email, message)', 'send(message, member.email)') } },
        { description: '구독하지 않은 회원에게도 보냄', modules: { 'src/notify.ts': NOTIFY.replace('    if (!member.subscribed) continue\n', '') } },
        { description: '보낸 수를 세지 않음 (항상 0)', modules: { 'src/notify.ts': NOTIFY.replace('    count++\n', '') } }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: "`const send = vi.fn()` 을 만들어 넘긴 뒤 `expect(send.mock.calls).toEqual([[이메일1, 메시지], [이메일2, 메시지]])` 로 확인하면 버그 대부분을 한 번에 잡습니다. 돌려준 값도 확인하세요."
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 첫 번째 회원을 빠뜨림 → 목록 맨 앞에 구독 중인 회원을 두세요.
- 인자 순서가 바뀜 → toHaveBeenCalledWith(email, message)
- 구독 안 한 회원에게도 보냄 → 호출 횟수 확인
- 보낸 수를 세지 않음 → notifyAll 의 반환값 확인`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/notify.test.ts
import { test, expect, vi } from 'vitest'
import { notifyAll, type Member } from './notify'

const members: Member[] = [
  { name: 'kim', email: 'kim@a.com', subscribed: true },
  { name: 'park', email: 'park@a.com', subscribed: false },
  { name: 'lee', email: 'lee@a.com', subscribed: true },
]

test('구독 중인 회원에게만 (email, message) 로 보낸다', () => {
  const send = vi.fn()

  notifyAll(members, '공지', send)

  expect(send.mock.calls).toEqual([
    ['kim@a.com', '공지'],
    ['lee@a.com', '공지'],
  ])
})

test('보낸 수를 돌려준다', () => {
  expect(notifyAll(members, '공지', vi.fn())).toBe(2)
})
`
    }
  ]
}
