import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const USER_API = `export interface User {
  id: number
  name: string
}

export interface UserApi {
  get(id: number): Promise<User | undefined>
}

/** id 로 사용자를 가져온다. 없으면 '사용자 <id> 를 찾을 수 없습니다.' 로 reject */
export async function fetchUser(id: number, api: UserApi): Promise<User> {
  const user = await api.get(id)
  if (!user) {
    throw new Error(\`사용자 \${id} 를 찾을 수 없습니다.\`)
  }
  return user
}
`

export const test_2_1: CurriculumStep = {
  id: 'test-2-1',
  title: '중급 · 비동기 테스트 (async · resolves · rejects)',
  order: 1011,
  category: 'advanced',
  content: {
    mission:
      '`src/user-api.test.ts` 에 `fetchUser` 의 테스트를 작성하세요. 실제 API 대신 직접 만든 가짜 `api` 객체를 넘기고, 성공(resolve)과 실패(reject)를 모두 확인합니다.',
    theory: `
      ## 비동기 함수 테스트

      **테스트 함수를 \`async\` 로 만들고 \`await\` 로 결과를 기다린 뒤 확인합니다.**

      \`\`\`ts
      test('사용자를 가져온다', async () => {
        const user = await fetchUser(1, api)
        expect(user.name).toBe('kim')
      })
      \`\`\`

      ## resolves 와 rejects

      **\`expect(promise).resolves\` 는 성공한 값을, \`expect(promise).rejects\` 는 실패한 에러를 확인합니다.** 둘 다 앞에 \`await\` 를 붙입니다.

      \`\`\`ts
      await expect(fetchUser(1, api)).resolves.toEqual({ id: 1, name: 'kim' })
      await expect(fetchUser(9, api)).rejects.toThrow('찾을 수 없습니다')
      \`\`\`

      ## await 를 빠뜨리면

      \`\`\`ts
      test('잘못된 예', () => {
        expect(fetchUser(9, api)).rejects.toThrow('찾을 수 없습니다')   // await 없음
      })
      \`\`\`

      \`await\` 가 없으면 테스트 함수는 확인이 끝나기 전에 끝납니다.
      Vitest 는 끝나지 않은 확인을 경고하고 실패로 처리합니다(이 앱도 같습니다). **\`resolves\` · \`rejects\` 앞에는 항상 \`await\`.**

      ## 가짜 객체 넘기기

      \`fetchUser\` 는 \`api\` 를 인자로 받습니다. 테스트에서는 진짜 서버 대신 **같은 모양의 객체를 직접 만들어** 넘깁니다.

      \`\`\`ts
      const api: UserApi = {
        async get(id) {
          return id === 1 ? { id: 1, name: 'kim' } : undefined
        }
      }
      \`\`\`

      이렇게 테스트에서 진짜 대신 쓰는 객체를 **테스트 더블**이라고 부릅니다. 다음 스텝부터 Vitest 가 제공하는 테스트 더블(\`vi.fn\`)을 씁니다.

      ## 사용자를 두 명 이상 넣는 이유

      가짜 api 에 사용자가 한 명뿐이면, \`fetchUser\` 가 id 를 무시하고 항상 같은 사용자를 돌려줘도 테스트가 통과합니다.
    `,
    objectives: [
      'async 테스트에서 await 로 결과 기다리기',
      'resolves · rejects 로 성공과 실패 확인하기',
      'await 를 빠뜨리면 생기는 문제 이해하기',
      '인자로 받는 의존성을 가짜 객체로 바꿔 넘기기'
    ],
    exercise: `
1. 사용자 두 명(id 1, 2)을 돌려주는 가짜 \`api\` 객체를 만드세요.
2. \`fetchUser(2, api)\` 가 2번 사용자로 resolve 되는지 확인하세요.
3. \`fetchUser(9, api)\` 가 \`'사용자 9 를 찾을 수 없습니다.'\` 로 reject 되는지 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 4개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/user-api.ts', 'src/user-api.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'user-api.ts', path: 'src/user-api.ts', language: 'typescript', readonly: true, content: USER_API },
    {
      name: 'user-api.test.ts',
      path: 'src/user-api.test.ts',
      language: 'typescript',
      content: `import { test, expect } from 'vitest'
import { fetchUser, type UserApi } from './user-api'

// TODO: 사용자 두 명을 돌려주는 가짜 api 를 만드세요.

// TODO: 있는 사용자는 resolves, 없는 사용자는 rejects 로 확인하세요. (await 잊지 말기)
`
    }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/user-api.test.ts',
      modules: { 'src/user-api.ts': USER_API },
      mutants: [
        {
          description: '없으면 reject 대신 null 로 resolve',
          modules: { 'src/user-api.ts': USER_API.replace("    throw new Error(`사용자 ${id} 를 찾을 수 없습니다.`)", '    return null as unknown as User') }
        },
        {
          description: '에러 메시지에 id 가 빠짐',
          modules: { 'src/user-api.ts': USER_API.replace('`사용자 ${id} 를 찾을 수 없습니다.`', "'사용자를 찾을 수 없습니다.'") }
        },
        { description: 'id 를 무시하고 항상 1번 사용자를 가져옴', modules: { 'src/user-api.ts': USER_API.replace('await api.get(id)', 'await api.get(1)') } },
        {
          description: '이름을 빼고 id 만 돌려줌',
          modules: { 'src/user-api.ts': USER_API.replace('  return user\n', '  return { id: user.id } as User\n') }
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: "`await expect(fetchUser(9, api)).rejects.toThrow('사용자 9 를 찾을 수 없습니다')` 처럼 씁니다. 성공은 `resolves.toEqual({ id: 2, name: ... })` 로 객체 전체를 확인하세요."
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 없을 때 null 로 resolve → rejects 로 확인해야 잡힙니다.
- 에러 메시지에 id 가 빠짐 → 메시지에 '9' 까지 확인
- 항상 1번 사용자 → 2번 사용자를 요청해서 확인
- 이름이 빠짐 → 객체 전체를 toEqual`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/user-api.test.ts
import { test, expect } from 'vitest'
import { fetchUser, type UserApi } from './user-api'

const users = [
  { id: 1, name: 'kim' },
  { id: 2, name: 'lee' },
]

const api: UserApi = {
  async get(id) {
    return users.find((u) => u.id === id)
  },
}

test('있는 사용자를 가져온다', async () => {
  await expect(fetchUser(2, api)).resolves.toEqual({ id: 2, name: 'lee' })
})

test('없는 사용자는 id 를 담은 에러로 reject 된다', async () => {
  await expect(fetchUser(9, api)).rejects.toThrow('사용자 9 를 찾을 수 없습니다.')
})
`
    }
  ]
}
