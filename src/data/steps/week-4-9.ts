import type { CurriculumStep } from '@/types/curriculum'

export const week_4_9: CurriculumStep = {
  id: 'week-4-9',
  title: '3주차 · 멱등성과 중복 요청 (유니크 제약 · P2002)',
  order: 327,
  category: 'advanced',
  content: {
    mission:
      '같은 주문 요청이 여러 번 와도 주문이 **한 번만** 생기게 만드세요. `Order` 모델에 `idempotencyKey String @unique` 를 추가하고, `createOrder` 에서 `create` 가 유니크 제약 위반(`P2002`)으로 실패하면 새로 만들지 말고 **처음 만들어진 주문을 찾아 그대로 돌려주세요.** 그 밖의 에러는 다시 던집니다.',
    theory: `
      ## 같은 요청이 여러 번 오는 건 흔한 일입니다

      사용자가 "결제하기" 를 눌렀는데 응답이 느립니다. 어떤 일이 생길까요?

      - 사용자가 버튼을 **두세 번 더** 누릅니다.
      - 모바일 앱이 응답을 못 받아 **자동으로 재시도**합니다.
      - 서버는 사실 처리를 끝냈는데, 응답만 네트워크에서 사라졌습니다. 클라이언트는 실패한 줄 알고 **다시 보냅니다.**

      아무 대비가 없으면 주문이 2개, 3개 생기고 돈도 여러 번 빠져나갑니다.

      ## 멱등성(Idempotency)이란

      **같은 요청을 몇 번 보내도 결과가 한 번 보낸 것과 같은 성질**입니다.

      | 요청 | 멱등인가? | 이유 |
      |---|---|---|
      | \`GET /orders/1\` | 예 | 읽기만 함 |
      | \`PUT /users/1 { name: "kim" }\` | 예 | 몇 번 해도 이름은 kim |
      | \`DELETE /orders/1\` | 예 | 두 번째부터는 이미 지워져 있음 |
      | \`POST /orders\` | **아니요** | 보낼 때마다 주문이 하나씩 늘어남 |

      그래서 \`POST\` 처럼 새로 만드는 요청은 **직접 멱등하게 만들어야** 합니다.

      ## 방법: 요청마다 "멱등성 키" 를 붙인다

      클라이언트가 주문 버튼을 처음 누를 때 고유한 키(예: UUID)를 하나 만듭니다.
      재시도할 때는 **같은 키**를 다시 보냅니다. 보통 \`Idempotency-Key\` 헤더에 담습니다.

      \`\`\`
      POST /orders
      Idempotency-Key: 7f3c9a2e-...      ← 재시도해도 이 값은 그대로
      { "userId": 1, "amount": 5000 }
      \`\`\`

      서버는 "이 키로 이미 만든 주문이 있으면 새로 만들지 않고 그 주문을 돌려준다" 만 지키면 됩니다.

      ## 먼저 확인하고 만들면 안 되나요? → 동시에 오면 뚫립니다

      가장 먼저 떠오르는 코드입니다.

      \`\`\`ts
      // ❌ 확인 → 생성 (check-then-act)
      const existing = await prisma.order.findFirst({ where: { idempotencyKey } })
      if (existing) return existing
      return prisma.order.create({ data: { idempotencyKey, userId, amount } })
      \`\`\`

      요청이 하나씩 오면 잘 동작합니다. 하지만 **같은 요청 10개가 동시에** 오면 이렇게 됩니다.

      | 시각 | 요청 A | 요청 B |
      |---|---|---|
      | 1 | findFirst → 없음 | |
      | 2 | | findFirst → 없음 (A 가 아직 안 만듦) |
      | 3 | create → 주문 1 | |
      | 4 | | create → **주문 2 (중복!)** |

      확인과 생성 사이에 틈이 있어서, 그 틈에 다른 요청이 끼어듭니다.
      트랜잭션으로 감싸도 기본 격리 수준(REPEATABLE READ)에서는 "없는 행" 을 읽은 것만으로는 막히지 않습니다.

      ## 해결: DB 의 유니크 제약에게 맡긴다

      \`idempotencyKey\` 컬럼에 **UNIQUE** 를 걸면, 같은 키를 가진 행은 DB 가 **딱 하나만** 허용합니다.
      동시에 10개가 \`INSERT\` 해도 하나만 성공하고, 나머지 9개는 MySQL 이 거부합니다.

      \`\`\`prisma
      model Order {
        id             Int    @id @default(autoincrement())
        idempotencyKey String @unique   // ← 같은 키는 한 번만 저장된다
        ...
      }
      \`\`\`

      \`\`\`sql
      -- Prisma 가 만드는 MySQL DDL
      CREATE UNIQUE INDEX \`Order_idempotencyKey_key\` ON \`Order\`(\`idempotencyKey\`);
      \`\`\`

      ## P2002: Prisma 가 알려 주는 "유니크 제약 위반"

      MySQL 이 \`ERROR 1062 (23000): Duplicate entry '...' for key 'Order_idempotencyKey_key'\` 를 돌려주면,
      Prisma 는 이것을 \`PrismaClientKnownRequestError\` 로 바꾸고 \`code\` 에 **\`'P2002'\`** 를 넣어 던집니다.

      | 코드 | 뜻 |
      |---|---|
      | \`P2002\` | 유니크 제약 위반 (이미 같은 값이 있음) |
      | \`P2025\` | 찾는 행이 없음 (\`update\` · \`delete\` 대상 없음) |
      | \`P2003\` | 외래키 제약 위반 |

      중복 요청에서 P2002 는 **실패가 아니라 "이미 처리됨" 이라는 신호**입니다.
      그래서 잡아서 처음 만들어진 주문을 찾아 돌려주면, 클라이언트는 몇 번을 보내든 **같은 응답**을 받습니다.

      \`\`\`ts
      try {
        return await prisma.order.create({ data: { idempotencyKey, userId, amount } })
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
          return prisma.order.findUniqueOrThrow({ where: { idempotencyKey } })
        }
        throw e   // 다른 에러(DB 연결 끊김 등)는 숨기지 않는다
      }
      \`\`\`

      주의할 점 두 가지입니다.

      - \`return await\` 처럼 **await** 를 붙여야 에러가 \`try\` 안에서 잡힙니다. \`await\` 없이 \`return prisma.order.create(...)\` 만 쓰면 에러가 \`catch\` 를 지나쳐 버립니다.
      - P2002 가 아닌 에러까지 삼키면 진짜 장애가 "성공" 처럼 보입니다. 반드시 다시 던지세요.

      ## 같은 요청 10개를 동시에 보내면

      \`\`\`ts
      const key = crypto.randomUUID()
      const results = await Promise.all(
        Array.from({ length: 10 }, () => createOrder(key, 1, 5000))
      )
      console.log(new Set(results.map((o) => o.id)).size)  // 1 — 모두 같은 주문
      console.log(await prisma.order.count({ where: { idempotencyKey: key } }))  // 1
      \`\`\`

      | 방식 | DB 에 생기는 주문 수 | 응답 |
      |---|---|---|
      | 확인 → 생성 (유니크 없음) | 1 ~ 10개 (실행할 때마다 다름) | 제각각 |
      | 유니크 제약만 (P2002 처리 없음) | 1개 | 1개 성공, 9개 500 에러 |
      | **유니크 제약 + P2002 처리** | **1개** | **10개 모두 같은 주문** |

      이 브라우저 앱은 요청을 하나씩 분석만 하므로 **실제 동시 실행은 재현되지 않습니다.**
      아래 "로컬 실습" 에서 내 컴퓨터의 MySQL 로 직접 확인해 보세요.

      ## 더 알아두기

      - **같은 키, 다른 내용**: 같은 키로 금액만 바꿔 보냈다면 클라이언트 버그입니다. 실무에서는 요청 내용도 함께 저장해 두고, 다르면 \`409 Conflict\` / \`422\` 로 거절합니다.
      - **키 보관 기간**: 키를 영원히 둘 필요는 없습니다. 보통 24시간 정도 지나면 지웁니다. (결제 API 들이 흔히 쓰는 방식)
      - **\`upsert\` 는?** \`upsert\` 도 내부적으로 "찾고 없으면 만든다" 라서, 동시 요청에서는 P2002 가 날 수 있습니다. Prisma 문서도 이 경우 **재시도**하라고 안내합니다.
      - **SQL 로 직접 쓴다면**: \`INSERT IGNORE\` 나 \`INSERT ... ON DUPLICATE KEY UPDATE id = id\` 로 중복을 조용히 넘길 수도 있습니다. 어느 쪽이든 **유니크 제약이 먼저 있어야** 동작합니다.
    `,
    objectives: [
      '멱등성의 뜻과 POST 요청이 기본적으로 멱등하지 않은 이유 설명하기',
      '"확인 후 생성" 이 동시 요청에서 중복을 만드는 이유 설명하기',
      '유니크 제약(@unique)으로 DB 가 중복을 막게 하기',
      'P2002 를 잡아 처음 만든 결과를 돌려주고, 다른 에러는 다시 던지기',
      '로컬 MySQL 에서 같은 요청 10개를 동시에 보내 주문이 1개만 생기는지 확인하기'
    ],
    exercise: `
1. \`prisma/schema.prisma\` 의 \`Order\` 모델에 \`idempotencyKey String @unique\` 를 추가하세요.
2. \`server.ts\` 의 \`createOrder\` 에서 \`try { return await prisma.order.create({ data: { idempotencyKey, userId, amount } }) }\` 로 주문을 만드세요.
3. \`catch (e)\` 에서 \`e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002'\` 이면
   \`prisma.order.findUniqueOrThrow({ where: { idempotencyKey } })\` 로 이미 만들어진 주문을 돌려주세요.
4. 그 밖의 에러는 \`throw e\` 로 다시 던지세요.
    `.trim(),
    expectedOutput: '유니크 제약 + P2002 처리로 같은 키의 요청은 항상 같은 주문을 돌려줌 — 모든 채점 항목 통과',
    localPractice: `실제 동시성은 이 앱에서 재현할 수 없으니, **내 컴퓨터의 MySQL** 로 확인합니다. (새 서버나 유료 서비스는 필요 없습니다)

**실험 1 — Workbench 세션 두 개로 동시 INSERT 보기**

Workbench 에서 접속을 두 번 열어 세션 A, B 를 만드세요. (위 준비 안내의 "4. 세션 두 개 만들기") 먼저 한쪽 세션에서 테이블을 만듭니다.

\`\`\`sql
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  idempotency_key VARCHAR(64) NOT NULL,
  user_id INT NOT NULL,
  amount INT NOT NULL,
  UNIQUE KEY uq_orders_key (idempotency_key)
);
\`\`\`

\`\`\`sql
-- 세션 A                                         -- 세션 B
START TRANSACTION;                                START TRANSACTION;
INSERT INTO orders (idempotency_key, user_id, amount)
  VALUES ('k-1', 1, 5000);   -- 성공 (아직 커밋 전)
                                                  INSERT INTO orders (idempotency_key, user_id, amount)
                                                    VALUES ('k-1', 1, 5000);   -- 대기! (A 의 결과를 기다림)
COMMIT;
                                                  -- ERROR 1062 (23000): Duplicate entry 'k-1' for key 'orders.uq_orders_key'
                                                  ROLLBACK;
SELECT COUNT(*) FROM orders WHERE idempotency_key = 'k-1';  -- 1
\`\`\`

A 가 \`COMMIT\` 대신 \`ROLLBACK\` 하면 B 의 INSERT 가 성공합니다. 유니크 제약은 커밋 여부까지 보고 판단합니다.

**실험 2 — Node 에서 같은 요청 10개를 동시에 보내기**

이 실험은 Node 로 실행하므로 Cursor · VS Code 의 **내장 터미널**을 씁니다. 로컬 MySQL 에 연결된 Prisma 프로젝트에서 위 \`schema.prisma\` 로 \`npx prisma db push\` 를 한 뒤, 아래 파일을 \`npx tsx race.ts\` 로 실행합니다. 생긴 행은 Workbench 에서 \`SELECT * FROM study.Order;\` 로 확인하세요.

\`\`\`ts
// race.ts
import { randomUUID } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import { createOrder } from './server'

const prisma = new PrismaClient()

// ❌ 비교용: 확인 후 생성
async function naiveCreateOrder(idempotencyKey: string, userId: number, amount: number) {
  const existing = await prisma.order.findFirst({ where: { idempotencyKey } })
  if (existing) return existing
  return prisma.order.create({ data: { idempotencyKey, userId, amount } })
}

async function fire(name: string, fn: typeof createOrder) {
  const key = randomUUID()
  const results = await Promise.allSettled(Array.from({ length: 10 }, () => fn(key, 1, 5000)))
  const ok = results.filter((r) => r.status === 'fulfilled').length
  const rows = await prisma.order.count({ where: { idempotencyKey: key } })
  console.log(name, '성공 응답', ok, '/ 10, DB 행 수', rows)
}

async function main() {
  await fire('확인 후 생성', naiveCreateOrder)  // 유니크가 없으면 행이 여러 개, 있으면 P2002 로 실패 응답이 섞임
  await fire('P2002 처리   ', createOrder)       // 성공 응답 10 / 10, DB 행 수 1
}

main().finally(() => prisma.$disconnect())
\`\`\`

- \`naiveCreateOrder\` 실험은 \`@unique\` 를 **빼고** \`db push\` 한 번, **넣고** 한 번 해 보세요. 유니크가 없을 때 행이 몇 개 생기는지는 실행할 때마다 달라집니다.
- \`Promise.all\` 이 보낸 요청은 Prisma 의 **커넥션 풀**을 통해 실제로 MySQL 에 동시에 들어갑니다.
- 결과가 매번 "1개" 로만 나오면 \`Array.from({ length: 50 })\` 처럼 요청 수를 늘려 보세요.
- \`new PrismaClient({ log: ['query'] })\` 로 켜 두면 \`INSERT\` 9개가 실패한 뒤 \`SELECT ... WHERE idempotencyKey = ?\` 가 나가는 것을 볼 수 있습니다.`
  },
  initialFiles: [
    {
      name: 'schema.prisma',
      path: 'prisma/schema.prisma',
      language: 'prisma',
      content: `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model Order {
  id        Int      @id @default(autoincrement())
  // TODO: 같은 요청인지 구분할 idempotencyKey 를 추가하고, 중복 저장되지 않게 @unique 를 거세요.
  userId    Int
  amount    Int
  createdAt DateTime @default(now())
}
`
    },
    {
      name: 'server.ts',
      path: 'server.ts',
      language: 'typescript',
      content: `import { Prisma, PrismaClient } from '@prisma/client'

const prisma = new PrismaClient({ log: ['query'] })

export async function createOrder(idempotencyKey: string, userId: number, amount: number) {
  // TODO: try 안에서 await 로 주문을 만드세요 (data 에 idempotencyKey 포함).
  // TODO: P2002(유니크 제약 위반)면 같은 idempotencyKey 로 이미 만든 주문을 찾아 돌려주세요.
  // TODO: 그 밖의 에러는 다시 던지세요.
}
`
    }
  ],
  validator: {
    staticChecks: [
      {
        type: 'regex',
        target: 'prisma/schema.prisma',
        pattern: /model\s+Order\s*\{[^}]*\bidempotencyKey\s+String\b[^\n]*@unique\b/,
        message: 'Order 모델에 idempotencyKey String @unique 필드가 있어야 합니다.'
      },
      {
        type: 'regex',
        target: 'server.ts',
        pattern: /try\s*\{[^}]*?return\s+await\s+prisma\.order\.create\s*\(\s*\{\s*data\s*:\s*\{[^}]*\bidempotencyKey\b/,
        message: 'try 안에서 return await prisma.order.create({ data: { idempotencyKey, ... } }) 로 주문을 만들어야 합니다 (await 가 없으면 catch 로 에러가 오지 않습니다).'
      },
      {
        type: 'regex',
        target: 'server.ts',
        pattern: /instanceof\s+Prisma\.PrismaClientKnownRequestError\b/,
        message: 'catch 에서 e instanceof Prisma.PrismaClientKnownRequestError 로 Prisma 에러인지 확인해야 합니다.'
      },
      {
        type: 'regex',
        target: 'server.ts',
        pattern: /\.code\s*===?\s*['"]P2002['"]/,
        message: "에러 코드가 'P2002'(유니크 제약 위반)인지 확인해야 합니다."
      },
      {
        type: 'regex',
        target: 'server.ts',
        pattern: /prisma\.order\.find(?:Unique|UniqueOrThrow|First|FirstOrThrow)\s*\(\s*\{\s*where\s*:\s*\{\s*idempotencyKey\b/,
        message: 'P2002 일 때는 prisma.order.findUniqueOrThrow({ where: { idempotencyKey } }) 로 이미 만들어진 주문을 돌려줘야 합니다.'
      },
      {
        type: 'regex',
        target: 'server.ts',
        pattern: /catch\s*\(\s*(\w+)[^)]*\)[\s\S]*\bthrow\s+\1\b/,
        message: 'P2002 가 아닌 에러는 catch 에서 받은 에러를 그대로 다시 던져야 합니다 (예: throw e).'
      }
    ],
    dynamicChecks: [
      {
        type: 'result',
        test: (result: unknown) => Boolean((result as { success?: boolean }).success),
        message: '코드가 정상적으로 분석되어야 합니다.'
      }
    ]
  },
  hints: [
    {
      level: 1,
      content:
        '"먼저 찾아보고 없으면 만든다" 는 동시 요청에서 뚫립니다. 중복은 DB 의 `@unique` 가 막게 하고, 코드는 `create` 를 바로 시도한 뒤 실패(`P2002`)했을 때 기존 주문을 찾아 돌려주세요.'
    },
    {
      level: 2,
      content: `채점 항목:
- Order 모델에 idempotencyKey String @unique 필드가 있어야 합니다.
- try 안에서 return await prisma.order.create({ data: { idempotencyKey, ... } }) 로 주문을 만들어야 합니다.
- catch 에서 e instanceof Prisma.PrismaClientKnownRequestError 로 확인해야 합니다.
- 에러 코드가 'P2002' 인지 확인해야 합니다.
- P2002 일 때 prisma.order.findUniqueOrThrow({ where: { idempotencyKey } }) 로 기존 주문을 돌려줘야 합니다.
- 그 밖의 에러는 throw e 로 다시 던져야 합니다.`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model Order {
  id             Int      @id @default(autoincrement())
  idempotencyKey String   @unique @db.VarChar(64) // 같은 요청은 한 번만 저장된다
  userId         Int
  amount         Int
  createdAt      DateTime @default(now())
}

// server.ts
import { Prisma, PrismaClient } from '@prisma/client'

const prisma = new PrismaClient({ log: ['query'] })

export async function createOrder(idempotencyKey: string, userId: number, amount: number) {
  try {
    // await 를 붙여야 유니크 제약 위반이 아래 catch 로 들어온다
    return await prisma.order.create({ data: { idempotencyKey, userId, amount } })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      // 같은 키로 이미 처리된 요청 → 새로 만들지 않고 처음 만든 주문을 돌려준다
      return prisma.order.findUniqueOrThrow({ where: { idempotencyKey } })
    }
    throw e // DB 연결 끊김 같은 다른 에러는 숨기지 않는다
  }
}
`
    }
  ]
}
