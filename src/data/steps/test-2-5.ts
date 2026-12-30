import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const USER_SERVICE = `export interface User {
  id: number
  email: string
  name: string
}

/** 저장소: 실제 서비스에서는 Prisma 로 DB 에 저장한다 */
export interface UserRepository {
  findByEmail(email: string): Promise<User | null>
  create(data: { email: string; name: string }): Promise<User>
}

export function createUserService(repo: UserRepository) {
  return {
    /** 이메일을 정리(공백 제거 · 소문자)해서 가입시킨다. 이미 있는 이메일이면 에러 */
    async register(email: string, name: string): Promise<User> {
      const normalized = email.trim().toLowerCase()
      const existing = await repo.findByEmail(normalized)
      if (existing) {
        throw new Error('이미 가입된 이메일입니다.')
      }
      return repo.create({ email: normalized, name })
    }
  }
}
`

export const test_2_5: CurriculumStep = {
  id: 'test-2-5',
  title: '중급 · 가짜 저장소 직접 만들기 (의존성 주입)',
  order: 1015,
  category: 'advanced',
  content: {
    mission:
      '`src/user-service.test.ts` 에 메모리 배열로 동작하는 가짜 `UserRepository` 를 만들고, `createUserService` 의 가입 규칙(이메일 정리 · 중복 거부)을 테스트하세요.',
    theory: `
      ## 의존성 주입

      **의존성 주입은 함수가 쓰는 외부 부품(DB · 메일 · 시계)을 안에서 만들지 않고 밖에서 받는 방식입니다.**

      \`\`\`ts
      const service = createUserService(repo)   // repo 를 밖에서 넣는다
      \`\`\`

      실제 서비스에서는 Prisma 로 만든 \`repo\` 를, 테스트에서는 **가짜 \`repo\`** 를 넣습니다. 서비스 코드는 바꾸지 않습니다.
      백엔드 코어의 레이어드 아키텍처 스텝에서 서비스가 저장소 인터페이스를 받도록 만든 이유가 이것입니다.

      ## 페이크 (fake)

      **페이크는 진짜처럼 동작하는 간단한 구현입니다.** DB 대신 배열에 저장하는 저장소가 대표적입니다.

      \`\`\`ts
      function createFakeRepo(initial: User[] = []): UserRepository {
        const users = [...initial]
        return {
          async findByEmail(email) {
            return users.find((u) => u.email === email) ?? null
          },
          async create(data) {
            const user = { id: users.length + 1, ...data }
            users.push(user)
            return user
          },
        }
      }
      \`\`\`

      ## 목(vi.fn)과 페이크의 차이

      | | 목 (\`vi.fn\`) | 페이크 |
      |---|---|---|
      | 확인하는 것 | **어떻게 불렸는지** (인자 · 횟수) | **결과 상태** (저장된 데이터) |
      | 예 | \`expect(repo.create).toHaveBeenCalledWith(...)\` | \`expect(await repo.findByEmail('kim@a.com')).not.toBeNull()\` |
      | 장점 | 만들기 쉬움 | 구현을 바꿔도 테스트가 덜 깨짐 |

      저장소처럼 "넣고 꺼내는" 부품은 페이크가 잘 맞습니다.
      "몇 번 불렀는지" 보다 "결국 무엇이 저장됐는지" 가 중요하기 때문입니다.

      ## 한 테스트에 한 저장소

      테스트마다 \`createFakeRepo()\` 를 새로 부르세요. 저장소를 같이 쓰면 앞 테스트가 저장한 사용자 때문에 뒤 테스트가 "이미 가입" 에러를 받습니다.
    `,
    objectives: [
      '의존성 주입이 테스트를 쉽게 만드는 이유 설명하기',
      '메모리 배열로 가짜 저장소(페이크) 만들기',
      '호출 확인(목)과 결과 상태 확인(페이크)의 차이 이해하기'
    ],
    exercise: `
1. \`createFakeRepo(initial)\` 을 테스트 파일 안에 만드세요.
2. \`' Kim@Example.com '\` 으로 가입하면 \`'kim@example.com'\` 으로 저장되고 이름도 저장되는지 확인하세요.
3. 이미 \`'kim@example.com'\` 이 있는 저장소에서 \`'KIM@example.com'\` 으로 가입하면 \`'이미 가입된'\` 에러가 나는지 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 4개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/user-service.ts', 'src/user-service.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'user-service.ts', path: 'src/user-service.ts', language: 'typescript', readonly: true, content: USER_SERVICE },
    {
      name: 'user-service.test.ts',
      path: 'src/user-service.test.ts',
      language: 'typescript',
      content: `import { test, expect } from 'vitest'
import { createUserService, type User, type UserRepository } from './user-service'

// TODO: 메모리 배열에 저장하는 createFakeRepo(initial: User[] = []) 를 만드세요.

// TODO: 이메일 정리 · 이름 저장 · 중복 거부를 확인하세요.
`
    }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/user-service.test.ts',
      modules: { 'src/user-service.ts': USER_SERVICE },
      mutants: [
        {
          description: '중복 이메일 검사를 빠뜨림',
          modules: { 'src/user-service.ts': USER_SERVICE.replace("      if (existing) {\n        throw new Error('이미 가입된 이메일입니다.')\n      }\n", '') }
        },
        { description: '정리하기 전 이메일로 중복을 검사함', modules: { 'src/user-service.ts': USER_SERVICE.replace('repo.findByEmail(normalized)', 'repo.findByEmail(email)') } },
        { description: '정리하기 전 이메일로 저장함', modules: { 'src/user-service.ts': USER_SERVICE.replace('repo.create({ email: normalized, name })', 'repo.create({ email, name })') } },
        { description: '이름을 저장하지 않음', modules: { 'src/user-service.ts': USER_SERVICE.replace('repo.create({ email: normalized, name })', "repo.create({ email: normalized, name: '' })") } }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '가입 결과와 함께 `await repo.findByEmail(\'kim@example.com\')` 으로 저장소에 실제로 무엇이 들어갔는지 확인하세요. 중복 테스트는 대소문자가 다른 이메일로 가입시켜야 합니다.'
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 중복 검사 누락
- 정리 전 이메일로 중복 검사 → 이미 'kim@example.com' 이 있을 때 'KIM@example.com' 으로 가입
- 정리 전 이메일로 저장 → 공백 · 대문자가 섞인 이메일로 가입한 뒤 저장된 값 확인
- 이름 저장 안 함 → 저장된 사용자 전체를 toEqual`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/user-service.test.ts
import { test, expect } from 'vitest'
import { createUserService, type User, type UserRepository } from './user-service'

function createFakeRepo(initial: User[] = []): UserRepository {
  const users = [...initial]
  return {
    async findByEmail(email) {
      return users.find((u) => u.email === email) ?? null
    },
    async create(data) {
      const user = { id: users.length + 1, ...data }
      users.push(user)
      return user
    },
  }
}

test('이메일을 정리해서 저장한다', async () => {
  const repo = createFakeRepo()
  const service = createUserService(repo)

  await service.register(' Kim@Example.com ', '김')

  expect(await repo.findByEmail('kim@example.com')).toEqual({ id: 1, email: 'kim@example.com', name: '김' })
})

test('대소문자만 다른 이메일도 중복으로 거부한다', async () => {
  const repo = createFakeRepo([{ id: 1, email: 'kim@example.com', name: '김' }])
  const service = createUserService(repo)

  await expect(service.register('KIM@example.com', '김2')).rejects.toThrow('이미 가입된')
})
`
    }
  ]
}
