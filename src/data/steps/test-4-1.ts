import type { CurriculumStep } from '@/types/curriculum'
import { DB_ENV_TEST, DB_READONLY_FILES, DB_VITEST_CONFIG, dbLocalPractice } from './testing-db-shared'

const [SCHEMA_FILE, PRISMA_FILE] = DB_READONLY_FILES

export const test_4_1: CurriculumStep = {
  id: 'test-4-1',
  title: 'DB · 테스트 전용 DB 분리 (.env.test · vitest.config)',
  order: 1031,
  category: 'advanced',
  content: {
    mission:
      '`.env.test` 가 개발 DB(`study`) 대신 테스트 DB(`study_test`)를 가리키게 고치고, `vitest.config.ts` 에서 `.env.test` 를 읽도록 설정하세요. 그리고 지금 연결된 DB 이름이 `study_test` 인지 확인하는 테스트를 작성하세요.',
    theory: `
      ## 왜 테스트 DB 를 따로 두나

      DB 테스트는 매번 **데이터를 지우고 다시 넣습니다.** 개발 DB 에 연결된 채 테스트를 돌리면, 직접 넣어 둔 데이터가 모두 사라집니다.
      **테스트는 테스트만 쓰는 DB(\`study_test\`)에 연결합니다.**

      ## .env.test

      **\`.env.test\` 는 테스트할 때만 쓰는 환경 변수 파일입니다.**

      \`\`\`
      DATABASE_URL="mysql://root:내비밀번호@127.0.0.1:3306/study_test"
      \`\`\`

      주소 맨 끝이 DB 이름입니다. \`.env\` 는 \`/study\`, \`.env.test\` 는 \`/study_test\` 로 끝나게 둡니다.

      ## vitest.config.ts 에서 읽기

      **\`test.env\` 에 넣은 값은 테스트가 실행되는 동안 \`process.env\` 에 들어갑니다.**
      \`dotenv\` 의 \`config({ path: '.env.test' }).parsed\` 는 파일 내용을 객체로 돌려줍니다.

      \`\`\`ts
      import { defineConfig } from 'vitest/config'
      import { config } from 'dotenv'

      export default defineConfig({
        test: {
          env: config({ path: '.env.test' }).parsed,
          fileParallelism: false,
        },
      })
      \`\`\`

      \`PrismaClient\` 는 만들어질 때 \`process.env.DATABASE_URL\` 을 읽으므로 테스트 안의 \`prisma\` 는 \`study_test\` 에 연결됩니다.

      ## fileParallelism: false

      Vitest 는 기본적으로 **테스트 파일 여러 개를 동시에** 실행합니다.
      두 파일이 같은 DB 의 \`User\` 를 동시에 지우고 넣으면 서로의 데이터를 망가뜨립니다.
      **\`fileParallelism: false\` 는 테스트 파일을 하나씩 차례로 실행합니다.**

      ## 연결된 DB 확인하기

      \`SELECT DATABASE()\` 는 지금 연결된 DB 이름을 돌려줍니다. 첫 테스트로 이것을 확인해 두면, 설정이 틀려서 개발 DB 를 지우는 사고를 막을 수 있습니다.

      \`\`\`ts
      const rows = await prisma.$queryRaw<{ db: string }[]>\`SELECT DATABASE() AS db\`
      expect(rows[0].db).toBe('study_test')
      \`\`\`

      ## 채점 방식

      MySQL 은 브라우저에서 실행되지 않아서 이 묶음은 **설정과 코드 모양을 검사**합니다.
      아래 "로컬 MySQL로 직접 해보기" 로 실제 DB 에서 통과하는지 확인하세요.
    `,
    objectives: [
      '개발 DB 와 테스트 DB 를 나누는 이유 설명하기',
      '.env.test 로 테스트용 DATABASE_URL 정하기',
      'vitest.config.ts 의 test.env 로 환경 변수 넣기',
      'fileParallelism: false 로 파일을 차례로 실행하기'
    ],
    exercise: `
1. \`.env.test\` 의 DB 이름을 \`study\` → \`study_test\` 로 바꾸세요.
2. \`vitest.config.ts\` 의 \`test\` 에 \`env: config({ path: '.env.test' }).parsed\` 와 \`fileParallelism: false\` 를 넣으세요.
3. \`src/db.test.ts\` 에서 \`SELECT DATABASE()\` 결과가 \`'study_test'\` 인지 확인하고, \`afterAll\` 에서 \`prisma.$disconnect()\` 를 부르세요.
    `.trim(),
    expectedOutput: '.env.test → study_test, vitest.config.ts 에 env · fileParallelism, 연결 DB 확인 테스트',
    localPractice: dbLocalPractice(['src/db.test.ts'])
  },
  initialFiles: [
    SCHEMA_FILE,
    PRISMA_FILE,
    {
      name: '.env.test',
      path: '.env.test',
      language: 'markdown',
      content: `# TODO: 테스트 전용 DB 를 가리키게 바꾸세요. (지금은 개발 DB)
DATABASE_URL="mysql://root:내비밀번호@127.0.0.1:3306/study"
`
    },
    {
      name: 'vitest.config.ts',
      path: 'vitest.config.ts',
      language: 'typescript',
      content: `import { defineConfig } from 'vitest/config'
import { config } from 'dotenv'

export default defineConfig({
  test: {
    // TODO: .env.test 를 읽어 테스트용 환경 변수로 넣으세요.
    // TODO: 테스트 파일을 하나씩 차례로 실행하게 하세요.
  },
})
`
    },
    {
      name: 'db.test.ts',
      path: 'src/db.test.ts',
      language: 'typescript',
      content: `import { test, expect, afterAll } from 'vitest'
import { prisma } from './lib/prisma'

// TODO: 연결이 끝나면 prisma 연결을 닫으세요.

// TODO: SELECT DATABASE() 결과가 study_test 인지 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      {
        type: 'regex',
        target: '.env.test',
        pattern: /^\s*DATABASE_URL\s*=\s*["']?mysql:\/\/[^"'\n]*\/study_test["']?\s*$/m,
        message: '.env.test 의 DATABASE_URL 은 /study_test 로 끝나야 합니다.'
      },
      { type: 'regex', target: 'vitest.config.ts', pattern: /\b(env|setupFiles)\s*:/, message: "vitest.config.ts 의 test 에 env: config({ path: '.env.test' }).parsed 를 넣으세요." },
      { type: 'regex', target: 'vitest.config.ts', pattern: /fileParallelism\s*:\s*false/, message: 'fileParallelism: false 로 테스트 파일을 차례로 실행하세요.' },
      { type: 'regex', target: 'src/db.test.ts', pattern: /SELECT\s+DATABASE\(\)/i, message: 'SELECT DATABASE() 로 연결된 DB 이름을 확인하세요.' },
      { type: 'regex', target: 'src/db.test.ts', pattern: /(?:toBe|toEqual|toStrictEqual)\(\s*['"]study_test['"]\s*\)/, message: "연결된 DB 가 'study_test' 인지 toBe 로 확인하세요." },
      { type: 'regex', target: 'src/db.test.ts', pattern: /afterAll\s*\([\s\S]*?\$disconnect\s*\(/, message: 'afterAll 에서 prisma.$disconnect() 를 부르세요.' }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: '`.env.test` 는 주소 끝의 `/study` 를 `/study_test` 로 바꾸면 됩니다. `vitest.config.ts` 는 이론의 예시 그대로입니다.'
    },
    {
      level: 2,
      content: '`prisma.$queryRaw` 는 태그드 템플릿(백틱)으로 씁니다: ``prisma.$queryRaw`SELECT DATABASE() AS db` `` 결과는 `[{ db: \'study_test\' }]` 같은 배열입니다.'
    },
    {
      level: 3,
      content: '정답 예시입니다. 세 파일 모두 적용됩니다.',
      codeSnippet: `// .env.test
${DB_ENV_TEST}
// vitest.config.ts
${DB_VITEST_CONFIG}
// src/db.test.ts
import { test, expect, afterAll } from 'vitest'
import { prisma } from './lib/prisma'

afterAll(async () => {
  await prisma.$disconnect()
})

test('테스트 DB(study_test)에 연결된다', async () => {
  const rows = await prisma.$queryRaw<{ db: string }[]>\`SELECT DATABASE() AS db\`

  expect(rows[0].db).toBe('study_test')
})
`
    }
  ]
}
