import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const SIGNUP_SERVICE = `export interface User {
  id: number
  email: string
  name: string
  createdAt: Date
}

export interface SignupDeps {
  repo: {
    findByEmail(email: string): Promise<User | null>
    save(data: Omit<User, 'id'>): Promise<User>
  }
  mailer: {
    sendWelcome(email: string): Promise<void>
  }
  clock: {
    now(): Date
  }
}

export function createSignupService({ repo, mailer, clock }: SignupDeps) {
  return {
    /**
     * 1. 이메일 정리 (공백 제거 · 소문자)
     * 2. 이미 있으면 '이미 가입된 이메일입니다.' 에러
     * 3. 가입 시각은 clock.now()
     * 4. 환영 메일 발송 — 메일이 실패해도 가입은 성공
     */
    async signup(email: string, name: string): Promise<User> {
      const normalized = email.trim().toLowerCase()
      if (await repo.findByEmail(normalized)) {
        throw new Error('이미 가입된 이메일입니다.')
      }
      const user = await repo.save({ email: normalized, name, createdAt: clock.now() })
      try {
        await mailer.sendWelcome(user.email)
      } catch {
        // 메일은 나중에 다시 보낼 수 있으므로 가입을 실패시키지 않는다
      }
      return user
    }
  }
}
`

