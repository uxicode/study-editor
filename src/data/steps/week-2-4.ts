import type { CurriculumStep } from '@/types/curriculum'

export const week_2_4: CurriculumStep = {
  id: 'week-2-4',
  title: '1주차 · 외래키와 1:N 관계',
  order: 13,
  category: 'relations',
  content: {
    mission:
      '`posts` 테이블을 만들고 `user_id INT NOT NULL` 컬럼을 추가한 뒤, `users(id)` 를 참조하는 외래키 제약 (`ON DELETE CASCADE`) 을 작성하세요.',
    theory: `
      ## 1. 풀고 싶은 문제: "이 글은 누가 썼지?"

      게시판에는 **사용자**와 **글**이 있습니다. 그래서 표(테이블)를 두 개 만듭니다.
      그런데 글마다 "누가 썼는지" 도 알아야 합니다.

      이때 글에 작성자의 이름과 이메일을 통째로 베껴 적지 않고, **작성자의 번호(id) 하나만** 적습니다.

      **users 테이블 (사용자 목록)**

      | id | name   |
      |----|--------|
      | 1  | 김철수 |
      | 2  | 이영희 |

      **posts 테이블 (글 목록)**

      | id | user_id | title      |
      |----|---------|------------|
      | 1  | 1       | 첫 글      |
      | 2  | 1       | 두 번째 글 |
      | 3  | 2       | 안녕하세요 |

      \`posts\` 의 \`user_id\` 는 **"이 글을 쓴 사람의 번호"** 입니다.

      - "첫 글" 의 \`user_id\` 는 1 → \`users\` 에서 1번을 찾으면 김철수
      - "안녕하세요" 의 \`user_id\` 는 2 → 2번은 이영희

      헷갈리기 쉬운 점: \`posts\` 의 \`id\` 는 **글 번호**이고, \`user_id\` 는 **글쓴이 번호**입니다.

      ## 2. 그냥 번호만 적으면 생기는 사고

      \`user_id\` 는 겉보기에는 평범한 숫자 칸입니다. 아무 장치가 없으면 이런 일이 가능합니다.

      - 사용자는 1번, 2번뿐인데 \`user_id = 999\` 인 글이 저장됨 → **999번이 누구인지 아무도 모름**
      - 김철수를 삭제했는데 김철수의 글은 남음 → **주인 없는 글**이 생김

      이런 사고를 DB 가 알아서 막게 하는 장치가 **외래키(FOREIGN KEY)** 입니다.
      "외래" 는 "바깥의" 라는 뜻으로, **다른 테이블의 번호를 가져다 쓰는 칸**이라고 생각하면 됩니다.

      ## 3. user_id 를 이미 만들었는데, FOREIGN KEY 줄은 왜 또 쓰나요?

      \`\`\`sql
      user_id INT NOT NULL,                        -- (가) 칸을 만든다
      FOREIGN KEY (user_id) REFERENCES users(id)   -- (나) 그 칸의 값을 users.id 와 대조한다
      \`\`\`

      - **(가)만 있으면** DB 는 "정수인가, 비어 있지 않은가" 만 봅니다. 사용자가 1번, 2번뿐이어도 \`user_id = 999\` 인 글이 저장됩니다.
      - **(나)가 있으면** 글을 저장할 때마다 DB 가 \`users\` 의 \`id\` 에 그 번호가 있는지 찾아보고, 없으면 거부합니다. (\`ERROR 1452\`)
      - **이름만으로는 연결되지 않습니다.** 칸 이름이 \`user_id\` 라고 해서 DB 가 \`users\` 의 번호라고 짐작하지 않습니다. 그걸 알려주는 줄이 (나)입니다.

      ## 4. FOREIGN KEY 한 줄 끊어 읽기

      \`\`\`sql
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      \`\`\`

      | 코드 | 뜻 |
      |------|----|
      | \`FOREIGN KEY\` | 다른 테이블과 잇는 연결을 선언한다 |
      | \`(user_id)\` | **내 쪽** 칸: \`posts.user_id\` |
      | \`REFERENCES\` | 이 값은 다음에 적는 곳을 가리킨다 |
      | \`users\` \`(id)\` | **상대** 테이블과 칸: \`users.id\` |
      | \`ON DELETE\` | 그 사용자가 삭제되는 순간에 |
      | \`CASCADE\` | 그 사람의 글도 같이 삭제한다 |

      ## 5. 전체 코드 한 줄씩 읽기

      \`\`\`sql
      -- 먼저 사용자 테이블을 만듭니다 (가리킴을 당하는 쪽)
      CREATE TABLE users (
        id    INT          AUTO_INCREMENT PRIMARY KEY,  -- 사용자 번호 (자동으로 1, 2, 3 ...)
        email VARCHAR(255) NOT NULL UNIQUE,             -- 이메일 (필수, 중복 불가)
        name  VARCHAR(100) NOT NULL                     -- 이름 (필수)
      );

      -- 그다음 글 테이블을 만듭니다 (가리키는 쪽)
      CREATE TABLE posts (
        id      INT          AUTO_INCREMENT PRIMARY KEY, -- 글 번호
        user_id INT          NOT NULL,                   -- 글쓴이 번호 (비워둘 수 없음)
        title   VARCHAR(255) NOT NULL,                   -- 제목 (필수)
        content TEXT,                                    -- 본문 (없어도 됨)

        -- 위에서 만든 user_id 의 값은 users.id 에 있는 번호여야 합니다
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      \`\`\`

      - \`user_id INT NOT NULL\` 은 **칸을 만드는 줄**이고, \`FOREIGN KEY ...\` 는 **그 칸의 값을 users.id 와 대조하게 하는 줄**입니다. 둘 다 있어야 합니다.
      - \`users\` 를 **먼저** 만들어야 합니다. 아직 없는 테이블은 가리킬 수 없습니다.
      - \`user_id\` 와 \`users.id\` 는 **같은 타입**(둘 다 \`INT\`)이어야 합니다.

      ## 6. 실제로 어떻게 동작하나

      \`users\` 에 1번 김철수, 2번 이영희가 있고, 글은 위 표처럼 3개라고 합시다.

      **상황 A: 있는 사용자로 글쓰기 → 성공**

      \`\`\`sql
      INSERT INTO posts (user_id, title) VALUES (2, '새 글');
      \`\`\`

      **상황 B: 없는 사용자로 글쓰기 → 거부**

      \`\`\`sql
      INSERT INTO posts (user_id, title) VALUES (999, '유령 글');
      -- ERROR 1452: 999번 사용자가 없어서 저장할 수 없음
      \`\`\`

      **상황 C: 김철수(1번) 삭제 → 김철수의 글도 함께 삭제**

      \`\`\`sql
      DELETE FROM users WHERE id = 1;
      \`\`\`

      삭제하는 명령은 \`users\` 에만 내렸지만, \`posts\` 에서 \`user_id = 1\` 이던 "첫 글", "두 번째 글" 도 자동으로 사라집니다.
      이영희의 글은 그대로 남습니다.

      반대로 **글을 삭제해도 사용자는 삭제되지 않습니다.** 방향은 사용자 → 글 한쪽뿐입니다.

      ## 7. "1:N 관계" 라는 말

      - 사용자 **1명**은 글을 **여러 개(N개)** 쓸 수 있습니다.
      - 글 **1개**의 글쓴이는 **1명**입니다.

      이런 사이를 **1:N(일대다) 관계**라고 합니다. 외래키는 항상 **여러 개 쪽(N), 즉 posts** 에 둡니다.
      사용자 칸에 글 번호 여러 개를 넣을 수는 없지만, 글마다 글쓴이 번호 하나를 적는 것은 쉽기 때문입니다.

      문서에서는 \`users\` 를 **부모 테이블**, \`posts\` 를 **자식 테이블**이라고 부릅니다. 가리킴을 당하는 쪽이 부모입니다.

      ## 8. 더 알아두기 (연습 스텝에서 사용)

      \`ON DELETE\` 뒤에는 \`CASCADE\` 말고 다른 선택도 쓸 수 있습니다. 김철수를 삭제하려 할 때를 기준으로 비교합니다.

      | 옵션 | 김철수의 글은? |
      |------|----------------|
      | \`CASCADE\` | 글도 함께 삭제 |
      | \`SET NULL\` | 글은 남고 \`user_id\` 만 비워짐(NULL). 이때 \`user_id\` 에 \`NOT NULL\` 을 붙이면 안 됨 |
      | \`RESTRICT\` | 글이 있으니 김철수 삭제를 거부 (\`ERROR 1451\`) |

      아무것도 안 적으면 MySQL 에서는 \`RESTRICT\` 처럼 동작합니다.

      외래키 규칙에 이름을 붙이고 싶으면 앞에 \`CONSTRAINT 이름\` 을 적습니다. 에러 메시지에 이 이름이 나와 원인을 찾기 쉽습니다.

      \`\`\`sql
      CONSTRAINT fk_posts_user FOREIGN KEY (user_id) REFERENCES users(id)
      \`\`\`
    `,
    objectives: [
      'user_id 같은 번호 칸으로 두 테이블이 연결되는 원리 이해하기',
      'FOREIGN KEY ... REFERENCES ... 를 우리말로 읽을 수 있기',
      'ON DELETE CASCADE 가 무엇을 삭제하는지 설명할 수 있기',
      '1:N 관계에서 외래키를 N 쪽 테이블에 두는 이유 이해하기'
    ],
    exercise: `
1. \`posts\` 테이블을 새로 만드세요.
   - \`id INT AUTO_INCREMENT PRIMARY KEY\`
   - \`user_id INT NOT NULL\`
   - \`title VARCHAR(255) NOT NULL\`
   - \`content TEXT\`
2. 테이블 정의 마지막에 \`FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE\` 를 추가하세요.
    `.trim(),
    expectedOutput: 'FK 1, ON DELETE 1',
    localPractice: `> \`INSERT\` / \`SELECT\` / \`DELETE\` 는 아직 배우기 전입니다. **Step 1 실습의 '실습용 최소 문법'** 표를 보고 그대로 따라 치세요. 정식 학습은 "기본 쿼리" 스텝(Step 21)에서 합니다.

\`users\` 와 \`posts\` 를 만든 뒤 외래키가 실제로 데이터를 지키는지 확인하세요.

\`\`\`sql
INSERT INTO users (email, name) VALUES ('a@test.com', 'A');
INSERT INTO posts (user_id, title) VALUES (1, 'hello');   -- 성공
INSERT INTO posts (user_id, title) VALUES (999, 'ghost'); -- ERROR 1452
\`\`\`

\`ERROR 1452\` 는 "존재하지 않는 부모를 참조하는 자식 행" 을 막은 것입니다.

**ON DELETE 동작 비교**

1. 현재 정의(\`ON DELETE CASCADE\`)에서 \`DELETE FROM users WHERE id = 1;\` 후 \`SELECT * FROM posts;\` 를 확인하세요. 글도 함께 사라집니다.
2. \`posts\` 를 \`DROP\` 하고 \`ON DELETE CASCADE\` 를 뺀 채 다시 만드세요. 사용자와 글을 넣은 뒤 같은 \`DELETE\` 를 실행하면 \`ERROR 1451\` 입니다.
3. 참조되는 \`users\` 를 \`DROP TABLE users;\` 하면 \`ERROR 3730\` 입니다. 자식 \`posts\` 를 먼저 지워야 합니다.

\`SHOW CREATE TABLE posts;\` 에서 \`CONSTRAINT ... FOREIGN KEY\` 가 어떻게 기록되는지도 읽어 보세요.
    `.trim()
  },
  initialFiles: [
    {
      name: 'schema.sql',
      path: 'schema.sql',
      language: 'sql',
      content: `CREATE TABLE users (
  id    INT          AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  name  VARCHAR(100) NOT NULL
);

-- TODO: posts 테이블을 만들고 users(id) 를 참조하는 FOREIGN KEY 를 추가하세요.
`
    }
  ],
  validator: {
    staticChecks: [
      {
        type: 'regex',
        target: 'schema.sql',
        pattern: /CREATE\s+TABLE\s+`?posts`?/i,
        message: 'posts 테이블을 생성해야 합니다.'
      },
      {
        type: 'regex',
        target: 'schema.sql',
        pattern: /FOREIGN\s+KEY\s*\(\s*user_id\s*\)/i,
        message: 'FOREIGN KEY (user_id) 정의가 필요합니다.'
      },
      {
        type: 'regex',
        target: 'schema.sql',
        pattern: /REFERENCES\s+`?users`?\s*\(\s*id\s*\)/i,
        message: 'REFERENCES users(id) 가 필요합니다.'
      },
      {
        type: 'regex',
        target: 'schema.sql',
        pattern: /ON\s+DELETE\s+CASCADE/i,
        message: 'ON DELETE CASCADE 동작을 명시해야 합니다.'
      }
    ],
    dynamicChecks: [
      {
        type: 'result',
        test: (result: unknown) => Boolean((result as { success?: boolean }).success),
        message: 'SQL 이 정상적으로 분석되어야 합니다.'
      }
    ]
  },
  hints: [
    {
      level: 1,
      content: 'FK 는 컬럼 정의 마지막에 `FOREIGN KEY (자식컬럼) REFERENCES 부모테이블(부모컬럼)` 형태로 적습니다.'
    },
    {
      level: 2,
      content: '`ON DELETE CASCADE` 는 부모가 지워질 때 자식도 자동 삭제됩니다. `user_id` 타입은 `users.id` 와 같은 `INT` 여야 하고, FK 는 "N" 쪽인 `posts` 에 둡니다.'
    },
    {
      level: 3,
      content: '정답 SQL 예시입니다.',
      codeSnippet: `CREATE TABLE users (
  id    INT          AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  name  VARCHAR(100) NOT NULL
);

CREATE TABLE posts (
  id      INT          AUTO_INCREMENT PRIMARY KEY,
  user_id INT          NOT NULL,
  title   VARCHAR(255) NOT NULL,
  content TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
`
    }
  ]
}
