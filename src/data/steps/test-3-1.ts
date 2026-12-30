import type { CurriculumStep } from '@/types/curriculum'
import { API_LOCAL_PRACTICE, API_READONLY_FILES } from './testing-api-shared'

export const test_3_1: CurriculumStep = {
  id: 'test-3-1',
  title: 'API · 서버 없이 요청 보내기 (buildApp · inject)',
  order: 1021,
  category: 'advanced',
  content: {
    mission:
      '`src/app.test.ts` 에서 `buildApp` 으로 앱을 만들고 `app.inject` 로 `GET /health` 와 `GET /posts` 요청을 보내 응답을 확인하세요. 테스트가 끝나면 `afterAll` 에서 앱을 닫습니다.',
    theory: `
      ## API 테스트

      **API 테스트는 HTTP 요청을 보내고 응답의 상태 코드 · 본문을 확인하는 테스트입니다.**
      라우트 · 입력 검증 · 서비스 호출이 함께 맞물려 동작하는지 확인합니다.

      ## app.inject

      **\`app.inject({ method, url })\` 는 서버를 띄우지 않고 Fastify 앱에 가짜 HTTP 요청을 보냅니다.**
      포트를 열지 않으므로 빠르고, 테스트끼리 포트가 겹칠 일이 없습니다.

      \`\`\`ts
      const res = await app.inject({ method: 'GET', url: '/health' })

      expect(res.statusCode).toBe(200)
      expect(res.json()).toEqual({ ok: true })
      \`\`\`

      | 응답 속성 | 뜻 |
      |---|---|
      | \`res.statusCode\` | 상태 코드 (200, 404 ...) |
      | \`res.json()\` | 본문을 JSON 으로 읽은 값 |
      | \`res.body\` | 본문 문자열 |
      | \`res.headers\` | 응답 헤더 |

      ## buildApp 과 listen 을 나누는 이유

      백엔드 코어에서는 \`server.ts\` 한 파일에서 앱을 만들고 바로 \`listen\` 했습니다.
      그러면 테스트에서 앱을 가져오는 순간 서버가 떠 버립니다.

      **앱을 만드는 함수(\`buildApp\`)와 서버를 띄우는 코드(\`listen\`)를 나누면** 테스트는 \`buildApp\` 만 불러 씁니다.

      \`\`\`ts
      // server.ts — 실제 실행용
      const app = buildApp({ postService, verifyToken })
      app.listen({ port: 3000 })
      \`\`\`

      \`buildApp\` 이 의존성(\`postService\` · \`verifyToken\`)을 인자로 받기 때문에, 테스트에서는 메모리 서비스를 넣습니다.

      ## 앱 닫기

      Fastify 앱은 플러그인 · DB 연결 같은 자원을 가질 수 있습니다.
      **\`afterAll\` 에서 \`app.close()\`** 를 불러 정리합니다. 정리하지 않으면 테스트가 끝나지 않고 멈춰 있을 수 있습니다.

      ## 채점 방식

      Fastify 는 브라우저에서 실행되지 않아서, 이 묶음은 **코드 모양을 검사**합니다.
      아래 "내 컴퓨터에서 직접 해보기" 로 실제로 통과하는지 확인하세요.
    `,
    objectives: [
      'app.inject 로 서버 없이 요청 보내기',
      'statusCode 와 json() 으로 응답 확인하기',
      'buildApp 과 listen 을 나누는 이유 설명하기',
      'afterAll 에서 app.close() 로 정리하기'
    ],
    exercise: `
1. \`createMemoryPostService([...])\` 로 글 하나가 있는 서비스를 만들고 \`buildApp\` 에 넣으세요. (\`verifyToken\` 은 \`() => null\` 이면 됩니다)
2. \`GET /health\` 가 200 과 \`{ ok: true }\` 를 돌려주는지 확인하세요.
3. \`GET /posts\` 가 200 과 글 목록을 돌려주는지 확인하세요.
4. \`afterAll\` 에서 \`app.close()\` 를 부르세요.
    `.trim(),
    expectedOutput: 'inject 로 GET 요청 → 200 확인, afterAll 에서 app.close()',
    localPractice: API_LOCAL_PRACTICE,
    localPracticeKind: 'node'
  },
  initialFiles: [
    ...API_READONLY_FILES,
    {
      name: 'app.test.ts',
      path: 'src/app.test.ts',
      language: 'typescript',
      content: `import { test, expect, afterAll } from 'vitest'
import { buildApp } from './app'
import { createMemoryPostService } from './post-service'

// TODO: 글 하나가 있는 메모리 서비스로 앱을 만드세요.

// TODO: afterAll 에서 앱을 닫으세요.

// TODO: GET /health, GET /posts 를 inject 로 보내고 상태 코드 · 본문을 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      { type: 'regex', target: 'src/app.test.ts', pattern: /buildApp\s*\(/, message: 'buildApp(...) 으로 테스트용 앱을 만드세요.' },
      {
        type: 'regex',
        target: 'src/app.test.ts',
        pattern: /\.inject\s*\(\s*\{[^}]*method\s*:\s*['"]GET['"]/,
        message: "app.inject({ method: 'GET', url: ... }) 로 요청을 보내세요."
      },
      { type: 'regex', target: 'src/app.test.ts', pattern: /afterAll\s*\([\s\S]*?\.close\s*\(/, message: 'afterAll 에서 app.close() 로 앱을 닫으세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /statusCode\)\.(?:toBe|toEqual|toStrictEqual)\(\s*200\s*\)/, message: 'expect(res.statusCode).toBe(200) 으로 상태 코드를 확인하세요.' },
      { type: 'regex', target: 'src/app.test.ts', pattern: /\.json\(\)/, message: 'res.json() 으로 응답 본문도 확인하세요.' }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: "`const res = await app.inject({ method: 'GET', url: '/health' })` 로 보낸 뒤 `res.statusCode` 와 `res.json()` 을 확인합니다."
    },
    {
      level: 2,
      content: '앱은 파일 맨 위에서 한 번 만들고 모든 테스트가 같이 씁니다. 이 앱은 요청마다 상태를 바꾸지 않는 GET 만 보내므로 공유해도 됩니다. 글을 추가 · 삭제하는 테스트는 다음 스텝처럼 테스트마다 새 앱을 만드는 편이 안전합니다.'
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/app.test.ts
import { test, expect, afterAll } from 'vitest'
import { buildApp } from './app'
import { createMemoryPostService } from './post-service'

const app = buildApp({
  postService: createMemoryPostService([{ id: 1, title: '첫 글', authorId: 1 }]),
  verifyToken: () => null,
})

afterAll(async () => {
  await app.close()
})

test('GET /health 는 200 과 ok 를 돌려준다', async () => {
  const res = await app.inject({ method: 'GET', url: '/health' })

  expect(res.statusCode).toBe(200)
  expect(res.json()).toEqual({ ok: true })
})

test('GET /posts 는 글 목록을 돌려준다', async () => {
  const res = await app.inject({ method: 'GET', url: '/posts' })

  expect(res.statusCode).toBe(200)
  expect(res.json()).toEqual([{ id: 1, title: '첫 글', authorId: 1 }])
})
`
    }
  ]
}
