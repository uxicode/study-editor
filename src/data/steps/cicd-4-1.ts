import type { CurriculumStep } from '@/types/curriculum'
import { cicdLocalPractice } from './cicd-shared'
import { CMD_EXEC_RULE, DOCKERFILE, DOCKER_GRADING_NOTE, DOCKER_LOCAL_STEPS, hasInstruction } from './cicd-docker-shared'

export const SERVER_JS = `import Fastify from 'fastify'

const app = Fastify({ logger: true })
app.get('/health', async () => ({ ok: true }))

// 컨테이너 밖에서 접속하려면 0.0.0.0 에서 기다려야 한다 (localhost 만 쓰면 컨테이너 안에서만 접속됨)
await app.listen({ port: 3000, host: '0.0.0.0' })
`

export const cicd_4_1: CurriculumStep = {
  id: 'cicd-4-1',
  title: 'CD: Docker 이미지 · Dockerfile 기초',
  order: 2041,
  category: 'advanced',
  content: {
    mission:
      'Fastify 백엔드(`src/server.js`)를 실행하는 `Dockerfile` 을 작성하세요. Node 22 이미지에서 `/app` 폴더에 패키지를 설치하고 소스를 복사한 뒤, 3000 번 포트로 서버를 실행합니다.',
    theory: `
      ## 이미지와 컨테이너

      - **이미지는 앱 실행에 필요한 파일(OS 일부 · Node · 패키지 · 코드)을 묶어 둔 읽기 전용 꾸러미입니다.**
      - **컨테이너는 이미지를 실행한 것입니다.** 같은 이미지로 컨테이너를 여러 개 띄울 수 있습니다.

      이미지로 배포하면 "내 컴퓨터에선 되는데 서버에선 안 됨" 이 줄어듭니다. 서버에는 Docker 만 있으면 되고, Node 버전 · 패키지가 이미지 안에 들어 있습니다.

      ## Dockerfile

      **Dockerfile 은 이미지를 만드는 명령을 위에서부터 차례로 적은 파일입니다.**

      \`\`\`dockerfile
      # 시작 이미지: Node 22 가 설치된 리눅스
      FROM node:22
      # 이후 명령의 작업 폴더 (없으면 만든다)
      WORKDIR /app
      # package.json · package-lock.json 을 /app 으로 복사
      COPY package*.json ./
      # 이미지를 만들 때 실행: 실행에 필요한 패키지만 설치
      RUN npm ci --omit=dev
      # 나머지 소스 전체를 /app 으로 복사
      COPY . .
      # 이 컨테이너가 3000 번 포트를 쓴다는 표시
      EXPOSE 3000
      # 컨테이너를 시작할 때 실행할 명령
      CMD ["node", "src/server.js"]
      \`\`\`

      \`#\` 주석은 **줄 맨 앞**에서만 주석입니다. \`FROM node:22  # 설명\` 처럼 명령 뒤에 쓰면 주석이 아니라 명령의 인자로 읽힙니다(FROM 에서는 오류).

      | 명령 | 언제 실행되나 | 뜻 |
      |---|---|---|
      | \`FROM\` | 빌드 | 기반 이미지. 첫 명령이어야 합니다 |
      | \`WORKDIR\` | 빌드 | 작업 폴더 지정 |
      | \`COPY <원본> <대상>\` | 빌드 | 내 컴퓨터(빌드 컨텍스트)의 파일을 이미지로 복사 |
      | \`RUN\` | 빌드 | 명령 실행 결과를 이미지에 저장 |
      | \`EXPOSE\` | — | 쓰는 포트 표시(문서 역할). 실제 연결은 \`docker run -p\` 로 합니다 |
      | \`CMD\` | 컨테이너 시작 | 기본 실행 명령. 하나만 씁니다 |

      ## CMD 는 배열 형태로

      \`CMD ["node", "src/server.js"]\` (배열 형태)는 node 를 바로 실행합니다. \`CMD node src/server.js\` (문자열 형태)는 \`/bin/sh -c\` 를 거쳐 실행되어, 컨테이너를 멈출 때 보내는 종료 신호(SIGTERM)가 node 까지 전달되지 않습니다. 그러면 서버가 정리 작업 없이 10초 뒤 강제 종료됩니다.

      ## 컨테이너 안의 서버는 0.0.0.0 에서

      Fastify 의 \`listen\` 기본 host 는 \`localhost\` 입니다. 컨테이너의 localhost 는 컨테이너 자기 자신이라, 밖에서 \`-p 3000:3000\` 으로 연결해도 접속되지 않습니다. \`host: '0.0.0.0'\` 으로 모든 네트워크에서 받게 합니다(\`src/server.js\` 참고).

      ## 이 앱의 채점

      명령을 실제로 실행하지 않고, Dockerfile 을 읽어서 **파일이 바뀌었을 때 어느 줄부터 다시 빌드되는지** 계산합니다. 캐시 규칙은 다음 스텝에서 자세히 다룹니다.
    `,
    objectives: [
      '이미지와 컨테이너의 차이 설명하기',
      'FROM · WORKDIR · COPY · RUN · EXPOSE · CMD 의 뜻과 실행 시점 설명하기',
      'CMD 를 배열 형태로 쓰는 이유 설명하기',
      '컨테이너 안 서버가 0.0.0.0 에서 기다려야 하는 이유 설명하기'
    ],
    exercise: `
1. \`FROM node:22\`, \`WORKDIR /app\`.
2. \`COPY package*.json ./\` → \`RUN npm ci --omit=dev\` → \`COPY . .\` 순서로 적으세요.
3. \`EXPOSE 3000\` 과 \`CMD ["node", "src/server.js"]\` 를 적으세요.
    `.trim(),
    expectedOutput: 'Dockerfile 변경: 첫 줄부터 / package.json 변경: COPY package*.json 부터 / 소스 변경: COPY . . 부터 다시 빌드',
    localPractice: cicdLocalPractice(DOCKER_LOCAL_STEPS, '실행 후 다른 터미널에서 `curl localhost:3000/health` 를 실행하면 `{"ok":true}` 가 나옵니다.'),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'Dockerfile',
      path: DOCKERFILE,
      language: 'dockerfile',
      content: `# TODO: Node 22 이미지에서 시작하고 작업 폴더를 /app 으로 정하세요.

# TODO: package.json · package-lock.json 을 먼저 복사하고, 실행에 필요한 패키지만 설치하세요 (npm ci --omit=dev).

# TODO: 나머지 소스를 복사하세요.

# TODO: 3000 번 포트를 표시하고, node src/server.js 를 배열 형태 CMD 로 실행하세요.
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
        { scenario: { name: 'Dockerfile 을 고침', changedFiles: ['Dockerfile'] }, expect: { rebuildFrom: { instruction: 'FROM' } } },
        { scenario: { name: 'package.json 이 바뀜', changedFiles: ['package.json', 'package-lock.json'] }, expect: { rebuildFrom: { instruction: 'COPY package' } } },
        { scenario: { name: '소스만 바뀜', changedFiles: ['src/server.js'] }, expect: { rebuildFrom: { instruction: 'COPY . .' } } }
      ],
      rules: [
        { message: 'FROM node:22 로 시작하세요.', check: (df) => hasInstruction(df, 'FROM', /^node:22(\b|-)/) },
        { message: 'WORKDIR /app 을 적으세요.', check: (df) => hasInstruction(df, 'WORKDIR', /^\/app\/?$/) },
        { message: 'RUN npm ci 로 패키지를 설치하세요 (npm install 대신 npm ci).', check: (df) => hasInstruction(df, 'RUN', /^npm ci\b/) },
        { message: 'EXPOSE 3000 을 적으세요.', check: (df) => hasInstruction(df, 'EXPOSE', /^3000\b/) },
        CMD_EXEC_RULE,
        { message: 'CMD 로 src/server.js 를 실행하세요.', check: (df) => hasInstruction(df, 'CMD', /src\/server\.js/) }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '명령 이름은 대문자로 쓰는 것이 관례입니다(`FROM`, `RUN` …). `COPY package*.json ./` 의 `*` 는 `package.json` 과 `package-lock.json` 을 함께 고릅니다.'
    },
    {
      level: 2,
      content: `${DOCKER_GRADING_NOTE}

이 스텝의 시나리오:
- Dockerfile 을 고침 → 첫 줄(FROM)부터
- package.json 이 바뀜 → COPY package*.json 부터
- 소스만 바뀜 → COPY . . 부터`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# Dockerfile
FROM node:22
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "src/server.js"]
`
    }
  ]
}
