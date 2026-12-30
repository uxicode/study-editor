import type { CurriculumStep } from '@/types/curriculum'
import { cicdLocalPractice } from './cicd-shared'
import { CMD_EXEC_RULE, DOCKERFILE, DOCKERIGNORE, DOCKER_GRADING_NOTE, DOCKER_LOCAL_STEPS, ignoreLines } from './cicd-docker-shared'
import { SERVER_JS } from './cicd-4-1'

const GOOD_DOCKERFILE = `FROM node:22
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "src/server.js"]`

const DOCKERIGNORE_ANSWER = `node_modules
.git
.env
**/*.md
coverage`

export const cicd_4_2: CurriculumStep = {
  id: 'cicd-4-2',
  title: 'CD: Docker 이미지 · 레이어 캐시와 .dockerignore',
  order: 2042,
  category: 'advanced',
  content: {
    mission:
      '이 `Dockerfile` 은 소스 한 줄만 고쳐도 `npm ci` 를 처음부터 다시 실행합니다. 명령 순서를 바꿔 패키지가 그대로면 `npm ci` 층을 캐시로 쓰게 하고, `.dockerignore` 로 `node_modules` · `.env` · 문서 파일을 빌드에서 빼세요.',
    theory: `
      ## 레이어

      **Dockerfile 의 명령(\`RUN\` · \`COPY\` 등) 하나가 이미지의 층(레이어) 하나가 됩니다. Docker 는 층을 저장해 두었다가, 같은 명령 · 같은 입력이면 다시 실행하지 않고 저장한 층(캐시)을 씁니다.**

      ## 캐시가 깨지는 규칙

      1. \`COPY\` · \`ADD\` 는 **복사할 파일 내용**이 바뀌면 그 층부터 다시 만듭니다.
      2. 한 층이 다시 만들어지면 **그 아래 모든 층도 다시 실행**합니다.
      3. Dockerfile 자체를 고치면 고친 줄부터 다시 실행합니다(이 앱은 첫 줄부터로 계산합니다).

      ## 순서가 왜 중요한가

      \`\`\`dockerfile
      # ✗ 소스 한 줄만 바뀌어도 COPY . . 부터 깨져서 npm ci 를 다시 실행 (수십 초 ~ 수 분)
      COPY . .
      RUN npm ci --omit=dev

      # ✓ 패키지 목록만 먼저 복사 → 소스만 바뀌면 npm ci 층은 캐시
      COPY package*.json ./
      RUN npm ci --omit=dev
      COPY . .
      \`\`\`

      | 바뀐 파일 | ✗ 순서 | ✓ 순서 |
      |---|---|---|
      | \`src/server.js\` | \`COPY . .\` 부터 → npm ci 다시 실행 | \`COPY . .\` 부터 → npm ci 캐시 |
      | \`package.json\` | \`COPY . .\` 부터 | \`COPY package*.json\` 부터 (패키지가 바뀌었으니 다시 설치가 맞음) |

      **자주 바뀌는 것일수록 아래에** 둡니다.

      ## 빌드 컨텍스트와 .dockerignore

      **빌드 컨텍스트는 \`docker build .\` 의 \`.\` 폴더 전체이고, \`COPY\` 는 이 안의 파일만 복사할 수 있습니다.** \`.dockerignore\` 에 적은 파일은 컨텍스트에서 빠집니다.

      \`\`\`
      node_modules
      .git
      .env
      **/*.md
      \`\`\`

      | 패턴 | 빼는 이유 |
      |---|---|
      | \`node_modules\` | 내 컴퓨터(macOS · Windows)용으로 설치된 패키지가 \`COPY . .\` 로 들어가 리눅스용 설치 결과를 덮어쓰면 안 됩니다. 크기도 큽니다 |
      | \`.git\` | 커밋할 때마다 바뀌어서 캐시를 깨고, 이미지에 필요 없습니다 |
      | \`.env\` | 비밀번호 같은 비밀 값이 이미지에 들어가면, 이미지를 받은 누구나 꺼내 볼 수 있습니다 |
      | \`**/*.md\` | 문서만 바뀌었을 때 다시 빌드하지 않게 합니다 |

      - 패턴은 **빌드 컨텍스트 맨 위 기준**입니다. \`*.md\` 는 맨 위의 \`README.md\` 만, \`**/*.md\` 는 모든 폴더의 \`.md\` 를 뺍니다.
      - \`!\` 로 시작하면 다시 포함합니다. 예: \`!README.md\`.
    `,
    objectives: [
      '레이어 캐시가 깨지는 규칙(COPY 입력 · 그 아래 층) 설명하기',
      'package*.json 을 먼저 복사하는 이유 설명하기',
      '빌드 컨텍스트와 .dockerignore 의 역할 설명하기',
      'node_modules · .env 를 빼야 하는 이유 설명하기'
    ],
    exercise: `
1. \`Dockerfile\` 에서 \`COPY package*.json ./\` → \`RUN npm ci --omit=dev\` → \`COPY . .\` 순서가 되게 고치세요.
2. \`.dockerignore\` 에 \`node_modules\`, \`.git\`, \`.env\`, \`**/*.md\` 를 한 줄씩 적으세요.
    `.trim(),
    expectedOutput: '소스만 바뀜: COPY . . 부터(npm ci 캐시) / package.json 바뀜: COPY package*.json 부터 / 문서 · node_modules 만 바뀜: 모두 캐시',
    localPractice: cicdLocalPractice(DOCKER_LOCAL_STEPS),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'Dockerfile',
      path: DOCKERFILE,
      language: 'dockerfile',
      content: `# TODO: 소스만 바뀌었을 때 npm ci 를 다시 실행하지 않도록 순서를 고치세요.
FROM node:22
WORKDIR /app
COPY . .
RUN npm ci --omit=dev
EXPOSE 3000
CMD ["node", "src/server.js"]
`
    },
    {
      name: '.dockerignore',
      path: DOCKERIGNORE,
      language: 'plaintext',
      content: `# TODO: 빌드 컨텍스트에서 뺄 파일을 한 줄에 하나씩 적으세요.
#   node_modules, .git, .env, 모든 폴더의 .md 파일
`
    },
    { name: 'server.js', path: 'src/server.js', language: 'javascript', readonly: true, content: SERVER_JS }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    workflow: {
      kind: 'dockerfile',
      file: DOCKERFILE,
      scenarios: [
        { scenario: { name: '소스만 바뀜', changedFiles: ['src/server.js'] }, expect: { rebuildFrom: { instruction: 'COPY . .' } } },
        { scenario: { name: 'package.json 이 바뀜', changedFiles: ['package.json', 'package-lock.json'] }, expect: { rebuildFrom: { instruction: 'COPY package' } } },
        { scenario: { name: 'README 만 바뀜', changedFiles: ['README.md'] }, expect: { rebuildFrom: null } },
        { scenario: { name: 'docs 폴더의 문서만 바뀜', changedFiles: ['docs/api.md'] }, expect: { rebuildFrom: null } },
        { scenario: { name: '내 컴퓨터의 node_modules 만 바뀜', changedFiles: ['node_modules/.package-lock.json', 'node_modules/fastify/package.json'] }, expect: { rebuildFrom: null } },
        { scenario: { name: '.env 만 바뀜', changedFiles: ['.env'] }, expect: { rebuildFrom: null } }
      ],
      rules: [
        {
          message: '.dockerignore 에 node_modules 를 적으세요.',
          check: (_df, ctx) => ignoreLines(ctx.dockerignore).some((line) => /^(\*\*\/)?node_modules\/?$/.test(line))
        },
        {
          message: '.dockerignore 에 .env 를 적으세요. 비밀 값이 이미지에 들어가면 이미지를 받은 누구나 볼 수 있습니다.',
          check: (_df, ctx) => ignoreLines(ctx.dockerignore).some((line) => /^(\*\*\/)?\.env(\*|\..*)?$/.test(line))
        },
        {
          message: '.dockerignore 에 .git 을 적으세요.',
          check: (_df, ctx) => ignoreLines(ctx.dockerignore).some((line) => /^\.git\/?$/.test(line))
        },
        CMD_EXEC_RULE
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`COPY . .` 를 `RUN npm ci` 아래로 내리고, 그 위에 `COPY package*.json ./` 를 넣습니다. `.dockerignore` 의 `*.md` 는 맨 위 폴더만 해당합니다 — docs 폴더까지 빼려면 `**/*.md` 를 씁니다.'
    },
    {
      level: 2,
      content: `${DOCKER_GRADING_NOTE}

이 스텝의 시나리오:
- 소스만 바뀜 → COPY . . 부터 (npm ci 는 캐시)
- package.json 이 바뀜 → COPY package*.json 부터
- README · docs 문서 · node_modules · .env 만 바뀜 → 모두 캐시 (.dockerignore 로 빠짐)`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# Dockerfile
${GOOD_DOCKERFILE}

# .dockerignore
${DOCKERIGNORE_ANSWER}
`
    }
  ]
}
