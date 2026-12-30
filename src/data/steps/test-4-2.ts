import type { CurriculumStep } from '@/types/curriculum'
import { DB_READONLY_FILES, dbLocalPractice } from './testing-db-shared'

const POST_REPOSITORY = `import { prisma } from './lib/prisma'

export function createPost(authorId: number, title: string) {
  return prisma.post.create({ data: { authorId, title } })
}

export function countPostsByAuthor(authorId: number) {
  return prisma.post.count({ where: { authorId } })
}
`

export const test_4_2: CurriculumStep = {
  id: 'test-4-2',
  title: 'DB · 테스트마다 데이터 비우기 (deleteMany 순서)',
  order: 1032,
  category: 'advanced',
  content: {
    mission:
      '`src/post-repository.test.ts` 에서 `beforeEach` 로 테이블을 비운 뒤 `createPost` · `countPostsByAuthor` 를 테스트하세요. 외래 키 때문에 **자식 테이블부터** 지워야 합니다.',
    theory: `
      ## 테스트마다 DB 를 비우는 이유

      **DB 테스트도 서로 독립이어야 합니다.** 앞 테스트가 넣은 사용자 · 글이 남아 있으면 뒤 테스트의 개수 확인이 틀어지고,
      같은 이메일로 사용자를 만들면 \`@unique\` 때문에 실패합니다.

      \`\`\`ts
      beforeEach(async () => {
        await prisma.order.deleteMany()
        await prisma.post.deleteMany()
        await prisma.product.deleteMany()
        await prisma.user.deleteMany()
      })
      \`\`\`

      ## 지우는 순서: 자식 → 부모

      \`Post.authorId\` 는 \`User.id\` 를 가리키는 **외래 키**입니다. 글이 남아 있는데 사용자를 먼저 지우면 MySQL 이 거부합니다.

      \`\`\`
      Foreign key constraint violated on the foreign key
      \`\`\`

      그래서 **다른 테이블을 가리키는 쪽(자식)부터** 지웁니다.

      | 테이블 | 가리키는 테이블 | 지우는 순서 |
      |---|---|---|
      | \`Order\` | \`User\`, \`Product\` | 1 |
      | \`Post\` | \`User\` | 2 |
      | \`Product\` | — | 3 |
      | \`User\` | — | 4 |

      ## 연결 닫기

      **\`afterAll\` 에서 \`prisma.$disconnect()\`** 를 부릅니다. 연결이 열려 있으면 테스트가 끝나지 않고 기다릴 수 있습니다.

      ## 다른 방법

      | 방법 | 특징 |
      |---|---|
      | \`deleteMany\` (이 스텝) | 가장 단순. 순서만 맞추면 됨 |
      | \`TRUNCATE\` + \`SET FOREIGN_KEY_CHECKS = 0\` | 빠르고 id 도 1부터 다시 시작. raw SQL 이 필요 |
      | 트랜잭션으로 감싸고 롤백 | 지울 필요가 없음. 대신 테스트 대상 코드도 같은 트랜잭션을 써야 해서 설정이 복잡 |

      ## id 를 숫자로 적지 않기

      \`deleteMany\` 는 자동 증가 값을 되돌리지 않습니다. 두 번째 테스트의 사용자 id 는 1 이 아닐 수 있습니다.
      **만든 결과의 \`id\` 를 변수로 받아서** 쓰세요.
    `,
    objectives: [
      'beforeEach 에서 테이블을 비워 테스트를 독립시키기',
      '외래 키 때문에 자식 → 부모 순서로 지우기',
      'afterAll 에서 $disconnect 로 연결 닫기',
      '자동 증가 id 를 숫자로 적지 않고 결과에서 받기'
    ],
    exercise: `
1. \`beforeEach\` 에서 \`order\` → \`post\` → \`product\` → \`user\` 순서로 \`deleteMany()\` 하세요.
2. \`afterAll\` 에서 \`prisma.$disconnect()\` 를 부르세요.
3. 사용자 두 명을 만들고, 한 명에게만 글 2개를 쓰게 한 뒤 \`countPostsByAuthor\` 가 2 와 0 을 돌려주는지 확인하세요.
    `.trim(),
    expectedOutput: '자식 → 부모 순서 deleteMany + 개수 확인 테스트',
    localPractice: dbLocalPractice(
      ['src/post-repository.ts', 'src/post-repository.test.ts'],
      `### 순서를 바꿔 보기

\`post.deleteMany\` 와 \`user.deleteMany\` 의 순서를 바꾸고 두 번 실행해 보세요. 두 번째 실행에서 외래 키 에러가 나는 것을 볼 수 있습니다. (처음 실행은 지울 글이 없어서 통과합니다)`
    )
  },
  initialFiles: [
    ...DB_READONLY_FILES,
    { name: 'post-repository.ts', path: 'src/post-repository.ts', language: 'typescript', readonly: true, content: POST_REPOSITORY },
    {
      name: 'post-repository.test.ts',
      path: 'src/post-repository.test.ts',
      language: 'typescript',
      content: `import { test, expect, beforeEach, afterAll } from 'vitest'
import { prisma } from './lib/prisma'
import { createPost, countPostsByAuthor } from './post-repository'

// TODO: 테스트마다 자식 → 부모 순서로 모든 테이블을 비우세요.

// TODO: 끝나면 prisma 연결을 닫으세요.

// TODO: countPostsByAuthor 가 작성자별 글 수를 세는지 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      {
        type: 'regex',
        target: 'src/post-repository.test.ts',
        pattern: /beforeEach\s*\([\s\S]*?\.deleteMany\(/,
        message: 'beforeEach 에서 deleteMany() 로 테이블을 비우세요.'
      },
      {
        type: 'regex',
        target: 'src/post-repository.test.ts',
        pattern: /beforeEach\s*\([\s\S]*?prisma\.post\.deleteMany\([\s\S]*?prisma\.user\.deleteMany\(/,
        message: '외래 키 때문에 post 를 user 보다 먼저 지워야 합니다.'
      },
      {
        type: 'regex',
        target: 'src/post-repository.test.ts',
        pattern: /beforeEach\s*\([\s\S]*?prisma\.order\.deleteMany\([\s\S]*?prisma\.user\.deleteMany\(/,
        message: 'order 도 user 보다 먼저 지워야 합니다.'
      },
      { type: 'regex', target: 'src/post-repository.test.ts', pattern: /afterAll\s*\([\s\S]*?\$disconnect\s*\(/, message: 'afterAll 에서 prisma.$disconnect() 를 부르세요.' },
      { type: 'regex', target: 'src/post-repository.test.ts', pattern: /countPostsByAuthor\s*\(/, message: 'countPostsByAuthor 의 결과를 확인하세요.' }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: '스키마의 `@relation` 을 보고 다른 테이블을 가리키는 모델(Order, Post)부터 지우세요.'
    },
    {
      level: 2,
      content: "사용자는 `const kim = await prisma.user.create({ data: { email: 'kim@test.com', name: '김' } })` 로 만들고 `kim.id` 를 씁니다. 숫자 1 을 직접 적으면 두 번째 실행부터 틀립니다."
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/post-repository.test.ts
import { test, expect, beforeEach, afterAll } from 'vitest'
import { prisma } from './lib/prisma'
import { createPost, countPostsByAuthor } from './post-repository'

beforeEach(async () => {
  await prisma.order.deleteMany()
  await prisma.post.deleteMany()
  await prisma.product.deleteMany()
  await prisma.user.deleteMany()
})

afterAll(async () => {
  await prisma.$disconnect()
})

test('작성자별 글 수를 센다', async () => {
  const kim = await prisma.user.create({ data: { email: 'kim@test.com', name: '김' } })
  const lee = await prisma.user.create({ data: { email: 'lee@test.com', name: '이' } })

  await createPost(kim.id, '첫 글')
  await createPost(kim.id, '두 번째 글')

  expect(await countPostsByAuthor(kim.id)).toBe(2)
  expect(await countPostsByAuthor(lee.id)).toBe(0)
})

test('앞 테스트의 데이터가 남아 있지 않다', async () => {
  expect(await prisma.post.count()).toBe(0)
  expect(await prisma.user.count()).toBe(0)
})
`
    }
  ]
}
