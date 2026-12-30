import type { CurriculumStep } from '@/types/curriculum'
import { API_LOCAL_PRACTICE, API_READONLY_FILES } from './testing-api-shared'

export const test_3_4: CurriculumStep = {
  id: 'test-3-4',
  title: 'API · 서비스를 가짜로 바꿔 라우트만 테스트',
  order: 1024,
  category: 'advanced',
  content: {
    mission:
      '`src/app.test.ts` 에서 `postService` 를 `vi.fn()` 으로 만든 가짜로 넣고, 라우트가 서비스에 **올바른 인자를 넘기는지**, 서비스가 실패하면 **500** 을 돌려주는지 확인하세요.',
    theory: `
      ## 두 가지 API 테스트

      | 방식 | 넣는 서비스 | 확인하는 것 |
      |---|---|---|
      | 앞 스텝 | 메모리 서비스 (페이크) | 요청 → 응답 → 다시 조회한 결과 |
      | 이번 스텝 | \`vi.fn()\` 으로 만든 서비스 (목) | **라우트가 서비스를 어떻게 불렀는지**, 서비스 실패 시 응답 |

      목은 라우트 계층만 떼어서 확인합니다. 서비스가 DB 를 쓰더라도 이 테스트는 DB 없이 돕니다.

      ## 가짜 서비스 만들기

      \`\`\`ts
      const postService = {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn().mockResolvedValue({ id: 10, title: '새 글', authorId: 1 }),
        remove: vi.fn(),
      }
      const app = buildApp({ postService, verifyToken: () => null })
      \`\`\`

      ## 인자 확인

      \`\`\`ts
      expect(postService.create).toHaveBeenCalledWith({ title: '새 글', authorId: 1 })
      \`\`\`

      URL 의 \`/posts/7\` 은 문자열 \`'7'\` 로 들어옵니다. 라우트가 \`Number(...)\` 로 바꿔서 넘기는지도 \`toHaveBeenCalledWith(7)\` 로 확인할 수 있습니다.

      ## 서비스 실패 → 500

      **진짜 DB 로는 일부러 만들기 어려운 실패를 \`mockRejectedValue\` 로 만듭니다.**

      \`\`\`ts
      postService.list.mockRejectedValue(new Error('DB 연결 끊김'))
      const res = await app.inject({ method: 'GET', url: '/posts' })
      expect(res.statusCode).toBe(500)
      \`\`\`

      핸들러가 던진 에러는 Fastify 가 500 으로 바꿔 돌려줍니다.

      ## 불리면 안 되는 경우

      남의 글 삭제(403)에서는 \`remove\` 가 **불리지 않아야** 합니다. \`expect(postService.remove).not.toHaveBeenCalled()\`.
    `,
    objectives: [
      'vi.fn() 으로 만든 서비스를 buildApp 에 주입하기',
      '라우트가 서비스에 넘긴 인자를 toHaveBeenCalledWith 로 확인하기',
      'mockRejectedValue 로 서비스 실패 → 500 을 만들기',
      '거부된 요청에서 서비스가 불리지 않았는지 확인하기'
    ],
    exercise: `
1. \`list\` · \`get\` · \`create\` · \`remove\` 를 모두 \`vi.fn()\` 으로 가진 \`postService\` 를 \`beforeEach\` 에서 만들고 \`buildApp({ postService, ... })\` 에 넣으세요.
2. \`POST /posts\` 가 본문 그대로 \`create\` 를 부르는지 확인하세요.
3. \`GET /posts/7\` 이 \`get(7)\` (숫자) 로 부르는지 확인하세요.
4. \`list\` 가 실패하면 \`GET /posts\` 가 500 인지 확인하세요.
5. 남의 글 삭제(403)에서는 \`remove\` 가 불리지 않는지 확인하세요.
    `.trim(),
    expectedOutput: '서비스 호출 인자 확인 + 서비스 실패 → 500 + 403 에서 remove 미호출',
    localPractice: API_LOCAL_PRACTICE,
    localPracticeKind: 'node'
  },
  initialFiles: [
    ...API_READONLY_FILES,
    {
      name: 'app.test.ts',
      path: 'src/app.test.ts',
      language: 'typescript',
      content: `import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import { buildApp } from './app'

// TODO: list · get · create · remove 가 모두 가짜 함수인 postService 를 만들어 앱에 넣으세요.

// TODO: 라우트가 서비스에 넘긴 인자를 확인하세요.

// TODO: 서비스가 실패하면 500, 403 에서는 remove 가 불리지 않는지 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      { type: 'regex', target: 'src/app.test.ts', pattern: /buildApp\s*\(\s*(?:\{[\s\S]*?(?:\b\w*[sS]ervice\s*[:,}]|\.\.\.)|[A-Za-z_$][\w.$]*\s*[,()])/, message: 'buildApp({ postService, ... }) 처럼 가짜 서비스를 넣으세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /vi\.fn\(/, message: '서비스 메서드를 vi.fn() 으로 만드세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /toHaveBeenCalledWith\(/, message: 'toHaveBeenCalledWith 로 서비스에 넘긴 인자를 확인하세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /mockRejectedValue(Once)?\(/, message: 'mockRejectedValue 로 서비스 실패를 만들어 보세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /(?:toBe|toEqual|toStrictEqual)\(\s*500\s*\)/, message: '서비스가 실패하면 500 인지 확인하세요.' }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: '`postService` 를 `let` 으로 선언하고 `beforeEach` 에서 새로 만들면, 테스트마다 `postService.create.mockResolvedValue(...)` 처럼 필요한 동작만 정할 수 있습니다.'
    },
    {
      level: 2,
      content: "403 을 만들려면 `get` 이 다른 사람의 글을 돌려주게 하세요: `postService.get.mockResolvedValue({ id: 1, title: 't', authorId: 2 })` + `verifyToken: () => ({ userId: 1 })`."
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/app.test.ts
import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import { buildApp } from './app'

function createPostServiceMock() {
  return {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    remove: vi.fn(),
  }
}

let postService: ReturnType<typeof createPostServiceMock>
let app: ReturnType<typeof buildApp>

beforeEach(() => {
  postService = createPostServiceMock()
  app = buildApp({ postService: postService, verifyToken: () => ({ userId: 1 }) })
})

afterEach(async () => {
  await app.close()
})

test('POST /posts 는 본문 그대로 create 를 부른다', async () => {
  postService.create.mockResolvedValue({ id: 10, title: '새 글', authorId: 1 })

  const res = await app.inject({ method: 'POST', url: '/posts', payload: { title: '새 글', authorId: 1 } })

  expect(res.statusCode).toBe(201)
  expect(postService.create).toHaveBeenCalledWith({ title: '새 글', authorId: 1 })
})

test('GET /posts/7 은 숫자 7 로 get 을 부른다', async () => {
  postService.get.mockResolvedValue({ id: 7, title: 't', authorId: 1 })

  await app.inject({ method: 'GET', url: '/posts/7' })

  expect(postService.get).toHaveBeenCalledWith(7)
})

test('서비스가 실패하면 500', async () => {
  postService.list.mockRejectedValue(new Error('DB 연결 끊김'))

  const res = await app.inject({ method: 'GET', url: '/posts' })

  expect(res.statusCode).toBe(500)
})

test('남의 글이면 403 이고 remove 는 불리지 않는다', async () => {
  postService.get.mockResolvedValue({ id: 1, title: 't', authorId: 2 })

  const res = await app.inject({ method: 'DELETE', url: '/posts/1', headers: { authorization: 'Bearer any' } })

  expect(res.statusCode).toBe(403)
  expect(postService.remove).not.toHaveBeenCalled()
})
`
    }
  ]
}
