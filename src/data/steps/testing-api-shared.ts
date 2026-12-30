/**
 * 묶음 3 (API 테스트) 에서 같이 쓰는 Fastify 앱 · 서비스 파일.
 */
import type { FileTemplate } from '@/types/curriculum'
import { vitestLocalPractice } from './testing-shared'

export const API_POST_SERVICE = `export interface Post {
  id: number
  title: string
  authorId: number
}

export interface PostService {
  list(): Promise<Post[]>
  get(id: number): Promise<Post | null>
  create(input: { title: string; authorId: number }): Promise<Post>
  remove(id: number): Promise<void>
}

/** 메모리 배열에 저장하는 서비스 (실제 서비스는 Prisma 로 DB 에 저장) */
export function createMemoryPostService(initial: Post[] = []): PostService {
  const posts = [...initial]
  let nextId = posts.length + 1
  return {
    async list() {
      return [...posts]
    },
    async get(id) {
      return posts.find((p) => p.id === id) ?? null
    },
    async create(input) {
      const post = { id: nextId++, ...input }
      posts.push(post)
      return post
    },
    async remove(id) {
      const index = posts.findIndex((p) => p.id === id)
      if (index >= 0) posts.splice(index, 1)
    },
  }
}
`

export const API_APP = `import Fastify from 'fastify'
import type { PostService } from './post-service'

export interface AppDeps {
  postService: PostService
  /** 토큰을 확인해 사용자 id 를 돌려준다. 잘못된 토큰이면 null */
  verifyToken(token: string): { userId: number } | null
}

/** 서버를 띄우지 않고 앱만 만든다 (listen 은 server.ts 에서) */
export function buildApp(deps: AppDeps) {
  const app = Fastify()

  app.get('/health', async () => ({ ok: true }))

  app.get('/posts', async () => deps.postService.list())

  app.get<{ Params: { id: string } }>('/posts/:id', async (request, reply) => {
    const post = await deps.postService.get(Number(request.params.id))
    if (!post) {
      return reply.code(404).send({ message: '글을 찾을 수 없습니다.' })
    }
    return post
  })

  app.post<{ Body: { title: string; authorId: number } }>(
    '/posts',
    {
      schema: {
        body: {
          type: 'object',
          required: ['title', 'authorId'],
          properties: {
            title: { type: 'string', minLength: 1, maxLength: 100 },
            authorId: { type: 'integer' },
          },
        },
      },
    },
    async (request, reply) => {
      const post = await deps.postService.create(request.body)
      return reply.code(201).send(post)
    }
  )

  // 글 삭제: 로그인(401) + 작성자 본인(403) 만
  app.delete<{ Params: { id: string } }>('/posts/:id', async (request, reply) => {
    const token = request.headers.authorization?.replace(/^Bearer /, '')
    const user = token ? deps.verifyToken(token) : null
    if (!user) {
      return reply.code(401).send({ message: '로그인이 필요합니다.' })
    }
    const post = await deps.postService.get(Number(request.params.id))
    if (!post) {
      return reply.code(404).send({ message: '글을 찾을 수 없습니다.' })
    }
    if (post.authorId !== user.userId) {
      return reply.code(403).send({ message: '작성자만 삭제할 수 있습니다.' })
    }
    await deps.postService.remove(post.id)
    return reply.code(204).send()
  })

  return app
}
`

/** 묶음 3 스텝의 읽기 전용 파일 (app.ts · post-service.ts) */
export const API_READONLY_FILES: FileTemplate[] = [
  { name: 'app.ts', path: 'src/app.ts', language: 'typescript', readonly: true, content: API_APP },
  { name: 'post-service.ts', path: 'src/post-service.ts', language: 'typescript', readonly: true, content: API_POST_SERVICE }
]

/** 묶음 3 로컬 실습 안내 */
export const API_LOCAL_PRACTICE = vitestLocalPractice(
  ['src/app.ts', 'src/post-service.ts', 'src/app.test.ts'],
  `### 이 앱에서 채점하지 않는 이유

Fastify 는 브라우저에서 실행되지 않아서, 이 묶음은 **코드 모양만 검사**합니다. 테스트가 실제로 통과하는지는 위 명령으로 내 컴퓨터에서 꼭 확인하세요.`,
  'npm install fastify\nnpm install -D vitest typescript'
)
