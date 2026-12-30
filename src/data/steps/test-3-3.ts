import type { CurriculumStep } from '@/types/curriculum'
import { API_LOCAL_PRACTICE, API_READONLY_FILES } from './testing-api-shared'

export const test_3_3: CurriculumStep = {
  id: 'test-3-3',
  title: 'API · 인증과 권한 (401 · 403)',
  order: 1023,
  category: 'advanced',
  content: {
    mission:
      '`src/app.test.ts` 에 `DELETE /posts/:id` 의 테스트를 작성하세요. 토큰 없음(401), 다른 사람의 글(403), 작성자 본인(204 + 실제 삭제)을 모두 확인합니다.',
    theory: `
      ## 헤더 보내기

      **\`inject\` 의 \`headers\` 에 넣은 값이 요청 헤더가 됩니다.**

      \`\`\`ts
      await app.inject({
        method: 'DELETE',
        url: '/posts/1',
        headers: { authorization: 'Bearer token-kim' },
      })
      \`\`\`

      ## 401 과 403

      | 코드 | 뜻 | 이 앱에서 |
      |---|---|---|
      | **401** Unauthorized | **누구인지 모름** (로그인 안 함 · 토큰이 틀림) | 토큰이 없거나 \`verifyToken\` 이 \`null\` |
      | **403** Forbidden | **누구인지는 알지만 권한이 없음** | 작성자가 아닌 사용자 |

      ## 테스트용 토큰

      \`buildApp\` 이 \`verifyToken\` 을 인자로 받으므로 테스트에서는 간단한 표를 씁니다. 진짜 JWT 를 만들 필요가 없습니다.

      \`\`\`ts
      const tokens: Record<string, number> = { 'token-kim': 1, 'token-lee': 2 }
      const verifyToken = (token: string) => (token in tokens ? { userId: tokens[token] } : null)
      \`\`\`

      ## 권한 테스트에서 꼭 확인할 것

      403 을 돌려줬어도 **실제로 지워졌다면** 큰 버그입니다. 거부된 요청 뒤에는 \`GET\` 으로 글이 **남아 있는지** 확인합니다.
      성공(204) 뒤에는 \`GET\` 이 404 인지, 즉 **실제로 지워졌는지** 확인합니다.

      ## 빠뜨리기 쉬운 경우

      - 헤더가 아예 없음 → 401
      - 헤더는 있는데 토큰이 틀림 → 401
      - 토큰은 맞는데 남의 글 → 403
    `,
    objectives: [
      'headers 로 authorization 헤더 보내기',
      '401 과 403 의 차이 설명하기',
      '테스트용 verifyToken 을 주입하기',
      '거부된 요청 뒤에 데이터가 그대로인지 확인하기'
    ],
    exercise: `
1. \`'token-kim'\` → 1번, \`'token-lee'\` → 2번 사용자인 \`verifyToken\` 을 만들고, 1번 사용자가 쓴 글 하나로 앱을 만드세요.
2. 헤더 없이 삭제하면 401, 틀린 토큰이면 401 인지 확인하세요.
3. lee 가 삭제하면 403 이고 글이 남아 있는지 확인하세요.
4. kim 이 삭제하면 204 이고, 다시 조회하면 404 인지 확인하세요.
    `.trim(),
    expectedOutput: '헤더 없음 · 틀린 토큰 → 401, 남의 글 → 403, 본인 → 204',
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

// TODO: 'token-kim' → 1번, 'token-lee' → 2번 사용자인 verifyToken 을 만드세요.

// TODO: 1번 사용자가 쓴 글 하나로 beforeEach 에서 앱을 만들고, afterEach 에서 닫으세요.

// TODO: 로그인 안 함 · 남의 글 · 본인 글 삭제를 각각 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      { type: 'regex', target: 'src/app.test.ts', pattern: /\bauthorization\b['"]?\s*\]?\s*[:,}]/i, message: "headers: { authorization: 'Bearer ...' } 로 토큰을 보내세요." },
      { type: 'regex', target: 'src/app.test.ts', pattern: /(?:toBe|toEqual|toStrictEqual)\(\s*401\s*\)/, message: '로그인하지 않은 요청은 401 인지 확인하세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /(?:toBe|toEqual|toStrictEqual)\(\s*403\s*\)/, message: '남의 글 삭제는 403 인지 확인하세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /(?:toBe|toEqual|toStrictEqual)\(\s*204\s*\)/, message: '작성자 본인의 삭제는 204 인지 확인하세요.' }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: "`headers: { authorization: 'Bearer token-lee' }` 처럼 보냅니다. 403 테스트 뒤에는 `GET /posts/1` 이 200 인지, 204 테스트 뒤에는 404 인지 확인하세요."
    },
    {
      level: 2,
      content: '틀린 토큰은 `verifyToken` 이 `null` 을 돌려주는 경우입니다. 표에 없는 문자열(예: `Bearer wrong`)을 보내세요.'
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/app.test.ts
import { test, expect, beforeEach, afterEach } from 'vitest'
import { buildApp } from './app'
import { createMemoryPostService } from './post-service'

const tokens: Record<string, number> = { 'token-kim': 1, 'token-lee': 2 }
const verifyToken = (token: string) => (token in tokens ? { userId: tokens[token] } : null)

let app: ReturnType<typeof buildApp>

beforeEach(() => {
  app = buildApp({
    postService: createMemoryPostService([{ id: 1, title: 'kim 의 글', authorId: 1 }]),
    verifyToken,
  })
})

afterEach(async () => {
  await app.close()
})

test('토큰이 없으면 401', async () => {
  const res = await app.inject({ method: 'DELETE', url: '/posts/1' })
  expect(res.statusCode).toBe(401)
})

test('틀린 토큰이면 401', async () => {
  const res = await app.inject({ method: 'DELETE', url: '/posts/1', headers: { authorization: 'Bearer wrong' } })
  expect(res.statusCode).toBe(401)
})

test('남의 글을 지우면 403 이고 글은 남아 있다', async () => {
  const res = await app.inject({ method: 'DELETE', url: '/posts/1', headers: { authorization: 'Bearer token-lee' } })
  expect(res.statusCode).toBe(403)

  const after = await app.inject({ method: 'GET', url: '/posts/1' })
  expect(after.statusCode).toBe(200)
})

test('작성자 본인은 204 로 지우고, 다시 조회하면 404', async () => {
  const res = await app.inject({ method: 'DELETE', url: '/posts/1', headers: { authorization: 'Bearer token-kim' } })
  expect(res.statusCode).toBe(204)

  const after = await app.inject({ method: 'GET', url: '/posts/1' })
  expect(after.statusCode).toBe(404)
})
`
    }
  ]
}
