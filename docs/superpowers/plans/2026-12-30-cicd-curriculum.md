# CI/CD 익히기 코스 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** GitHub Actions 워크플로 · Dockerfile 을 시나리오별로 시뮬레이션해 채점하는 CI/CD 코스(5묶음 21단계)를 추가한다.

**Architecture:** `src/lib/workflow-sim/` 에 YAML 워크플로 시뮬레이터(트리거 · needs · if · matrix · environment)와 Dockerfile 해석기(단계 · 캐시 무효화)를 순수 함수로 만들고, `gradeWorkflow(spec, files)` 가 시나리오 기대값과 비교한다. `use-validator.ts` 가 `step.validator.workflow` 가 있으면 이를 부르고, `ConsolePanel.vue` 가 시나리오별 실행 계획을 보여 준다.

**Tech Stack:** Vue 3 · TypeScript · Vitest 2 · `yaml` (브라우저용 YAML 파서)

**Spec:** `docs/superpowers/specs/2026-12-30-cicd-curriculum-design.md`

## Global Constraints

- 새 서버 · 유료 서비스 추가 금지. 추가 의존성은 `yaml` 하나.
- 코스 id `cicd`, 제목 `CI/CD 익히기`, 아이콘 `🚀`, `testing` 코스 바로 다음.
- 스텝 id `cicd-<묶음>-<n>` / `cicd-<묶음>-final`, `order` 2001 부터 (묶음 N 은 2000 + N*10 + n).
- 묶음 제목: `'1 · CI 기초'`, `'2 · CI 심화'`, `'3 · CD: GitHub Pages'`, `'4 · CD: Docker 이미지'`, `'5 · CD: 환경과 승인'`.
- 한국어 문구, 정의 먼저 · 비유 없음. 정답은 마지막 힌트 `codeSnippet`, 첫 줄 `// <경로>` 헤더 (여러 파일이면 파일마다 헤더).
- 해석 못 하는 표현식 문구: `"<식>" 은 이 앱이 해석하지 못합니다`.
- 시나리오 불일치 문구: `시나리오 "<이름>": <job> 은 <기대> 이어야 하는데 <실제> 입니다 (<이유>)`; 트리거 불일치: `시나리오 "<이름>": 워크플로가 실행되어야 하는데 실행되지 않습니다 (<이유>)` / `시나리오 "<이름>": 워크플로가 실행되지 않아야 하는데 실행됩니다`.
- YAML 오류 문구: `<파일> 의 YAML 을 읽을 수 없습니다: <줄>번째 줄 — <원인>`.
- 상태 표시 이름: success `성공`, failure `실패`, skipped `건너뜀`, waiting `승인 대기`.
- 작업 브랜치 `feat/cicd-course` (main 에서). 커밋 · PR 은 사용자 요청 시에만.

## Review Focus

