import type { CurriculumStep } from '@/types/curriculum'

export const test_5_4: CurriculumStep = {
  id: 'test-5-4',
  title: '고급 · 커버리지 (설정과 숫자의 함정)',
  order: 1044,
  category: 'advanced',
  content: {
    mission:
      '`vitest.config.ts` 에 v8 커버리지와 최소 기준(thresholds)을 설정하고, `package.json` 에 커버리지를 측정하는 `test:coverage` 스크립트를 추가하세요.',
    theory: `
      ## 커버리지

      **커버리지는 테스트를 돌리는 동안 실행된 코드의 비율입니다.**

      | 지표 | 뜻 |
      |---|---|
      | Lines | 실행된 줄의 비율 |
      | Branches | \`if\` · \`? :\` · \`??\` 의 갈래 중 실행된 비율 |
      | Functions | 한 번이라도 불린 함수의 비율 |
      | Statements | 실행된 문장의 비율 |

      ## 설정

      \`\`\`bash
      npm install -D @vitest/coverage-v8
      \`\`\`

      \`\`\`ts
      export default defineConfig({
        test: {
          coverage: {
            provider: 'v8',
            include: ['src/**/*.ts'],
            exclude: ['src/**/*.test.ts'],
            reporter: ['text', 'html'],
            thresholds: { lines: 80, branches: 80 },
          },
        },
      })
      \`\`\`

      - \`provider: 'v8'\`: Node 가 기본으로 가진 측정 기능을 씁니다. 별도 코드 변환이 없어 빠릅니다.
      - \`reporter: ['text', 'html']\`: 터미널에 표를 보여 주고, \`coverage/index.html\` 에 줄 단위 보고서를 만듭니다.
      - **\`thresholds\`**: 이 비율보다 낮으면 **테스트 명령이 실패**합니다. CI 에서 커버리지가 떨어지는 변경을 막을 때 씁니다.

      \`\`\`bash
      npx vitest run --coverage
      \`\`\`

      ## 숫자의 함정

      **커버리지는 "실행됐는가" 만 셉니다. "확인했는가" 는 세지 않습니다.**

      \`\`\`ts
      test('커버리지 100%', () => {
        calcOrderTotal([{ price: 60000, quantity: 1 }])
        calcOrderTotal([{ price: 1000, quantity: 1 }], { type: 'amount', value: 5000 })
        // expect 가 하나도 없다
      })
      \`\`\`

      이 테스트는 모든 줄을 실행해서 커버리지를 크게 올리지만, 결과가 틀려도 절대 실패하지 않습니다.
      이 코스의 채점이 "버그를 심은 코드에서 실패하는가" 를 본 이유가 이것입니다. 이 방식을 **뮤테이션 테스트**라고 부르고, Stryker 같은 도구로 실제 프로젝트에도 쓸 수 있습니다.

      ## 커버리지를 쓰는 법

      | 하기 | 하지 않기 |
      |---|---|
      | HTML 보고서에서 **빨간 줄(실행 안 된 코드)** 을 찾아 빠진 테스트를 떠올린다 | 숫자를 올리려고 expect 없는 테스트를 추가한다 |
      | 기준은 팀이 지킬 수 있는 수준(70~80%)으로 둔다 | 100% 를 목표로 설정 파일 · 타입 정의까지 테스트한다 |
      | Branches 를 같이 본다 (\`if\` 의 한쪽만 테스트한 곳을 찾음) | Lines 만 본다 |

      ## 채점 방식

      커버리지 측정은 브라우저에서 할 수 없어서 **설정 모양을 검사**합니다. 아래 실습으로 실제 보고서를 열어 보세요.
    `,
    objectives: [
      'Lines · Branches · Functions · Statements 의 뜻 설명하기',
      'v8 커버리지와 thresholds 설정하기',
      '커버리지가 높아도 테스트가 약할 수 있는 이유 설명하기',
      'HTML 보고서로 빠진 테스트 찾기'
    ],
    exercise: `
1. \`vitest.config.ts\` 의 \`test.coverage\` 에 \`provider: 'v8'\`, \`include\`, \`reporter\` 를 설정하세요.
2. \`thresholds\` 로 \`lines\` 와 \`branches\` 의 최소 비율(예: 80)을 정하세요.
3. \`package.json\` 의 \`scripts\` 에 \`"test:coverage": "vitest run --coverage"\` 를 추가하세요.
    `.trim(),
    expectedOutput: "coverage: { provider: 'v8', thresholds: { lines, branches } } + test:coverage 스크립트",
    localPractice: `앞 스텝에서 만든 \`vitest-practice\` 폴더(묶음 1 실습)에서 해 봅니다. Cursor · VS Code 의 내장 터미널에서 실행합니다.

### 1. 설치

\`\`\`bash
npm install -D @vitest/coverage-v8
\`\`\`

### 2. 설정

에디터의 \`vitest.config.ts\` 와 \`package.json\` 의 \`scripts\` 를 그대로 옮깁니다.

### 3. 실행

\`\`\`bash
npm run test:coverage
\`\`\`

- 터미널에 파일별 % 표가 나옵니다.
- \`coverage/index.html\` 을 브라우저로 열면 줄마다 실행 여부가 색으로 보입니다. **빨간 줄**이 테스트가 한 번도 지나가지 않은 코드입니다.

### 4. 함정 확인

\`expect\` 를 모두 지운 테스트로 다시 실행해 보세요. 커버리지 숫자는 그대로인데, 구현에 버그를 넣어도 테스트가 통과합니다.

### 5. 기준 미달 확인

\`thresholds.lines\` 를 \`100\` 으로 올리고 실행하면, 테스트가 모두 통과해도 명령이 실패(\`ERROR: Coverage for lines ... does not meet\`)하는 것을 볼 수 있습니다.`,
    localPracticeKind: 'node'
  },
  initialFiles: [
    {
      name: 'vitest.config.ts',
      path: 'vitest.config.ts',
      language: 'typescript',
      content: `import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // TODO: v8 커버리지 설정 (측정 대상 · 보고서 형식 · 최소 기준)
  },
})
`
    },
    {
      name: 'package.json',
      path: 'package.json',
      language: 'json',
      content: `{
  "name": "vitest-practice",
  "type": "module",
  "scripts": {
    "test": "vitest run"
  },
  "devDependencies": {
    "@vitest/coverage-v8": "^2.1.9",
    "vitest": "^2.1.9"
  }
}
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      {
        type: 'regex',
        target: 'vitest.config.ts',
        pattern: /coverage\s*:\s*\{[\s\S]*?provider\s*:\s*['"]v8['"]/,
        message: "test.coverage 에 provider: 'v8' 을 설정하세요."
      },
      {
        type: 'regex',
        target: 'vitest.config.ts',
        pattern: /thresholds\s*:\s*\{[\s\S]*?\b(lines|branches)\s*:\s*\d+/,
        message: 'thresholds 에 lines · branches 의 최소 비율을 정하세요.'
      },
      { type: 'regex', target: 'vitest.config.ts', pattern: /\bbranches\s*:\s*\d+/, message: 'Branches 기준도 같이 정하세요. (if 의 한쪽만 테스트한 곳을 찾아 줍니다)' },
      { type: 'regex', target: 'vitest.config.ts', pattern: /reporter\s*:\s*\[[^\]]*['"]html['"]/, message: "reporter 에 'html' 을 넣어 줄 단위 보고서를 만드세요." },
      {
        type: 'regex',
        target: 'package.json',
        pattern: /"test:coverage"\s*:\s*"vitest run --coverage"/,
        message: 'scripts 에 "test:coverage": "vitest run --coverage" 를 추가하세요.'
      }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: "설정은 `test` 안의 `coverage: { provider: 'v8', ... }` 입니다. 이론의 예시를 그대로 써도 됩니다."
    },
    {
      level: 2,
      content: '`thresholds` 는 `coverage` 안에 둡니다: `coverage: { ..., thresholds: { lines: 80, branches: 80 } }`. 밖에 두면 적용되지 않습니다.'
    },
    {
      level: 3,
      content: '정답 예시입니다. 두 파일 모두 적용됩니다.',
      codeSnippet: `// vitest.config.ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts'],
      reporter: ['text', 'html'],
      thresholds: {
        lines: 80,
        branches: 80,
      },
    },
  },
})

// package.json
{
  "name": "vitest-practice",
  "type": "module",
  "scripts": {
    "test": "vitest run",
    "test:coverage": "vitest run --coverage"
  },
  "devDependencies": {
    "@vitest/coverage-v8": "^2.1.9",
    "vitest": "^2.1.9"
  }
}
`
    }
  ]
}
