/**
 * 묶음 4 (DB 테스트) 에서 같이 쓰는 Prisma 스키마 · 설정 · 로컬 실습 안내.
 */
import type { FileTemplate } from '@/types/curriculum'

export const DB_SCHEMA = `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model User {
  id     Int     @id @default(autoincrement())
  email  String  @unique
  name   String
  posts  Post[]
  orders Order[]
}

model Post {
  id        Int      @id @default(autoincrement())
  title     String
  published Boolean  @default(false)
  createdAt DateTime @default(now())
  authorId  Int
  author    User     @relation(fields: [authorId], references: [id])
}

model Product {
  id     Int     @id @default(autoincrement())
  name   String
  stock  Int
  orders Order[]
}

model Order {
  id        Int     @id @default(autoincrement())
  quantity  Int
  userId    Int
  productId Int
  user      User    @relation(fields: [userId], references: [id])
  product   Product @relation(fields: [productId], references: [id])
}
`

export const DB_PRISMA_CLIENT = `import { PrismaClient } from '@prisma/client'

export const prisma = new PrismaClient()
`

/** test-4-1 에서 학습자가 완성하는 설정 (이후 스텝에서는 읽기 전용) */
export const DB_ENV_TEST = `# 테스트 전용 DB. 개발 DB(study)와 반드시 다른 이름
DATABASE_URL="mysql://root:내비밀번호@127.0.0.1:3306/study_test"
`

export const DB_VITEST_CONFIG = `import { defineConfig } from 'vitest/config'
import { config } from 'dotenv'

export default defineConfig({
  test: {
    // .env.test 를 읽어 테스트 실행 중 process.env 에 넣는다
    env: config({ path: '.env.test' }).parsed,
    // 테스트 파일들이 같은 DB 를 쓰므로 한 파일씩 차례로 실행
    fileParallelism: false,
  },
})
`

/** 묶음 4 공통 읽기 전용 파일 (스키마 · Prisma 클라이언트 · 테스트 설정) */
export const DB_READONLY_FILES: FileTemplate[] = [
  { name: 'schema.prisma', path: 'prisma/schema.prisma', language: 'prisma', readonly: true, content: DB_SCHEMA },
  { name: 'prisma.ts', path: 'src/lib/prisma.ts', language: 'typescript', readonly: true, content: DB_PRISMA_CLIENT },
  { name: '.env.test', path: '.env.test', language: 'markdown', readonly: true, content: DB_ENV_TEST },
  { name: 'vitest.config.ts', path: 'vitest.config.ts', language: 'typescript', readonly: true, content: DB_VITEST_CONFIG }
]

/**
 * 묶음 4 로컬 실습 안내 (로컬 MySQL + Workbench).
 * @param files 이 스텝에서 만들 파일 (공통 파일 외)
 * @param stepInstall 이 스텝에 더 필요한 설치 명령 (실습 폴더를 이미 만든 사람도 실행)
 */
export function dbLocalPractice(files: string[], extra = '', stepInstall = ''): string {
  const fileList = ['prisma/schema.prisma', 'src/lib/prisma.ts', '.env.test', 'vitest.config.ts', ...files].map((path) => `- \`${path}\``).join('\n')
  return `진짜 MySQL 에 연결해서 테스트를 돌려 봅니다. 위의 Workbench 준비가 끝나 있어야 합니다.

### 1. Workbench 에서 테스트 DB 만들기

Query 탭에 입력하고 번개 버튼으로 실행합니다.

\`\`\`sql
CREATE DATABASE IF NOT EXISTS study_test;
\`\`\`

왼쪽 SCHEMAS 패널의 새로고침 버튼을 누르면 \`study_test\` 가 보입니다. 개발용 \`study\` 와는 **다른 DB** 입니다.

### 2. 처음 한 번만: 실습 폴더 만들기

Cursor · VS Code 의 내장 터미널에서 실행합니다.

\`\`\`bash
mkdir db-test-practice
cd db-test-practice
npm init -y
npm install @prisma/client@6
npm install -D prisma@6 vitest dotenv typescript
\`\`\`

(이 코스의 스키마는 Prisma 6 문법입니다. 7 버전은 \`url\` 설정 위치가 달라서 그대로는 동작하지 않습니다.)
${stepInstall ? `\n**이 스텝에 필요한 패키지 설치** — 폴더를 이미 만들었어도 한 번 실행합니다.\n\n\`\`\`bash\n${stepInstall}\n\`\`\`\n` : ''}
### 3. 파일 만들기

에디터에 있는 파일을 같은 경로로 만듭니다. \`.env.test\` 의 \`내비밀번호\` 는 내 root 비밀번호로 바꿉니다.

${fileList}

### 4. 테스트 DB 에 테이블 만들기

Prisma 명령은 \`.env\` 만 자동으로 읽습니다. 그래서 Node 의 \`--env-file\` 로 \`.env.test\` 를 읽게 해서 실행합니다. Windows · macOS 모두 같은 명령입니다. (Node 20.6 이상)

\`\`\`bash
node "--env-file=.env.test" node_modules/prisma/build/index.js db push
\`\`\`

출력의 \`database "study_test"\` 로 테스트 DB 에 연결됐는지 확인하세요. Workbench 에서 \`study_test\` 를 펼치면 Tables 아래에 \`User\` · \`Post\` · \`Product\` · \`Order\` 가 생겨 있습니다.

### 5. 실행

\`\`\`bash
npx vitest run
\`\`\`

테스트가 끝난 뒤 Workbench 에서 \`SELECT * FROM study_test.User;\` 로 남은 데이터를 확인해 보세요.
${extra ? `\n${extra}` : ''}`
}
