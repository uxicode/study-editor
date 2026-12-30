import type { CurriculumStep } from '@/types/curriculum'
import { cicdLocalPractice } from './cicd-shared'
import { CMD_EXEC_RULE, DOCKERFILE, DOCKERIGNORE, DOCKER_GRADING_NOTE, DOCKER_LOCAL_STEPS, hasInstruction, stageInstructions } from './cicd-docker-shared'

const DOCKERIGNORE_CONTENT = `node_modules
.git
.env
dist
**/*.md
`

export const cicd_4_3: CurriculumStep = {
  id: 'cicd-4-3',
  title: 'CD: Docker 이미지 · 멀티 스테이지 빌드',
  order: 2043,
  category: 'advanced',
  content: {
    mission:
      'TypeScript + Prisma 백엔드의 `Dockerfile` 을 두 단계로 나누세요. `build` 단계에서 전체 패키지를 설치해 `prisma generate` 와 `npm run build`(tsc)를 실행하고, 최종 단계는 실행에 필요한 패키지와 빌드 결과(`dist`)만 담습니다.',
    theory: `
      ## 한 단계로 만들면

      TypeScript 를 컴파일하려면 \`typescript\` · \`prisma\` 같은 **개발용 패키지(devDependencies)** 가 필요합니다. 한 단계 Dockerfile 이면 이 패키지와 \`src\` 의 \`.ts\` 원본이 최종 이미지에 그대로 남아 이미지가 커지고, 실행에 필요 없는 도구가 서버에 올라갑니다.

      ## 멀티 스테이지

      **멀티 스테이지 빌드는 \`FROM\` 을 여러 번 써서 단계를 나누고, 앞 단계의 결과 파일만 마지막 단계로 복사하는 방법입니다. 최종 이미지는 마지막 단계만 남습니다.**

      \`\`\`dockerfile
      # 1단계: 빌드 (개발용 패키지 포함)
      FROM node:22 AS build
      WORKDIR /app
      COPY package*.json ./
      RUN npm ci
      COPY . .
      RUN npx prisma generate
      RUN npm run build

      # 2단계: 실행 (최종 이미지)
      FROM node:22-slim
      WORKDIR /app
      ENV NODE_ENV=production
      RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
      COPY package*.json ./
      RUN npm ci --omit=dev
      COPY --from=build /app/dist ./dist
      COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
      EXPOSE 3000
      CMD ["node", "dist/server.js"]
      \`\`\`

      | 부분 | 뜻 |
      |---|---|
      | \`FROM ... AS build\` | 단계에 이름을 붙입니다 |
      | \`COPY --from=build <원본> <대상>\` | 내 컴퓨터가 아니라 **build 단계의 파일**을 복사합니다 |
      | \`npm ci --omit=dev\` | devDependencies 를 빼고 설치합니다 |
      | \`node:22-slim\` | 불필요한 도구를 뺀 작은 Node 이미지 |

      - Prisma 는 \`prisma generate\` 로 만든 클라이언트 코드(\`node_modules/.prisma\`)가 실행할 때 필요합니다. 최종 단계에는 \`prisma\` 개발 패키지가 없으므로 build 단계에서 만든 것을 복사합니다. schema 의 \`generator\` 에 \`output\` 을 지정해 다른 폴더에 생성했다면 그 폴더를 복사합니다.
      - Prisma 의 DB 엔진은 OpenSSL 이 필요한데 \`slim\` 이미지에는 없어서 \`apt-get install openssl\` 로 설치합니다.

      ## 캐시는 단계마다

      소스가 바뀌면 build 단계는 \`COPY . .\` 부터 다시 실행되고, 최종 단계는 그 결과를 쓰는 \`COPY --from=build\` 부터 다시 실행됩니다. 최종 단계의 \`npm ci --omit=dev\` 층은 \`package*.json\` 이 같으면 캐시를 씁니다.
    `,
    objectives: [
      '멀티 스테이지 빌드로 최종 이미지를 줄이는 이유 설명하기',
      'FROM ... AS 이름 과 COPY --from=이름 쓰기',
      'npm ci --omit=dev 로 실행용 패키지만 설치하기',
      '멀티 스테이지에서 단계별로 캐시가 깨지는 위치 설명하기'
    ],
    exercise: `
1. 첫 \`FROM\` 을 \`FROM node:22 AS build\` 로 바꾸세요. 이 단계는 지금 내용 그대로 \`npm run build\` 까지 실행합니다(\`EXPOSE\` · \`CMD\` 는 최종 단계로 옮깁니다).
2. 두 번째 단계 \`FROM node:22-slim\` 을 추가하고 \`WORKDIR /app\`, openssl 설치, \`COPY package*.json ./\`, \`RUN npm ci --omit=dev\` 를 적으세요.
3. \`COPY --from=build /app/dist ./dist\` 와 \`COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma\` 를 적으세요.
4. \`EXPOSE 3000\`, \`CMD ["node", "dist/server.js"]\`.
    `.trim(),
    expectedOutput: '소스만 바뀜: build 단계 COPY . . 부터, 최종 단계 COPY --from=build 부터 / package.json 바뀜: 두 단계 모두 COPY package*.json 부터',
    localPractice: cicdLocalPractice(DOCKER_LOCAL_STEPS, '`docker images` 로 한 단계 이미지와 멀티 스테이지 이미지의 크기(SIZE)를 비교해 보세요. 수백 MB 차이가 납니다.'),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'Dockerfile',
      path: DOCKERFILE,
      language: 'dockerfile',
      content: `# TODO: 이 단계에 build 라는 이름을 붙이세요.
FROM node:22
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build
EXPOSE 3000
CMD ["node", "dist/server.js"]

# TODO: 최종 단계(node:22-slim)를 추가하세요.
#   - openssl 설치, 실행용 패키지만 설치 (npm ci --omit=dev)
#   - build 단계의 dist 와 node_modules/.prisma 만 복사
#   - EXPOSE 3000, CMD ["node", "dist/server.js"]
`
    },
    { name: '.dockerignore', path: DOCKERIGNORE, language: 'plaintext', readonly: true, content: DOCKERIGNORE_CONTENT }
  ],
  validator: {
    staticChecks: [],
    dynamicChecks: [],
    workflow: {
      kind: 'dockerfile',
      file: DOCKERFILE,
      scenarios: [
        { scenario: { name: '소스만 바뀜 (build 단계)', changedFiles: ['src/server.ts'] }, expect: { rebuildFrom: { stage: 'build', instruction: 'COPY . .' } } },
        { scenario: { name: '소스만 바뀜 (최종 단계)', changedFiles: ['src/server.ts'] }, expect: { rebuildFrom: { instruction: 'COPY --from=build' } } },
        { scenario: { name: 'package.json 이 바뀜 (최종 단계)', changedFiles: ['package.json', 'package-lock.json'] }, expect: { rebuildFrom: { instruction: 'COPY package' } } },
        { scenario: { name: '문서만 바뀜', changedFiles: ['README.md'] }, expect: { rebuildFrom: null } }
      ],
      rules: [
        { message: '단계가 2개(build 단계 + 최종 단계) 있어야 합니다.', check: (df) => df.stages.length >= 2 && df.stages[0] === 'build' },
        { message: 'build 단계에서 npx prisma generate 와 npm run build 를 실행하세요.', check: (df) => hasInstruction(df, 'RUN', /prisma generate/, 'build') && hasInstruction(df, 'RUN', /^npm run build\b/, 'build') },
        { message: '최종 단계는 node:22-slim 에서 시작하세요.', check: (df) => hasInstruction(df, 'FROM', /^node:22-slim\b/) },
        { message: '최종 단계에서 RUN npm ci --omit=dev 로 실행용 패키지만 설치하세요.', check: (df) => hasInstruction(df, 'RUN', /^npm ci\b.*--omit=dev/) },
        { message: '최종 단계에서 COPY --from=build 로 dist 를 복사하세요.', check: (df) => hasInstruction(df, 'COPY', /^--from=build\s+\/app\/dist\b/) },
        { message: '최종 단계에서 COPY --from=build 로 node_modules/.prisma 를 복사하세요.', check: (df) => hasInstruction(df, 'COPY', /^--from=build\s+\/app\/node_modules\/\.prisma\b/) },
        { message: '최종 단계에서는 빌드(npm run build · tsc · prisma generate)를 하지 마세요. 개발용 패키지가 없습니다.', check: (df) => !stageInstructions(df).some((item) => item.instruction === 'RUN' && /npm run build|\btsc\b|prisma generate/.test(item.args)) },
        { message: '최종 단계에서 COPY . . 로 소스 전체를 복사하지 마세요. 필요한 결과만 COPY --from=build 로 가져옵니다.', check: (df) => !hasInstruction(df, 'COPY', /^\.\s+\.\/?$/) },
        { message: '최종 단계에 EXPOSE 3000 을 적으세요.', check: (df) => hasInstruction(df, 'EXPOSE', /^3000\b/) },
        CMD_EXEC_RULE
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '두 번째 `FROM` 줄부터가 최종 단계입니다. `COPY --from=build` 의 원본 경로는 build 단계의 `WORKDIR` 기준 절대 경로(`/app/dist`)로 씁니다.'
    },
    {
      level: 2,
      content: `${DOCKER_GRADING_NOTE}

이 스텝의 시나리오:
- 소스만 바뀜 → build 단계는 COPY . . 부터, 최종 단계는 COPY --from=build 부터
- package.json 이 바뀜 → 최종 단계도 COPY package*.json 부터
- 문서만 바뀜 → 모두 캐시`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `# Dockerfile
FROM node:22 AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
EXPOSE 3000
CMD ["node", "dist/server.js"]
`
    }
  ]
}