1. 탭 문자 · 잘못된 들여쓰기 YAML → 줄 번호가 있는 YAML 오류 (예외로 앱이 멈추면 안 됨) — Task 1 테스트.
2. `on: push` 만 쓴 문자열 형태 · `on: [push, pull_request]` 배열 형태 → 객체 형태와 같게 동작 — Task 1 테스트.
3. `needs` 에 없는 job · 순환 → 무한 루프 없이 `errors` — Task 2 테스트.
4. `if: ${{ github.ref == 'refs/heads/main' }}` (감싼 형태)와 `if: github.ref == 'refs/heads/main'` 가 같은 결과 — Task 2 테스트.
5. Dockerfile 의 줄 이어쓰기(`\`) · 주석 · 소문자 명령(`from node`) → 정상 해석 — Task 3 테스트.

---

### Task 1: YAML 읽기 · 트리거 판단

**Files:**
- Modify: `package.json` (`yaml` 추가)
- Create: `src/lib/workflow-sim/types.ts`, `src/lib/workflow-sim/glob.ts`, `src/lib/workflow-sim/parse.ts`, `src/lib/workflow-sim/triggers.ts`
- Test: `src/__tests__/workflow-sim.test.ts`

**Interfaces:**
- Produces:
  - `types.ts`: `WorkflowScenario { name; event: 'push' | 'pull_request' | 'workflow_dispatch'; ref?; baseRef?; changedFiles?; inputs?; fork?; failJobs?; protectedEnvironments?; approved? }`, `JobStatus = 'success' | 'failure' | 'skipped' | 'waiting'`, `SimulatedJob { id; status; reason?; instances; stage }`, `SimulationResult { triggered; reason; jobs: SimulatedJob[]; errors: string[] }`, `ParsedWorkflow { on: NormalizedTriggers; jobs: Record<string, RawJob>; raw: unknown }`.
  - `glob.ts`: `matchGlob(pattern: string, path: string): boolean` (`*` 은 `/` 제외, `**` 는 `/` 포함, `?` 한 글자), `matchFilters(patterns: string[], value: string): boolean` (`!` 부정, 마지막 일치가 이김).
  - `parse.ts`: `parseWorkflow(source: string, fileName: string): { workflow?: ParsedWorkflow; error?: string }`.
  - `triggers.ts`: `isTriggered(workflow: ParsedWorkflow, scenario: WorkflowScenario): { triggered: boolean; reason: string }`.

- [ ] **Step 1: 실패하는 테스트 작성** (`describe('트리거')`)
  - `on: push` · `on: [push, pull_request]` · 객체 형태가 push 시나리오에서 모두 `triggered: true`.
  - `push.branches: [main]` → `refs/heads/dev` 는 false, reason 에 `branches` 포함.
  - `push.branches: [main]` 만 → `refs/tags/v1.0.0` 은 false; `push.tags: ['v*']` 만 → `refs/heads/main` 은 false, `refs/tags/v1.2.0` 은 true.
  - `pull_request.branches: [main]` + `baseRef: 'main'` → true, `baseRef: 'release'` → false.
  - `paths-ignore: ['docs/**', '**.md']` + `changedFiles: ['docs/a.md', 'README.md']` → false, reason `paths-ignore 에 모두 해당`; `['docs/a.md', 'src/a.ts']` → true.
  - 태그 push 에는 `paths` 무시.
  - `workflow_dispatch` 없는 워크플로에 dispatch 시나리오 → false.
  - `matchFilters(['release/**', '!release/old'], 'release/old')` → false.
  - YAML 오류: 탭 들여쓰기 소스 → `error` 가 `/^\.github\/workflows\/ci\.yml 의 YAML 을 읽을 수 없습니다: \d+번째 줄 — /`.
- [ ] **Step 2:** `npx vitest run src/__tests__/workflow-sim.test.ts` → 모듈 없음으로 FAIL
- [ ] **Step 3:** `npm i yaml` 후 구현. `parse.ts` 는 `YAML.parse` + `YAMLParseError.linePos[0].line` 으로 줄 번호. `on` 은 문자열 · 배열 · 객체를 `Record<이벤트, 설정 | null>` 로 정규화 (YAML 1.1 의 `on` → `true` 키 변환이 없는 `yaml` 기본 1.2 사용, 그래도 `true` 키가 오면 `on` 으로 취급).
- [ ] **Step 4:** 같은 명령 PASS, `npx vue-tsc --noEmit` PASS

### Task 2: job 실행 계획 (needs · if · matrix · environment)

**Files:**
- Create: `src/lib/workflow-sim/expression.ts`, `src/lib/workflow-sim/simulate.ts`, `src/lib/workflow-sim/index.ts`
- Test: `src/__tests__/workflow-sim.test.ts`

**Interfaces:**
- Consumes: Task 1 의 `parseWorkflow`, `isTriggered`, 타입.
- Produces:
  - `expression.ts`: `evaluateExpression(expr: string, context: ExpressionContext): { value?: unknown; error?: string }`, `usesStatusFunction(expr: string): boolean`. `ExpressionContext { github; inputs; needs: Record<string, { result: string }>; secrets; matrix; status: { success: boolean; failure: boolean; cancelled: boolean } }`.
  - `simulate.ts`: `simulateWorkflow(source: string, fileName: string, scenario: WorkflowScenario): SimulationResult`.
  - `index.ts`: 위 전부 + Task 3 · 4 export.

- [ ] **Step 1: 실패하는 테스트 작성** (`describe('실행 계획')`)
  - lint · test 병렬, build `needs: [lint, test]` → stage 1, 1, 2 · 모두 success.
  - `failJobs: ['test']` → test failure, build skipped (reason 에 `test`), lint success.
  - `if: always()` 인 notify 는 `failJobs: ['test']` 에서도 success; `if: failure()` 는 실패가 있을 때만 success, 없으면 skipped.
  - `if: github.ref == 'refs/heads/main'` 과 `if: ${{ github.ref == 'refs/heads/main' }}` 가 같은 결과; PR 시나리오(`github.ref` = `refs/pull/1/merge`)에서 skipped.
  - `startsWith(github.ref, 'refs/tags/')`, `github.event_name == 'push' && !contains(github.ref, 'dev')`, `inputs.version != ''`, `needs.build.result == 'success'` 평가.
  - `secrets.TOKEN != ''` → 포크 PR 에서 false, 아니면 true.
  - `if: hashFiles('x') != ''` → errors 에 `"hashFiles('x') != ''" 은 이 앱이 해석하지 못합니다`.
  - `strategy.matrix: { node: [20, 22], os: [ubuntu-latest, windows-latest] }` → instances 4; `exclude: [{ node: 20, os: windows-latest }]` → 3; `include: [{ node: 24, os: ubuntu-latest }]` 추가 → 4.
  - `environment: production` (또는 `{ name: production, url: ... }`) + `protectedEnvironments: ['production']` → `approved` 없으면 waiting, 뒤 job 도 waiting; `approved: ['production']` → success; `protectedEnvironments` 에 없는 환경(github-pages 등)은 승인 없이 success (실제 GitHub 와 같음).
  - `needs: ghost` → errors 에 `ghost`; a ↔ b 순환 → errors 에 `순환`, 무한 루프 없음.
  - 트리거 안 되면 `jobs: []`, `triggered: false`.
- [ ] **Step 2:** FAIL 확인
- [ ] **Step 3:** 구현. 표현식은 토큰화 → 재귀 하강 파서(`||` < `&&` < `== !=` < `!` < 호출 · 경로 · 괄호). 비교는 GitHub 처럼 문자열 비교 시 대소문자 무시. `${{ }}` 는 벗겨서 평가. job 은 위상 정렬로 stage 계산.
- [ ] **Step 4:** PASS + `vue-tsc` PASS

### Task 3: Dockerfile 해석 · 캐시 시뮬레이션

**Files:**
- Create: `src/lib/workflow-sim/dockerfile.ts`
- Test: `src/__tests__/workflow-sim.test.ts`

**Interfaces:**
- Produces:
  - `DockerInstruction { instruction: string /* 대문자 */; args: string; stage: string; line: number }`
  - `parseDockerfile(source: string): { instructions: DockerInstruction[]; stages: string[]; errors: string[] }` — 단계 이름은 `AS` 이름, 없으면 `0`,`1`…
  - `DockerScenario { name: string; changedFiles: string[] }`
  - `simulateDockerCache(source: string, dockerignore: string | undefined, scenario: DockerScenario): { stages: { stage: string; rebuildFrom: number | null /* 줄 번호, null 이면 전부 캐시 */ }[]; finalStage: string; finalInstructions: DockerInstruction[] }`

- [ ] **Step 1: 실패하는 테스트 작성** (`describe('Dockerfile')`)
  - 소문자 `from node:22 as build`, `\` 이어쓰기, `#` 주석 → instructions 정상, stage `build`.
  - `COPY package*.json ./` → `RUN npm ci` → `COPY . .` 에서 `changedFiles: ['src/app.ts']` → rebuildFrom = `COPY . .` 줄; `['package.json']` → `COPY package*.json` 줄.
  - `COPY . .` 가 `npm ci` 앞이면 `src/app.ts` 변경에도 rebuildFrom 이 `COPY . .` 줄 (npm ci 가 다시 실행됨).
  - `.dockerignore` 에 `node_modules` · `*.md` → `README.md` 만 바뀌면 rebuildFrom null.
  - 멀티 스테이지 → `finalStage` 는 마지막 단계, `finalInstructions` 에 `COPY --from=build` 포함.
  - `FROM` 없이 시작 → errors.
  - `changedFiles: ['Dockerfile']` → 모든 단계 rebuildFrom 이 첫 명령 줄.
- [ ] **Step 2:** FAIL 확인 → **Step 3:** 구현 → **Step 4:** PASS + `vue-tsc`

### Task 4: 채점 · 편집기 · 결과 창

**Files:**
- Create: `src/lib/workflow-sim/grade.ts`
- Modify: `src/types/curriculum.d.ts`, `src/types/runtime.d.ts`, `src/composables/use-validator.ts`, `src/components/learning-environment/ConsolePanel.vue`, `src/components/learning-environment/CodeEditor.vue`, `src/components/learning-environment/ContentPanel.vue`
- Test: `src/__tests__/workflow-sim.test.ts`

**Interfaces:**
- Consumes: Task 2 `simulateWorkflow`, Task 3 `simulateDockerCache`, `parseDockerfile`.
- Produces:
  - `curriculum.d.ts`: `WorkflowExpect { triggered?: boolean; jobs?: Record<string, JobStatus | { status: JobStatus; instances?: number }> }`, `DockerExpect { rebuildFrom: { stage?: string; instruction: string /* 이 문자열로 시작하는 명령 줄 */ } | null }`, `WorkflowSpec = { kind: 'workflow'; file: string; scenarios: { scenario: WorkflowScenario; expect: WorkflowExpect }[]; rules?: WorkflowRule[] } | { kind: 'dockerfile'; file: string; dockerignore?: string; scenarios: { scenario: DockerScenario; expect: DockerExpect }[]; rules?: DockerRule[] }`, `WorkflowRule { message: string; check: (wf: ParsedWorkflow) => boolean }`, `DockerRule { message: string; check: (df: ReturnType<typeof parseDockerfile>) => boolean }`, `StepValidator.workflow?: WorkflowSpec`, `FileTemplate.language` 에 `'yaml' | 'dockerfile'`, `StepContent.localPracticeKind` 에 `'github'`.
  - `grade.ts`: `gradeWorkflow(spec: WorkflowSpec, files: { path: string; content: string }[]): { errors: string[]; report: WorkflowReport }`, `WorkflowReport { kind; scenarios: { name: string; passed: boolean; result: SimulationResult | DockerCacheResult }[] }`. 구조 도우미: `findStep(job, usesPrefix)`, `stepIndex(job, predicate)`, `jobOf(wf, id)` 를 `src/lib/workflow-sim/helpers.ts` 로 export.
  - `runtime.d.ts`: `ValidationResult.workflowReport?: WorkflowReport`.

- [ ] **Step 1: 실패하는 테스트 작성** (`describe('gradeWorkflow')`)
  - 시나리오 기대와 같으면 errors `[]`; build 기대 success · 실제 skipped → `시나리오 "test 실패": build 은 성공 이어야 하는데 건너뜀 입니다 (needs: test 실패)`.
  - 트리거 기대 true · 실제 false → `시나리오 "<이름>": 워크플로가 실행되어야 하는데 실행되지 않습니다 (...)`.
  - 파일 없음 → `파일을 찾을 수 없습니다: <file>`; YAML 오류면 그 오류 하나만.
  - rule 실패 → rule 의 message.
  - dockerfile spec: 기대 `{ instruction: 'COPY . .' }` 와 실제가 다르면 `시나리오 "<이름>": <instruction> 부터 다시 빌드되어야 하는데 <실제 줄 명령 또는 '모두 캐시'> 입니다`.
  - `validateStep` 에 workflow 스텝을 넣으면 `result.workflowReport` 가 있고 errors 가 type `dynamic`.
- [ ] **Step 2:** FAIL → **Step 3:** 구현.
  - `ConsolePanel.vue`: `workflowReport` 가 있으면 "🔀 실행 계획 (시나리오별)" 블록. 시나리오마다 ✓/✗ + job 줄 `아이콘 job (단계 N · ×인스턴스) — 이유`, 아이콘 성공 ✓ · 실패 ✗ · 건너뜀 ⏭ · 승인 대기 ⏸. dockerfile 은 단계별 "다시 빌드: <명령>" 또는 "모두 캐시". 기존 `.function-test-results` 스타일 재사용.
  - `CodeEditor.vue`: `yml`/`yaml` → `yaml`, 파일 이름이 `Dockerfile` 이면 `dockerfile`, `.dockerignore` → `plaintext`.
  - `ContentPanel.vue`: `localPracticeKind === 'github'` → 제목 `🖥️ 내 GitHub 저장소에서 직접 해보기 (선택)`, Workbench 안내 숨김.
- [ ] **Step 4:** `npx vitest run` 전체 PASS, `npx vue-tsc --noEmit` PASS

### Task 5: 코스 등록 + 묶음 1 (5단계) → 사용자 확인

**Files:**
- Create: `src/data/steps/cicd-shared.ts` (로컬 실습 안내 · 공용 파일), `src/data/steps/cicd-1-1.ts` … `cicd-1-4.ts`, `cicd-1-final.ts`
- Modify: `src/data/curriculum-steps.ts` (`CurriculumType` 에 `'cicd'`, testing 다음에 splice), `src/composables/use-curriculum.ts` (두 기본 맵에 `cicd: 'cicd-1-1'`)
- Test: `src/__tests__/cicd-course.test.ts`

**Interfaces:**
- Consumes: Task 4 `WorkflowSpec`, `gradeWorkflow`, 도우미.
- Produces: `cicdLocalPractice(steps: string, extra?: string): string` (공개 저장소 전제 · 비공개면 Pages/승인자 유료 안내 포함).

| id | 학습자 파일 | 시나리오 (최소) | 구조 규칙 |
|---|---|---|---|
| cicd-1-1 | `.github/workflows/ci.yml` | main push → test 성공, PR(main) → test 성공 | checkout → setup-node → `npm ci` → `npm test` 순서 |
| cicd-1-2 | 같음 | dev push 실행 안 됨, 문서만 바뀐 PR 실행 안 됨, src 바뀐 PR 실행, 수동 실행(dispatch) 실행 | — |
| cicd-1-3 | 같음 | 정상 → lint · test stage 1, build stage 2; test 실패 → build 건너뜀; lint 실패 → build 건너뜀 | — |
| cicd-1-4 | 같음 | main push → build · deploy-preview 성공 | setup-node 에 `cache: npm`; build 에 `actions/upload-artifact` (`path: dist`); 다음 job 에 `actions/download-artifact` 이고 `needs: build` |
| cicd-1-final | 같음 | PR → test · build 성공; main push → 성공; 문서만 바뀐 PR 실행 안 됨 | `permissions.contents: read`, `concurrency.group` 존재, 모든 job 에 `timeout-minutes` |

- [ ] **Step 1: 실패하는 코스 테스트 작성** — `cicd` 코스가 `testing` 다음 · 제목 · 아이콘 · groupTitles 가 위 목록의 앞부분 · levelCounts 합 = 스텝 수 · id/order 중복 없음 · order > 2000; 스텝마다 시나리오 ≥ 3, 정답 적용 시 `gradeWorkflow` errors `[]`, 빈 템플릿은 errors 있음, 정답 파일 YAML 파싱 성공.
- [ ] **Step 2:** FAIL 확인 → **Step 3:** 스텝 작성 · 등록 → **Step 4:** `npx vitest run` · `npx vue-tsc --noEmit` · `npx vite build` PASS
- [ ] **Step 5: 멈추고 사용자에게 보고 · 확인 요청** (브라우저에서 묶음 1 직접 풀어 보기)

### Task 6: 묶음 2 · CI 심화 (4단계)

**Files:** Create `cicd-2-1.ts` … `cicd-2-3.ts`, `cicd-2-final.ts`; Modify `curriculum-steps.ts`

| id | 시나리오 | 구조 규칙 |
|---|---|---|
| cicd-2-1 matrix | main push → test instances 4 (node 20 · 22 × ubuntu · windows); 정답은 `exclude` 로 windows + 20 제외 → 3 | `strategy.fail-fast: false` |
| cicd-2-2 if | PR → deploy 건너뜀; main push → deploy 성공; test 실패 + main push → notify 성공(always), deploy 건너뜀 | notify 의 `needs` 에 test · deploy |
| cicd-2-3 시크릿 · 권한 | 포크 PR → upload-coverage 건너뜀(`secrets.CODECOV_TOKEN != ''` 조건); 일반 PR → 성공 | 워크플로 최상위 `permissions.contents: read`; `run` 에 `secrets.` 를 직접 쓰지 않고 `env:` 로 받음 |
| cicd-2-final | PR → test(matrix 2) · build 성공; test 실패 → build 건너뜀; 문서만 바뀐 PR 실행 안 됨 | `services.mysql` 에 health-cmd, job `env.DATABASE_URL` 이 `study_test` 로 끝남, `concurrency.cancel-in-progress` 존재 |

- [ ] **Step 1:** 스텝 작성 · 등록 → **Step 2:** 전체 검사 PASS (코스 테스트가 자동으로 새 스텝 검사)

### Task 7: 묶음 3 · CD: GitHub Pages (3단계)

**Files:** Create `cicd-3-1.ts`, `cicd-3-2.ts`, `cicd-3-final.ts`; Modify `curriculum-steps.ts`

| id | 학습자 파일 | 시나리오 | 구조 규칙 |
|---|---|---|---|
| cicd-3-1 | `.github/workflows/pages.yml` | main push → build · deploy 성공 (github-pages 는 보호 환경 아님); PR → 실행 안 됨 | 최상위 `permissions.pages: write` · `id-token: write`; build 에 `actions/configure-pages` · `actions/upload-pages-artifact` (`path: dist`); deploy 에 `actions/deploy-pages`, `environment.name: github-pages`, `needs: build` |
| cicd-3-2 | `vite.config.ts` (+ 읽기 전용 pages.yml) | — (워크플로 시나리오 대신 정규식 staticChecks: `base:\s*['"]\/study-editor\/['"]`, `build` 단계에 `cp dist/index.html dist/404.html` 이 pages.yml 에 있음은 읽기 전용이라 이론만) | staticChecks 2개 이상 |
| cicd-3-final | `pages.yml` | PR → test · build 성공, deploy 건너뜀; main push → deploy 성공; test 실패 + main push → deploy 건너뜀 | deploy `if` 가 main push 조건 |

- cicd-3-2 는 `validator.workflow` 없이 staticChecks 로 채점 (코스 테스트는 workflow 스텝만 시나리오 검사, 나머지는 answer-baseline 이 검사).
- [ ] **Step 1:** 스텝 작성 · 등록 → **Step 2:** 전체 검사 PASS

### Task 8: 묶음 4 · CD: Docker 이미지 (4단계)

**Files:** Create `cicd-4-1.ts` … `cicd-4-3.ts`, `cicd-4-final.ts`; Modify `curriculum-steps.ts`

| id | 학습자 파일 | 시나리오 | 구조 규칙 |
|---|---|---|---|
| cicd-4-1 | `Dockerfile` | Dockerfile 변경 → 첫 줄부터; src 만 바뀜 → `COPY . .` 부터; package.json 바뀜 → `COPY package` 부터 | `FROM node:22`, `WORKDIR /app`, `RUN npm ci`, `EXPOSE 3000`, `CMD` 가 배열 형태 |
| cicd-4-2 | `Dockerfile` · `.dockerignore` | src 만 바뀜 → `COPY . .` 부터; package.json 바뀜 → `COPY package` 부터; README 만 바뀜 → 모두 캐시 | `.dockerignore` 에 `node_modules` · `.env` |
| cicd-4-3 | `Dockerfile` | src 만 바뀜 → build 단계는 `COPY . .` 부터, 최종 단계는 `COPY --from=build` 부터 | 최종 단계에 `npm ci --omit=dev`, `COPY --from=build`, 최종 단계에 `tsc` 없음 |
| cicd-4-final | `.github/workflows/release.yml` | `refs/tags/v1.2.0` push → image 성공; main push → 실행 안 됨; PR → 실행 안 됨 | `permissions.packages: write`; `docker/login-action` 에 `registry: ghcr.io` · `password` 가 `secrets.GITHUB_TOKEN`; `docker/metadata-action` → `docker/build-push-action` (`push: true`) 순서 |

- [ ] **Step 1:** 스텝 작성 · 등록 → **Step 2:** 전체 검사 PASS

### Task 9: 묶음 5 · CD: 환경과 승인 (4단계)

**Files:** Create `cicd-5-1.ts` … `cicd-5-3.ts`, `cicd-5-final.ts`; Modify `curriculum-steps.ts`

| id | 시나리오 | 구조 규칙 |
|---|---|---|
| cicd-5-1 | (모든 묶음 5 시나리오에 `protectedEnvironments: ['production']`) main push, 승인 없음 → deploy-production 승인 대기; `approved: ['production']` → 성공 | `environment` 객체 형태에 `url` |
| cicd-5-2 | main push, 승인 없음 → staging 성공 · production 승인 대기; 승인 → 둘 다 성공; test 실패 → 둘 다 건너뜀 | production `needs: deploy-staging` |
| cicd-5-3 | dispatch `inputs.version: 'v1.1.0'` → rollback 성공(승인 포함); push → 워크플로 실행 안 됨 | `workflow_dispatch.inputs.version.required: true`; run 이 `inputs.version` 을 씀 |
| cicd-5-final | PR → test 성공, staging · production 건너뜀; main push 승인 없음 → staging 성공 · production 대기; 승인 → 모두 성공; 문서만 바뀐 main push → 실행 안 됨 | concurrency 가 production 배포를 취소하지 않음(`cancel-in-progress: false`) |

- [ ] **Step 1:** 스텝 작성 · 등록 → **Step 2:** 전체 검사 PASS → **Step 3:** 최종 보고. 실제 GitHub 비교(1-final · 3-final · 5-final 을 이 저장소 브랜치에서 실행)는 push 가 필요하므로 사용자 확인 후에만.

## 참고: 실행 방식

Task 1 ~ 4 는 순서대로 이어지는 엔진 작업이라 인터페이스가 맞물리고, Task 5 ~ 9 는 데이터 작성이다. Task 5 끝에 사용자 확인으로 멈춘다.