export const test_2_final: CurriculumStep = {
  id: 'test-2-final',
  title: '중급 · 종합: 가입 서비스 테스트',
  order: 1017,
  category: 'advanced',
  content: {
    mission:
      '`src/signup-service.test.ts` 에 `createSignupService` 의 테스트를 작성하세요. 저장소는 페이크, 메일은 `vi.fn()`, 시계는 고정된 시각을 돌려주는 객체로 넣어서 가입 규칙 4가지를 모두 확인합니다.',
    theory: `
      ## 종합 실습

      이번 스텝은 묶음 2 에서 배운 테스트 더블을 **한 테스트에 섞어서** 씁니다.

      | 의존성 | 알맞은 테스트 더블 | 확인할 것 |
      |---|---|---|
      | \`repo\` | 페이크 (배열에 저장) | 무엇이 저장됐는지 |
      | \`mailer\` | \`vi.fn()\` | 누구에게 보냈는지 · 실패하면 어떻게 되는지 |
      | \`clock\` | 고정된 시각을 돌려주는 객체 | 가입 시각이 그 값인지 |

      ## 시계를 주입하는 이유

      서비스 안에서 \`new Date()\` 를 직접 부르면 테스트에서 가입 시각을 예측할 수 없습니다.
      \`clock.now()\` 를 받으면 테스트는 \`{ now: () => new Date('2030-01-01T00:00:00Z') }\` 를 넣고 정확한 값을 확인할 수 있습니다.
      (앞 스텝의 \`vi.setSystemTime\` 도 방법이지만, 주입은 가짜 타이머 없이 됩니다.)

      ## 준비 코드를 함수로 묶기

      테스트마다 같은 준비가 반복되면 도우미 함수를 만듭니다.

      \`\`\`ts
      function setup(existing: User[] = []) {
        const repo = createFakeRepo(existing)
        const mailer = { sendWelcome: vi.fn().mockResolvedValue(undefined) }
        const clock = { now: () => NOW }
        return { repo, mailer, service: createSignupService({ repo, mailer, clock }) }
      }
      \`\`\`

      각 테스트는 \`const { repo, mailer, service } = setup()\` 한 줄로 시작하고, 필요한 테스트만 \`mailer.sendWelcome.mockRejectedValue(...)\` 처럼 바꿉니다.

      ## "실패해도 성공" 규칙 테스트

      주석의 4번 규칙은 **의존성이 실패하는 경우**입니다. 메일 가짜 함수가 reject 하도록 만들고, \`signup\` 은 그래도 resolve 되는지 확인합니다.
      이런 경우는 진짜 메일 서버로는 일부러 만들기 어렵습니다. 테스트 더블이 필요한 대표적인 이유입니다.
    `,
    objectives: [
      '의존성마다 알맞은 테스트 더블(페이크 · vi.fn · 고정 시계) 고르기',
      '시계를 주입해 시각을 정확히 확인하기',
      '준비 코드를 setup 함수로 묶기',
      '의존성이 실패하는 경우를 테스트하기'
    ],
    exercise: `
1. 페이크 저장소, \`vi.fn()\` 메일, 고정 시계를 만드는 \`setup\` 함수를 만드세요.
2. \`' Kim@Example.com '\` 으로 가입하면 정리된 이메일 · 이름 · 고정 시각으로 저장되는지 확인하세요.
3. 정리된 이메일로 환영 메일을 보내는지 확인하세요.
4. 이미 있는 이메일은 거부하는지 확인하세요.
5. 메일 발송이 실패해도 가입은 성공하는지 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 5개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/signup-service.ts', 'src/signup-service.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'signup-service.ts', path: 'src/signup-service.ts', language: 'typescript', readonly: true, content: SIGNUP_SERVICE },
    {
      name: 'signup-service.test.ts',
      path: 'src/signup-service.test.ts',
      language: 'typescript',
      content: `import { test, expect, vi } from 'vitest'
import { createSignupService, type User } from './signup-service'

// TODO: 페이크 저장소 · vi.fn() 메일 · 고정 시계를 만드는 setup 함수를 만드세요.

// TODO: 주석의 규칙 1~4 를 하나씩 테스트하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [{ type: 'includes', target: 'src/signup-service.test.ts', pattern: 'vi.fn(', message: '메일 발송은 vi.fn() 으로 만든 가짜 함수로 바꾸세요.' }],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/signup-service.test.ts',
      modules: { 'src/signup-service.ts': SIGNUP_SERVICE },
      mutants: [
        {
          description: '중복 이메일 검사를 빠뜨림',
          modules: { 'src/signup-service.ts': SIGNUP_SERVICE.replace("      if (await repo.findByEmail(normalized)) {\n        throw new Error('이미 가입된 이메일입니다.')\n      }\n", '') }
        },
        { description: '가입 시각에 clock 대신 new Date() 를 씀', modules: { 'src/signup-service.ts': SIGNUP_SERVICE.replace('createdAt: clock.now()', 'createdAt: new Date()') } },
        {
          description: '메일이 실패하면 가입도 실패함',
          modules: {
            'src/signup-service.ts': SIGNUP_SERVICE.replace(
              '      try {\n        await mailer.sendWelcome(user.email)\n      } catch {\n        // 메일은 나중에 다시 보낼 수 있으므로 가입을 실패시키지 않는다\n      }\n',
              '      await mailer.sendWelcome(user.email)\n'
            )
          }
        },
        { description: '정리하기 전 주소로 메일을 보냄', modules: { 'src/signup-service.ts': SIGNUP_SERVICE.replace('mailer.sendWelcome(user.email)', 'mailer.sendWelcome(email)') } },
        { description: '정리하기 전 이메일로 저장함', modules: { 'src/signup-service.ts': SIGNUP_SERVICE.replace('repo.save({ email: normalized,', 'repo.save({ email,') } }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`setup()` 이 `{ repo, mailer, service }` 를 돌려주게 만들면 테스트가 짧아집니다. 메일 실패 테스트에서는 `mailer.sendWelcome.mockRejectedValue(new Error(\'메일 서버 다운\'))` 로 바꾼 뒤 `resolves` 를 확인하세요.'
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 중복 검사 누락
- 가입 시각에 new Date() → 고정 시계의 값과 정확히 같은지 확인
- 메일 실패 시 가입도 실패 → 메일 가짜 함수가 reject 할 때 resolves 확인
- 정리 전 주소로 메일 · 정리 전 이메일로 저장 → 공백 · 대문자가 섞인 이메일로 가입`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/signup-service.test.ts
import { test, expect, vi } from 'vitest'
import { createSignupService, type User } from './signup-service'

const NOW = new Date('2030-01-01T00:00:00Z')

function createFakeRepo(initial: User[] = []) {
  const users = [...initial]
  return {
    async findByEmail(email: string) {
      return users.find((u) => u.email === email) ?? null
    },
    async save(data: Omit<User, 'id'>) {
      const user = { id: users.length + 1, ...data }
      users.push(user)
      return user
    },
  }
}

function setup(existing: User[] = []) {
  const repo = createFakeRepo(existing)
  const mailer = { sendWelcome: vi.fn().mockResolvedValue(undefined) }
  const clock = { now: () => NOW }
  return { repo, mailer, service: createSignupService({ repo, mailer, clock }) }
}

test('정리된 이메일 · 이름 · 현재 시각으로 저장한다', async () => {
  const { repo, service } = setup()

  await service.signup(' Kim@Example.com ', '김')

  expect(await repo.findByEmail('kim@example.com')).toEqual({ id: 1, email: 'kim@example.com', name: '김', createdAt: NOW })
})

test('정리된 이메일로 환영 메일을 보낸다', async () => {
  const { mailer, service } = setup()

  await service.signup(' Kim@Example.com ', '김')

  expect(mailer.sendWelcome).toHaveBeenCalledWith('kim@example.com')
})

test('이미 있는 이메일은 거부한다', async () => {
  const { service } = setup([{ id: 1, email: 'kim@example.com', name: '김', createdAt: NOW }])

  await expect(service.signup('kim@example.com', '김2')).rejects.toThrow('이미 가입된')
})

test('메일 발송이 실패해도 가입은 성공한다', async () => {
  const { mailer, service } = setup()
  mailer.sendWelcome.mockRejectedValue(new Error('메일 서버 다운'))

  await expect(service.signup('kim@example.com', '김')).resolves.toMatchObject({ email: 'kim@example.com' })
})
`
    }
  ]
}
