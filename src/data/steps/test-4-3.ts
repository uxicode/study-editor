import type { CurriculumStep } from '@/types/curriculum'
import { DB_READONLY_FILES, dbLocalPractice } from './testing-db-shared'

const FEED = `import { prisma } from './lib/prisma'

/** 공개된 글만, 최신순으로, 작성자 이름과 함께 */
export function listPublishedPosts() {
  return prisma.post.findMany({
    where: { published: true },
    orderBy: { createdAt: 'desc' },
    include: { author: { select: { name: true } } },
  })
}
`

export const test_4_3: CurriculumStep = {
  id: 'test-4-3',
  title: 'DB · 테스트 데이터 팩토리',
  order: 1033,
  category: 'advanced',
  content: {
    mission:
      '`src/test/factories.ts` 에 사용자 · 글을 만드는 팩토리를 만들고, `src/feed.test.ts` 에서 팩토리로 데이터를 준비해 `listPublishedPosts` 를 테스트하세요.',
    theory: `
      ## 준비 코드가 길어지는 문제

      글 하나를 만들려면 사용자가 필요하고, 사용자에는 \`email\` · \`name\` 이 필수입니다.
      테스트마다 이것을 다 적으면 **정작 이 테스트에서 중요한 값(\`published\`, \`createdAt\`)이 묻힙니다.**

      ## 팩토리

      **팩토리는 기본값으로 데이터를 만들고, 테스트가 원하는 값만 덮어쓰게 해 주는 함수입니다.**

      \`\`\`ts
      let seq = 0

      export const userFactory = {
        create(overrides: Partial<Prisma.UserCreateInput> = {}) {
          seq++
          return prisma.user.create({
            data: { email: \`user\${seq}@test.com\`, name: \`사용자\${seq}\`, ...overrides },
          })
        },
      }
      \`\`\`

      - **\`...overrides\`** 가 기본값 뒤에 있어서, 넘긴 값이 기본값을 덮어씁니다.
      - **\`seq\`** 로 이메일을 매번 다르게 만들어 \`@unique\` 충돌을 피합니다.

      \`\`\`ts
      await userFactory.create()                    // 아무 사용자
      await userFactory.create({ name: '김' })      // 이름만 지정
      \`\`\`

      ## 관계가 있는 팩토리

      글 팩토리는 작성자를 받지 않으면 **직접 만듭니다.**

      \`\`\`ts
      export const postFactory = {
        async create(overrides: Partial<Prisma.PostUncheckedCreateInput> = {}) {
          const authorId = overrides.authorId ?? (await userFactory.create()).id
          return prisma.post.create({ data: { title: '제목', published: true, ...overrides, authorId } })
        },
      }
      \`\`\`

      ## 테스트에는 중요한 값만

      \`\`\`ts
      await postFactory.create({ title: '비공개', published: false })
      await postFactory.create({ title: '옛날 글', createdAt: new Date('2030-01-01') })
      await postFactory.create({ title: '최근 글', createdAt: new Date('2030-01-02') })
      \`\`\`

      테스트를 읽는 사람은 "공개 여부 · 시각이 중요하다" 는 것을 바로 알 수 있습니다.
    `,
    objectives: [
      '팩토리로 기본값 + 덮어쓰기 데이터 만들기',
      '순번으로 unique 값 충돌 피하기',
      '관계가 필요한 데이터를 팩토리 안에서 만들기',
      '테스트에는 이 테스트에서 중요한 값만 적기'
    ],
    exercise: `
1. \`src/test/factories.ts\` 에 \`userFactory\` 와 \`postFactory\` 를 만드세요. 둘 다 \`...overrides\` 로 기본값을 덮어쓸 수 있어야 합니다.
2. \`src/feed.test.ts\` 에서 비공개 글 1개, 시각이 다른 공개 글 2개를 팩토리로 만드세요.
3. \`listPublishedPosts\` 가 공개 글 2개만 최신순으로 돌려주는지 확인하세요.
    `.trim(),
    expectedOutput: 'userFactory · postFactory (기본값 + ...overrides) + 팩토리로 준비한 피드 테스트',
    localPractice: dbLocalPractice(['src/feed.ts', 'src/test/factories.ts', 'src/feed.test.ts'])
  },
  initialFiles: [
    ...DB_READONLY_FILES,
    { name: 'feed.ts', path: 'src/feed.ts', language: 'typescript', readonly: true, content: FEED },
    {
      name: 'factories.ts',
      path: 'src/test/factories.ts',
      language: 'typescript',
      content: `import type { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'

// TODO: 순번(seq)으로 매번 다른 이메일을 쓰는 사용자 팩토리를 만드세요.

// TODO: 작성자를 안 넘기면 사용자를 직접 만드는 글 팩토리를 만드세요.
`
    },
    {
      name: 'feed.test.ts',
      path: 'src/feed.test.ts',
      language: 'typescript',
      content: `import { test, expect, beforeEach, afterAll } from 'vitest'
import { prisma } from './lib/prisma'
import { listPublishedPosts } from './feed'

// TODO: 팩토리를 import 하고, 테스트마다 테이블을 비우세요.

// TODO: 팩토리로 비공개 글 1개 + 시각이 다른 공개 글 2개를 만들고 결과를 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      {
        type: 'regex',
        target: 'src/test/factories.ts',
        pattern: /(function\s+\w*[Ff]actory|const\s+\w*[Ff]actory)/,
        message: 'userFactory 같은 이름으로 팩토리를 만드세요.'
      },
      { type: 'regex', target: 'src/test/factories.ts', pattern: /\.\.\.overrides/, message: '...overrides 로 넘긴 값이 기본값을 덮어쓰게 하세요.' },
      { type: 'regex', target: 'src/test/factories.ts', pattern: /[Pp]ost\w*[Ff]actory/, message: '글을 만드는 팩토리(postFactory)도 만드세요.' },
      { type: 'regex', target: 'src/feed.test.ts', pattern: /from\s+['"]\.\/test\/factories['"]/, message: "테스트에서 './test/factories' 의 팩토리를 import 해서 쓰세요." },
      { type: 'regex', target: 'src/feed.test.ts', pattern: /published\s*:\s*false/, message: '비공개 글(published: false)도 만들어 걸러지는지 확인하세요.' }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: '팩토리 객체 안의 `create(overrides = {})` 가 `prisma.user.create({ data: { ...기본값, ...overrides } })` 를 돌려주게 만드세요.'
    },
    {
      level: 2,
      content: '최신순을 확인하려면 `createdAt` 을 직접 넘겨 시각을 다르게 만드세요. 같은 순간에 만들면 순서가 정해지지 않습니다. 결과는 `.map((p) => p.title)` 으로 제목만 꺼내 비교하면 읽기 쉽습니다.'
    },
    {
      level: 3,
      content: '정답 예시입니다. 두 파일 모두 적용됩니다.',
      codeSnippet: `// src/test/factories.ts
import type { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'

let seq = 0

export const userFactory = {
  create(overrides: Partial<Prisma.UserCreateInput> = {}) {
    seq++
    return prisma.user.create({
      data: { email: \`user\${seq}@test.com\`, name: \`사용자\${seq}\`, ...overrides },
    })
  },
}

export const postFactory = {
  async create(overrides: Partial<Prisma.PostUncheckedCreateInput> = {}) {
    const authorId = overrides.authorId ?? (await userFactory.create()).id
    return prisma.post.create({
      data: { title: '제목', published: true, ...overrides, authorId },
    })
  },
}

// src/feed.test.ts
import { test, expect, beforeEach, afterAll } from 'vitest'
import { prisma } from './lib/prisma'
import { listPublishedPosts } from './feed'
import { userFactory, postFactory } from './test/factories'

beforeEach(async () => {
  await prisma.order.deleteMany()
  await prisma.post.deleteMany()
  await prisma.product.deleteMany()
  await prisma.user.deleteMany()
})

afterAll(async () => {
  await prisma.$disconnect()
})

test('공개 글만 최신순으로, 작성자 이름과 함께 돌려준다', async () => {
  const kim = await userFactory.create({ name: '김' })
  await postFactory.create({ title: '비공개', published: false, authorId: kim.id })
  await postFactory.create({ title: '옛날 글', authorId: kim.id, createdAt: new Date('2030-01-01T00:00:00Z') })
  await postFactory.create({ title: '최근 글', authorId: kim.id, createdAt: new Date('2030-01-02T00:00:00Z') })

  const posts = await listPublishedPosts()

  expect(posts.map((p) => p.title)).toEqual(['최근 글', '옛날 글'])
  expect(posts[0].author).toEqual({ name: '김' })
})
`
    }
  ]
}
