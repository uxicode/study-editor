import type { CurriculumStep } from '@/types/curriculum'
import { API_LOCAL_PRACTICE, API_READONLY_FILES } from './testing-api-shared'

export const test_3_2: CurriculumStep = {
  id: 'test-3-2',
  title: 'API · 생성 · 검증 실패 · 없는 자원 (201 · 400 · 404)',
  order: 1022,
  category: 'advanced',
  content: {
    mission:
      '`src/app.test.ts` 에 `POST /posts` 와 `GET /posts/:id` 의 테스트를 작성하세요. 성공(201), 입력 검증 실패(400), 없는 글(404)을 모두 확인합니다.',
    theory: `
      ## 본문이 있는 요청

      **\`inject\` 에 \`payload\` 를 넣으면 JSON 본문으로 보냅니다.**

      \`\`\`ts
      const res = await app.inject({
        method: 'POST',
        url: '/posts',
        payload: { title: '새 글', authorId: 1 },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json()).toMatchObject({ title: '새 글', authorId: 1 })
      \`\`\`

      \`toMatchObject\` 는 **적어 둔 속성만** 비교합니다. 서버가 만든 \`id\` 처럼 미리 알기 어려운 값은 빼고 확인할 때 씁니다.

      ## 실패 경우가 더 중요하다

      성공 경우만 테스트하면 "잘못된 요청을 막는 코드" 가 없어져도 모릅니다. API 는 **실패 응답도 약속**입니다.

      | 경우 | 기대 상태 코드 | 이 앱에서 막는 곳 |
      |---|---|---|
      | 정상 생성 | 201 | 라우트 핸들러 |
      | \`title\` 이 빈 문자열 · 없음 | 400 | Fastify \`schema.body\` |
      | 없는 글 조회 | 404 | 핸들러의 \`if (!post)\` |

      ## 400 테스트는 경계값으로

      \`title\` 은 1~100자입니다. \`''\`(0자)와 101자를 보내면 둘 다 400 이어야 합니다.
      \`test.each\` 로 잘못된 본문 여러 개를 한 번에 확인할 수 있습니다.

      \`\`\`ts
      test.each([
        { title: '', authorId: 1 },
        { title: 'a'.repeat(101), authorId: 1 },
        { authorId: 1 },
      ])('잘못된 본문 %j 는 400', async (payload) => { ... })
      \`\`\`

      ## 만든 다음 다시 읽어 보기

      201 을 받았다고 끝이 아닙니다. **\`GET /posts/:id\` 로 다시 읽어서** 실제로 저장됐는지 확인하면 "응답만 하고 저장은 안 하는" 버그도 잡습니다.

      ## 테스트마다 새 앱

      글을 만드는 테스트는 서비스의 상태를 바꿉니다. \`beforeEach\` 에서 새 서비스 · 새 앱을 만들고 \`afterEach\` 에서 닫으면 테스트끼리 영향을 주지 않습니다.
    `,
    objectives: [
      'payload 로 JSON 본문을 보내기',
      '201 · 400 · 404 를 각각 확인하기',
      'toMatchObject 로 미리 모르는 값을 빼고 비교하기',
      '만든 자원을 다시 조회해 저장 여부 확인하기'
    ],
    exercise: `
1. \`beforeEach\` 에서 새 메모리 서비스와 앱을 만들고, \`afterEach\` 에서 닫으세요.
2. \`POST /posts\` 가 201 을 돌려주고, 돌려받은 \`id\` 로 \`GET /posts/:id\` 하면 같은 글이 나오는지 확인하세요.
3. \`title\` 이 빈 문자열이거나 101자이면 400 인지 확인하세요.
4. 없는 글을 조회하면 404 인지 확인하세요.
    `.trim(),
    expectedOutput: 'POST → 201, 잘못된 본문 → 400, 없는 글 → 404',
    localPractice: API_LOCAL_PRACTICE,
    localPracticeKind: 'node'
  },
  initialFiles: [
    ...API_READONLY_FILES,
    {
      name: 'app.test.ts',
      path: 'src/app.test.ts',
      language: 'typescript',
      content: `import { test, expect, beforeEach, afterEach } from 'vitest'
import { buildApp } from './app'
import { createMemoryPostService } from './post-service'

// TODO: beforeEach 에서 새 앱을 만들고 afterEach 에서 닫으세요.

// TODO: 글 생성 성공 → 다시 조회

// TODO: 잘못된 본문은 검증 실패

// TODO: 없는 글 조회
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      { type: 'regex', target: 'src/app.test.ts', pattern: /method\s*:\s*['"]POST['"]/, message: "method: 'POST' 요청으로 글을 만드세요." },
      { type: 'regex', target: 'src/app.test.ts', pattern: /(?:toBe|toEqual|toStrictEqual)\(\s*201\s*\)/, message: '생성 성공은 201 인지 확인하세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /(?:toBe|toEqual|toStrictEqual)\(\s*400\s*\)/, message: '잘못된 본문은 400 인지 확인하세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /(?:toBe|toEqual|toStrictEqual)\(\s*404\s*\)/, message: '없는 글은 404 인지 확인하세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /\.json\(\)/, message: 'res.json() 으로 응답 본문을 확인하세요.' }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: "`payload: { title: '새 글', authorId: 1 }` 로 보내고, 응답의 `res.json().id` 로 `GET /posts/${id}` 를 다시 보내세요."
    },
    {
      level: 2,
      content: '400 은 Fastify 가 `schema.body` 로 직접 돌려줍니다. 핸들러까지 가지도 않으므로 서비스에는 글이 생기지 않습니다. `GET /posts` 로 목록이 비어 있는지까지 확인해 보세요.'
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/app.test.ts
import { test, expect, beforeEach, afterEach } from 'vitest'
import { buildApp } from './app'
import { createMemoryPostService } from './post-service'

let app: ReturnType<typeof buildApp>

beforeEach(() => {
  app = buildApp({ postService: createMemoryPostService(), verifyToken: () => null })
})

afterEach(async () => {
  await app.close()
})

test('POST /posts 는 201 로 글을 만들고, 다시 조회할 수 있다', async () => {
  const created = await app.inject({
    method: 'POST',
    url: '/posts',
    payload: { title: '새 글', authorId: 1 },
  })
  expect(created.statusCode).toBe(201)
  const { id } = created.json()

  const res = await app.inject({ method: 'GET', url: \`/posts/\${id}\` })
  expect(res.statusCode).toBe(200)
  expect(res.json()).toEqual({ id, title: '새 글', authorId: 1 })
})

test.each([
  { title: '', authorId: 1 },
  { title: 'a'.repeat(101), authorId: 1 },
  { authorId: 1 },
])('잘못된 본문 %j 는 400', async (payload) => {
  const res = await app.inject({ method: 'POST', url: '/posts', payload })

  expect(res.statusCode).toBe(400)
})

test('없는 글은 404', async () => {
  const res = await app.inject({ method: 'GET', url: '/posts/999' })

  expect(res.statusCode).toBe(404)
  expect(res.json()).toEqual({ message: '글을 찾을 수 없습니다.' })
})
`
    }
  ]
}
