import type { CurriculumStep } from '@/types/curriculum'
import { cicdLocalPractice } from './cicd-shared'
import { PAGES_DEPLOY_JOB, PAGES_FILE } from './cicd-3-1'

const PAGES_YML = `name: Deploy Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
      # 주소를 직접 입력하거나 새로고침해도 앱이 뜨도록 index.html 을 404.html 로 복사한다
      - run: cp dist/index.html dist/404.html
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v4
        with:
          path: dist

${PAGES_DEPLOY_JOB}
`

const ROUTES = `const routes = [
  { path: '/', component: () => import('../pages/HomePage.vue') },
  { path: '/steps/:id', component: () => import('../pages/StepPage.vue') }
]`

export const cicd_3_2: CurriculumStep = {
  id: 'cicd-3-2',
  title: 'CD: GitHub Pages · Vite base 경로와 새로고침 404',
  order: 2032,
  category: 'advanced',
  content: {
    mission:
      '저장소 `study-editor` 의 Pages 주소는 `https://<계정>.github.io/study-editor/` 입니다. 이 하위 경로에서 JS · CSS 파일과 페이지 이동이 맞게 동작하도록 `vite.config.ts` 의 `base` 와 라우터의 history 기준 경로를 설정하세요.',
    theory: `
      ## 배포하면 화면이 하얗게 나오는 이유

      Pages 의 프로젝트 사이트 주소는 **저장소 이름이 경로에 붙습니다**: \`https://uxicode.github.io/study-editor/\`.

      Vite 는 기본으로 \`/assets/index-abc.js\` 처럼 **도메인 맨 앞(\`/\`) 기준** 경로로 파일을 불러옵니다. 그러면 브라우저는 \`https://uxicode.github.io/assets/index-abc.js\` 를 찾고, 이 파일은 없으므로(404) 화면이 비어 있게 됩니다.

      ## base

      **\`base\` 는 빌드된 파일을 불러올 때 앞에 붙일 경로입니다.**

      \`\`\`ts
      export default defineConfig({
        base: '/study-editor/',   // 앞뒤에 슬래시를 붙인 형태로 쓴다
        plugins: [vue()]
      })
      \`\`\`

      빌드하면 \`/study-editor/assets/index-abc.js\` 로 불러옵니다. 앱 코드에서는 이 값을 \`import.meta.env.BASE_URL\` 로 읽을 수 있습니다.

      ## 라우터의 기준 경로

      Vue Router 의 \`createWebHistory()\` 는 기준 경로를 주지 않으면 \`/\` 를 씁니다. 그러면 \`/steps/1\` 로 이동할 때 주소가 \`https://uxicode.github.io/steps/1\` 이 됩니다.

      \`\`\`ts
      createWebHistory(import.meta.env.BASE_URL)   // '/study-editor/' 기준으로 이동
      \`\`\`

      base 를 한 곳(\`vite.config.ts\`)에만 적고 라우터는 그 값을 읽게 하면, 저장소 이름이 바뀌어도 한 군데만 고치면 됩니다.

      ## 새로고침하면 404

      \`https://.../study-editor/steps/1\` 에서 새로고침하면 Pages 는 \`steps/1\` 이라는 **파일**을 찾습니다. 그런 파일은 없어서 404 페이지가 나옵니다.

      Pages 는 없는 경로에 \`404.html\` 을 보여 줍니다. 그래서 빌드 후 \`index.html\` 을 \`404.html\` 로 복사해 두면, 어느 경로든 앱이 뜨고 라우터가 주소를 읽어 맞는 화면을 보여 줍니다. 이 스텝의 \`pages.yml\` 에 그 단계가 들어 있습니다(읽기 전용).

      \`\`\`yaml
      - run: npm run build
      - run: cp dist/index.html dist/404.html
      \`\`\`

      이 방법은 응답 코드가 404 로 나가므로 검색 노출이 중요한 사이트에는 맞지 않습니다. 그런 경우 \`createWebHashHistory()\`(주소가 \`/#/steps/1\` 형태)를 쓰거나 다른 호스팅을 씁니다.
    `,
    objectives: [
      '프로젝트 사이트 주소에 저장소 이름이 붙는다는 것 설명하기',
      'Vite base 를 설정하고 import.meta.env.BASE_URL 로 읽기',
      '라우터 history 에 기준 경로 주기',
      '새로고침 404 가 생기는 이유와 404.html 복사로 대응하는 방법 설명하기'
    ],
    exercise: `
1. \`vite.config.ts\` 에 \`base: '/study-editor/'\` 를 추가하세요.
2. \`src/router/index.ts\` 에서 \`createWebHistory()\` 를 \`createWebHistory(import.meta.env.BASE_URL)\` 로 바꾸세요.
3. 읽기 전용 \`pages.yml\` 에서 \`404.html\` 을 만드는 단계를 찾아 보세요.
    `.trim(),
    expectedOutput: 'base 가 /study-editor/ 이고 라우터가 BASE_URL 기준으로 동작',
    localPractice: cicdLocalPractice(`1. 내 저장소 이름에 맞게 \`base: '/<저장소 이름>/'\` 로 바꿉니다.
2. 로컬에서 \`npm run build && npx vite preview\` 를 실행하면 \`http://localhost:4173/<저장소 이름>/\` 에서 배포와 같은 경로로 확인할 수 있습니다.
3. 에디터의 \`pages.yml\` 로 push 한 뒤, 배포된 사이트의 하위 페이지에서 새로고침해도 앱이 뜨는지 확인합니다.`),
    localPracticeKind: 'github'
  },
  initialFiles: [
    {
      name: 'vite.config.ts',
      path: 'vite.config.ts',
      language: 'typescript',
      content: `import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // TODO: GitHub Pages 주소(https://<계정>.github.io/study-editor/)에 맞게 base 를 설정하세요.
  plugins: [vue()]
})
`
    },
    {
      name: 'index.ts',
      path: 'src/router/index.ts',
      language: 'typescript',
      content: `import { createRouter, createWebHistory } from 'vue-router'

${ROUTES}

export const router = createRouter({
  // TODO: vite.config.ts 의 base 를 기준 경로로 쓰세요.
  history: createWebHistory(),
  routes
})
`
    },
    { name: 'pages.yml', path: PAGES_FILE, language: 'yaml', readonly: true, content: PAGES_YML }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [
      {
        type: 'regex',
        target: 'vite.config.ts',
        pattern: /base:\s*['"]\/study-editor\/['"]/,
        message: "vite.config.ts 에 base: '/study-editor/' 를 적으세요 (앞뒤에 슬래시를 붙인 형태)."
      },
      {
        type: 'regex',
        target: 'src/router/index.ts',
        pattern: /createWebHistory\(\s*import\.meta\.env\.BASE_URL\s*\)/,
        message: 'createWebHistory(import.meta.env.BASE_URL) 로 라우터의 기준 경로를 base 와 맞추세요.'
      }
    ],
    dynamicChecks: []
  },
  hints: [
    {
      level: 1,
      content: '`base` 는 `defineConfig({ ... })` 안에 `plugins` 와 같은 깊이로 씁니다. 값은 `/study-editor/` 처럼 앞뒤에 슬래시를 붙여 씁니다(끝 슬래시를 빼면 Vite 가 경고를 내고 붙여 줍니다).'
    },
    {
      level: 2,
      content: '채점: `vite.config.ts` 에 `base: \'/study-editor/\'` 가 있는지, 라우터가 `createWebHistory(import.meta.env.BASE_URL)` 을 쓰는지 확인합니다. 주석은 무시합니다.'
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: '/study-editor/',
  plugins: [vue()]
})

// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'

${ROUTES}

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})
`
    }
  ]
}
