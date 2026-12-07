import type { CurriculumStep } from '@/types/curriculum'

export const week_4_8: CurriculumStep = {
  id: 'week-4-8',
  title: '3주차 · 트랜잭션 격리 수준 (Isolation Level)',
  order: 326,
  category: 'advanced',
  content: {
    mission:
      '재고 차감 트랜잭션에 `isolationLevel` 옵션을 지정하고, 동시 주문에서도 재고가 틀어지지 않도록 `decrement` 로 원자적으로 줄이세요. 마지막으로 MySQL(InnoDB)의 기본 격리 수준이 무엇인지 `//` 주석 한 줄로 적으세요.',
    theory: `
      ## 왜 격리 수준을 알아야 할까

      트랜잭션의 **I(Isolation)** 는 "동시에 돌아도 서로 안 보이는 척" 하는 정도입니다.
      완벽하게 격리하면 느려지고, 느슨하면 이상한 값이 보입니다. DB 는 이 둘 사이에서 **4단계** 중 하나를 고르게 해 줍니다.

      ## 동시성 때문에 생기는 이상 현상

      | 현상 | 무슨 일이 생기나 |
      |---|---|
      | Dirty Read | 다른 트랜잭션이 **아직 커밋하지 않은** 값을 읽음 (롤백되면 존재한 적 없는 값) |
      | Non-Repeatable Read | 같은 행을 두 번 읽었는데 그 사이 다른 트랜잭션이 **수정·커밋**해서 값이 바뀜 |
      | Phantom Read | 같은 조건으로 두 번 조회했는데 그 사이 **행이 추가·삭제**되어 개수가 바뀜 |
      | Lost Update | 둘이 같은 값을 읽고 각자 계산해 덮어써서 **한쪽 수정이 사라짐** |

      ## 4단계 격리 수준

      | 수준 | Dirty | Non-Repeatable | Phantom |
      |---|---|---|---|
      | READ UNCOMMITTED | 발생 | 발생 | 발생 |
      | READ COMMITTED | 막음 | 발생 | 발생 |
      | **REPEATABLE READ** (MySQL 기본) | 막음 | 막음 | InnoDB 는 대부분 막음 ※ |
      | SERIALIZABLE | 막음 | 막음 | 막음 |

      ※ InnoDB 는 일반 SELECT 를 **MVCC 스냅샷**으로 읽어 같은 트랜잭션 안에서는 같은 결과를 보여 줍니다.
      \`SELECT ... FOR UPDATE\` 같은 잠금 읽기는 **넥스트 키 락**으로 사이에 끼어드는 INSERT 를 막습니다.
      참고로 PostgreSQL · Oracle 의 기본값은 **READ COMMITTED** 입니다. 면접 단골 질문이에요.

      ## 격리 수준을 올려도 Lost Update 는 남는다

      \`\`\`ts
      // ❌ 읽고 → 앱에서 계산하고 → 덮어쓰기: 동시 주문 2건이 같은 stock 을 읽으면 1개만 줄어듭니다.
      const p = await tx.product.findUnique({ where: { id } })
      await tx.product.update({ where: { id }, data: { stock: p!.stock - 1 } })

      // ✅ DB 가 직접 계산: UPDATE product SET stock = stock - 1 WHERE id = ?
      await tx.product.update({ where: { id }, data: { stock: { decrement: 1 } } })
      \`\`\`

      "읽고 판단해야" 하는 경우라면 \`SELECT ... FOR UPDATE\` (Prisma 에서는 \`$queryRaw\`) 로 행을 잠급니다.

      ## Prisma 에서 격리 수준 지정

      \`\`\`ts
      import { Prisma, PrismaClient } from '@prisma/client'

      await prisma.$transaction(async (tx) => { /* ... */ }, {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted
      })
      \`\`\`

      실무에서는 보통 기본값(REPEATABLE READ)을 그대로 두고, **원자적 UPDATE · 잠금 읽기 · 유니크 제약**으로 문제를 막습니다.
      SERIALIZABLE 은 잠금이 많아져 데드락 · 대기가 늘어나므로 꼭 필요한 곳에만 씁니다.

      ## 더 읽을거리 (외부 자료)

      - MySQL Reference Manual — *Transaction Isolation Levels* (InnoDB 장)
      - MySQL Reference Manual — *Consistent Nonlocking Reads* (MVCC 스냅샷)
      - MySQL Reference Manual — *InnoDB Locking* (레코드 락 · 갭 락 · 넥스트 키 락)
      - Prisma Docs — *Transactions and batch queries* → Transaction isolation level
      - Real MySQL 8.0 (1권) 5장 "트랜잭션과 잠금" — 한국어로 가장 자세한 설명
    `,
    objectives: [
      '4가지 이상 현상과 4단계 격리 수준의 관계 설명하기',
      'MySQL(InnoDB) 기본 격리 수준과 MVCC 이해',
      '격리 수준으로 막히지 않는 Lost Update 를 원자적 UPDATE 로 막기',
      'Prisma $transaction 에서 isolationLevel 지정하기'
    ],
    exercise: `
1. \`server.ts\` 의 \`order\` 함수에서 \`prisma.$transaction(async (tx) => { ... }, { isolationLevel: ... })\` 형태로 트랜잭션을 여세요.
2. 격리 수준은 \`Prisma.TransactionIsolationLevel.<수준>\` 으로 지정합니다 (어떤 수준이든 괜찮습니다).
3. 재고는 \`stock: { decrement: quantity }\` 로 줄이세요.
4. MySQL(InnoDB) 의 기본 격리 수준을 \`//\` 주석으로 적으세요 (예: \`// MySQL 기본 격리 수준은 REPEATABLE READ\`).
    `.trim(),
    expectedOutput: '격리 수준 지정 + 원자적 재고 차감 — 모든 채점 항목 통과',
    localPractice: `격리 수준은 **터미널 두 개**로 직접 봐야 이해됩니다. 로컬 MySQL 에서 세션 A, B 를 따로 열어 보세요.

\`\`\`sql
-- 준비
CREATE TABLE product (id INT PRIMARY KEY, stock INT NOT NULL);
INSERT INTO product VALUES (1, 10);
SELECT @@transaction_isolation;   -- REPEATABLE-READ
\`\`\`

**실험 1 — REPEATABLE READ 의 스냅샷 읽기**

\`\`\`sql
-- A                                   -- B
START TRANSACTION;
SELECT stock FROM product WHERE id=1;  -- 10
                                       UPDATE product SET stock = 5 WHERE id=1;  -- 자동 커밋
SELECT stock FROM product WHERE id=1;  -- 여전히 10 (스냅샷)
SELECT stock FROM product WHERE id=1 FOR UPDATE;  -- 5 (잠금 읽기는 최신 값)
COMMIT;
\`\`\`

**실험 2 — READ COMMITTED 로 바꾸면**

\`\`\`sql
-- A
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;
START TRANSACTION;
SELECT stock FROM product WHERE id=1;  -- B 가 값을 바꾸고 커밋하면, 다시 읽을 때 바뀐 값이 보임
\`\`\`

**실험 3 — Lost Update 와 잠금 대기**

\`\`\`sql
-- A                                         -- B
START TRANSACTION;                           START TRANSACTION;
SELECT stock FROM product WHERE id=1 FOR UPDATE;
                                             SELECT stock FROM product WHERE id=1 FOR UPDATE;  -- 대기!
UPDATE product SET stock = stock - 1 WHERE id=1;
COMMIT;                                      -- 이제 B 가 풀리고 줄어든 값을 읽음
\`\`\`

Prisma 에서 \`new PrismaClient({ log: ['query'] })\` 를 켜고 위 \`order\` 함수를 실행하면
\`SET TRANSACTION ISOLATION LEVEL ...\` → \`BEGIN\` → \`UPDATE ... SET stock = stock - ?\` → \`COMMIT\` 순서로 나가는 것도 확인할 수 있습니다.`
  },
  initialFiles: [
    {
      name: 'schema.prisma',
      path: 'prisma/schema.prisma',
      language: 'prisma',
      readonly: true,
      content: `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model Product {
  id     Int     @id @default(autoincrement())
  name   String
  stock  Int
  orders Order[]
}

model Order {
  id        Int     @id @default(autoincrement())
  productId Int
  quantity  Int
  product   Product @relation(fields: [productId], references: [id])
}
`
    },
    {
      name: 'server.ts',
      path: 'server.ts',
      language: 'typescript',
      content: `import { Prisma, PrismaClient } from '@prisma/client'

const prisma = new PrismaClient({ log: ['query'] })

export async function order(productId: number, quantity: number) {
  // TODO: 트랜잭션을 열고 isolationLevel 을 지정하세요.
  // TODO: 주문을 만들고, 재고를 decrement 로 원자적으로 줄이세요.
}

// TODO: MySQL(InnoDB) 의 기본 격리 수준을 주석으로 적으세요.
`
    }
  ],
  validator: {
    staticChecks: [
      {
        type: 'regex',
        target: 'server.ts',
        pattern: /\$transaction\s*\(\s*async/,
        message: '콜백(interactive) 방식의 prisma.$transaction(async (tx) => ...) 을 사용해야 합니다.'
      },
      {
        type: 'regex',
        target: 'server.ts',
        pattern: /isolationLevel\s*:\s*Prisma\.TransactionIsolationLevel\.(ReadUncommitted|ReadCommitted|RepeatableRead|Serializable)\b/,
        message: '$transaction 두 번째 인자에 isolationLevel: Prisma.TransactionIsolationLevel.<수준> 을 지정해야 합니다.'
      },
      {
        type: 'regex',
        target: 'server.ts',
        pattern: /stock\s*:\s*\{\s*decrement\s*:/,
        message: '재고는 stock: { decrement: quantity } 로 원자적으로 줄여야 합니다 (읽고-계산-덮어쓰기는 Lost Update 가 생깁니다).'
      },
      {
        type: 'regex',
        target: 'server.ts',
        pattern: /\/\/[^\n]*(REPEATABLE[\s_-]?READ|RepeatableRead)/i,
        message: 'MySQL(InnoDB) 의 기본 격리 수준을 // 주석으로 적어야 합니다.'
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
        '`$transaction` 의 첫 인자는 `async (tx) => { ... }` 콜백, 두 번째 인자는 `{ isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead }` 같은 옵션 객체입니다.'
    },
    {
      level: 2,
      content: `채점 항목:
- 콜백(interactive) 방식의 prisma.$transaction(async (tx) => ...) 을 사용해야 합니다.
- isolationLevel: Prisma.TransactionIsolationLevel.<수준> 을 지정해야 합니다.
- 재고는 stock: { decrement: quantity } 로 줄여야 합니다.
- MySQL(InnoDB) 의 기본 격리 수준을 // 주석으로 적어야 합니다.`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// server.ts
import { Prisma, PrismaClient } from '@prisma/client'

const prisma = new PrismaClient({ log: ['query'] })

export async function order(productId: number, quantity: number) {
  return prisma.$transaction(
    async (tx) => {
      const created = await tx.order.create({ data: { productId, quantity } })
      // UPDATE Product SET stock = stock - ? WHERE id = ? — DB 가 직접 계산하므로 Lost Update 가 없습니다.
      await tx.product.update({
        where: { id: productId },
        data: { stock: { decrement: quantity } }
      })
      return created
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead }
  )
}

// MySQL(InnoDB) 의 기본 격리 수준은 REPEATABLE READ (PostgreSQL 은 READ COMMITTED)
`
    }
  ]
}
