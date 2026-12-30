import type { CurriculumStep } from '@/types/curriculum'
import { DB_READONLY_FILES, dbLocalPractice } from './testing-db-shared'

const APP = `import Fastify from 'fastify'
import { prisma } from './lib/prisma'

export function buildApp() {
  const app = Fastify()

  // 사용자의 글 작성: 없는 사용자면 404
  app.post<{ Params: { id: string }; Body: { title: string } }>(
    '/users/:id/posts',
    {
      schema: {
        body: {
          type: 'object',
          required: ['title'],
          properties: { title: { type: 'string', minLength: 1, maxLength: 100 } },
        },
      },
    },
    async (request, reply) => {
      const userId = Number(request.params.id)
      const user = await prisma.user.findUnique({ where: { id: userId } })
      if (!user) {
        return reply.code(404).send({ message: '사용자를 찾을 수 없습니다.' })
      }
      const post = await prisma.post.create({ data: { title: request.body.title, authorId: userId } })
      return reply.code(201).send(post)
    }
  )

  return app
}
`

export const test_4_final: CurriculumStep = {
  id: 'test-4-final',
  title: 'DB · 종합: API 와 DB 를 함께 테스트',
  order: 1035,
  category: 'advanced',
  content: {
    mission:
      '`src/app.test.ts` 에서 `app.inject` 로 `POST /users/:id/posts` 를 보내고, **응답과 DB 상태를 함께** 확인하세요. 성공(201 + DB 에 1건), 없는 사용자(404 + DB 에 0건), 잘못된 본문(400 + DB 에 0건)을 모두 다룹니다.',
    theory: `
      ## 통합 테스트

      **통합 테스트는 라우트 · 검증 · 서비스 · DB 를 진짜로 연결한 채 확인하는 테스트입니다.**
      묶음 3 에서는 서비스를 가짜로 바꿨지만, 이번에는 \`buildApp()\` 이 진짜 \`prisma\` 로 \`study_test\` 에 저장합니다.

      ## 응답만 보면 놓치는 것

      응답이 201 이어도 **DB 에 저장되지 않았거나 두 번 저장됐다면** 버그입니다.
      응답이 404 여도 **글이 이미 저장된 뒤였다면** 버그입니다.

      그래서 요청 뒤에 **DB 를 직접 읽어** 확인합니다.

      \`\`\`ts
      const res = await app.inject({ method: 'POST', url: \`/users/\${user.id}/posts\`, payload: { title: '새 글' } })

      expect(res.statusCode).toBe(201)
      const posts = await prisma.post.findMany({ where: { authorId: user.id } })
      expect(posts).toHaveLength(1)
      expect(posts[0].title).toBe('새 글')
      \`\`\`

      ## 실패 경우는 "아무것도 안 바뀜" 확인

      \`\`\`ts
      expect(res.statusCode).toBe(404)
      expect(await prisma.post.count()).toBe(0)
      \`\`\`

      ## 지금까지 배운 것을 모두 씁니다

      | 할 일 | 배운 곳 |
      |---|---|
      | 테스트 DB 연결 · 파일 차례로 실행 | 4-1 |
      | \`beforeEach\` 에서 자식 → 부모 순서로 비우기 | 4-2 |
      | 팩토리로 사용자 만들기 (선택) | 4-3 |
      | \`app.inject\` · \`afterAll\` 에서 \`app.close()\` | 3-1 |
      | 201 · 400 · 404 | 3-2 |

      ## 정리 순서

      \`afterAll\` 에서 \`app.close()\` 와 \`prisma.$disconnect()\` 를 둘 다 부릅니다.

      ## 단위 · 통합 · API 테스트를 어떻게 나눌까

      통합 테스트는 느리고 준비가 많습니다. **계산 · 규칙은 단위 테스트로 촘촘하게, DB · HTTP 가 엮인 흐름은 통합 테스트로 굵직하게** 확인하는 것이 보통입니다.
      이 비율은 다음 묶음(테스트 전략)에서 다룹니다.
    `,
    objectives: [
      '진짜 DB 에 연결한 API 통합 테스트 작성하기',
      '응답과 DB 상태를 함께 확인하기',
      '실패 응답 뒤에 DB 가 바뀌지 않았는지 확인하기'
    ],
    exercise: `
1. \`beforeEach\` 에서 테이블을 비우고 사용자 1명을 만드세요. \`afterAll\` 에서 앱과 prisma 를 닫으세요.
2. \`POST /users/:id/posts\` 가 201 을 돌려주고, DB 에 그 사용자의 글이 정확히 1건 저장되는지 확인하세요.
3. 없는 사용자에게 쓰면 404 이고 DB 에 글이 0건인지 확인하세요.
4. \`title\` 이 빈 문자열이면 400 이고 DB 에 글이 0건인지 확인하세요.
    `.trim(),
    expectedOutput: 'inject 응답 + prisma 로 DB 상태를 함께 확인 (201 · 404 · 400)',
    localPractice: dbLocalPractice(['src/app.ts', 'src/app.test.ts'], '이 스텝은 Fastify 도 필요합니다: `npm install fastify`')
  },
  initialFiles: [
    ...DB_READONLY_FILES,
    { name: 'app.ts', path: 'src/app.ts', language: 'typescript', readonly: true, content: APP },
    {
      name: 'app.test.ts',
      path: 'src/app.test.ts',
      language: 'typescript',
      content: `import { test, expect, beforeEach, afterAll } from 'vitest'
import { prisma } from './lib/prisma'
import { buildApp } from './app'

// TODO: 앱을 만들고, 테스트마다 테이블을 비운 뒤 사용자 1명을 만드세요.

// TODO: 끝나면 앱과 prisma 연결을 닫으세요.

// TODO: 성공 · 없는 사용자 · 잘못된 본문에서 응답과 DB 상태를 함께 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      { type: 'regex', target: 'src/app.test.ts', pattern: /app\.inject\(/, message: 'app.inject(...) 로 요청을 보내세요.' },
      {
        type: 'regex',
        target: 'src/app.test.ts',
        pattern: /prisma\.\w+\.(findMany|count|findUnique|findFirst|findUniqueOrThrow|findFirstOrThrow)\(/,
        message: '요청 뒤에 prisma 로 DB 를 직접 읽어(findMany · count) 저장 상태를 확인하세요.'
      },
      { type: 'regex', target: 'src/app.test.ts', pattern: /(?:toBe|toEqual|toStrictEqual)\(\s*201\s*\)/, message: '성공은 201 인지 확인하세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /(?:toBe|toEqual|toStrictEqual)\(\s*404\s*\)/, message: '없는 사용자는 404 인지 확인하세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /(?:toBe|toEqual|toStrictEqual)\(\s*400\s*\)/, message: '잘못된 본문은 400 인지 확인하세요.' },
      {
        type: 'regex',
        target: 'src/app.test.ts',
        pattern: /beforeEach\s*\([\s\S]*?prisma\.post\.deleteMany\([\s\S]*?prisma\.user\.deleteMany\(/,
        message: 'beforeEach 에서 post 를 user 보다 먼저 지워 테이블을 비우세요.'
      },
      { type: 'regex', target: 'src/app.test.ts', pattern: /afterAll\s*\([\s\S]*?\.close\s*\(/, message: 'afterAll 에서 app.close() 를 부르세요.' }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: '요청을 보낸 뒤 `await prisma.post.findMany({ where: { authorId: user.id } })` 로 저장된 글을 읽고, 실패 경우에는 `await prisma.post.count()` 가 0 인지 확인하세요.'
    },
    {
      level: 2,
      content: '없는 사용자 id 는 `user.id + 1000` 처럼 만든 사용자와 겹치지 않는 값을 쓰세요. 앱은 파일 맨 위에서 한 번 만들고 `afterAll` 에서 닫으면 됩니다(데이터는 DB 에 있으므로 앱을 다시 만들 필요가 없습니다).'
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/app.test.ts
import { test, expect, beforeEach, afterAll } from 'vitest'
import type { User } from '@prisma/client'
import { prisma } from './lib/prisma'
import { buildApp } from './app'

const app = buildApp()
let user: User

beforeEach(async () => {
  await prisma.order.deleteMany()
  await prisma.post.deleteMany()
  await prisma.product.deleteMany()
  await prisma.user.deleteMany()
  user = await prisma.user.create({ data: { email: 'kim@test.com', name: '김' } })
})

afterAll(async () => {
  await app.close()
  await prisma.$disconnect()
})

test('글을 쓰면 201 이고 DB 에 1건 저장된다', async () => {
  const res = await app.inject({ method: 'POST', url: \`/users/\${user.id}/posts\`, payload: { title: '새 글' } })

  expect(res.statusCode).toBe(201)
  const posts = await prisma.post.findMany({ where: { authorId: user.id } })
  expect(posts).toHaveLength(1)
  expect(posts[0].title).toBe('새 글')
  expect(res.json().id).toBe(posts[0].id)
})

test('없는 사용자면 404 이고 아무것도 저장되지 않는다', async () => {
  const res = await app.inject({ method: 'POST', url: \`/users/\${user.id + 1000}/posts\`, payload: { title: '새 글' } })

  expect(res.statusCode).toBe(404)
  expect(await prisma.post.count()).toBe(0)
})

test('제목이 비어 있으면 400 이고 아무것도 저장되지 않는다', async () => {
  const res = await app.inject({ method: 'POST', url: \`/users/\${user.id}/posts\`, payload: { title: '' } })

  expect(res.statusCode).toBe(400)
  expect(await prisma.post.count()).toBe(0)
})
`
    }
  ]
}
