# CI/CD 익히기 코스 설계

## 의도

학습 플랫폼에 CI/CD 코스를 추가한다. 학습자는 GitHub Actions 워크플로와 Dockerfile 을 직접 쓰고, **앱이 그 파일이 어떻게 실행될지 계산해서** 채점한다. 실제 실행은 학습자의 GitHub 저장소(이 저장소 포함)에서 해 보는 선택 실습으로 둔다.

CI 만이 아니라 CD(GitHub Pages 배포 · Docker 이미지 빌드 · 환경별 배포 승인)까지 다룬다 — 사용자 결정.

## 목표 · 비목표 · 반목표

- **목표**
  - 워크플로 구조(`on` · `jobs` · `needs` · `if` · `matrix` · `environment`)를 "쓰면 어떻게 도는지" 로 이해시킨다.
  - 시나리오(이벤트 · 브랜치 · 바뀐 파일 · 실패한 job · 승인 여부)별 실행 계획을 결과 창에 보여 준다.
  - Dockerfile 의 레이어 캐시 · 멀티 스테이지를 "어느 층부터 다시 빌드되는지" 로 보여 준다.
  - 이 저장소에서 Pages 배포 · ghcr 푸시 · production 승인을 실제로 해 볼 수 있게 안내한다.
- **비목표**
  - 실제 명령(`run:`) 실행, Docker 빌드, 실제 서버 배포.
  - GitHub Actions 의 모든 문법. 아래 "시뮬레이터 범위" 밖은 해석하지 않는다.
- **반목표** (기술적으로 돌아가도 실패)
  - 들여쓰기가 틀린 YAML 이 통과하는 채점 (정규식 채점의 약점을 반복하지 않는다).
  - 시뮬레이터가 실제 GitHub 와 **다르게** 판단하는데 그걸 맞다고 가르치는 것. 모르는 문법은 "이 앱이 해석하지 못합니다" 로 명시한다.

## 제약

- 새 서버 · 유료 서비스를 추가하지 않는다. 추가 의존성은 브라우저용 YAML 파서 `yaml` 하나.
- 저장소는 공개(PUBLIC) — 무료 플랜에서 Pages · environment 승인자(required reviewers) · ghcr 모두 사용 가능. 비공개 저장소라면 Pages · 승인자가 유료라는 점을 로컬 실습에 적는다.
- 한국어 문구, 정의 먼저 · 비유 없음 (사용자 선호).
- 기존 패턴을 따른다: 스텝 파일 `src/data/steps/<id>.ts`, 정답은 마지막 힌트의 `codeSnippet` (첫 줄 `// 경로` 헤더), `answer-baseline` 테스트가 모든 스텝의 정답 통과 · 빈 템플릿 실패를 검사.

## 접근 방식

| 방식 | 내용 | 판단 |
|---|---|---|
| A. 구조 검사만 | YAML 을 객체로 읽어 스텝별 규칙 확인 | 정확하지만 "왜" 가 안 보임 |
| **B. 구조 검사 + 실행 시뮬레이션** | A + 시나리오별 실행 계획을 계산해 기대값과 비교, 결과 창에 표시 | **선택** (사용자 결정). 테스트 코스의 "버그 심은 코드에서 실패" 처럼 동작으로 채점 |
| C. 정규식만 | 줄 패턴 검사 | 제외 — 구조가 틀려도 통과 |

## 코스 구성

- id `cicd`, 제목 `CI/CD 익히기`, 아이콘 🚀, `testing` 코스 바로 다음.
- 스텝 id `cicd-<묶음>-<n>` / `cicd-<묶음>-final`, `order` 2001 부터.
- 대상 앱은 이 플랫폼과 같은 모양: 프런트(Vite) + 백엔드(Fastify + Prisma + MySQL). 백엔드 배포 명령은 `./scripts/deploy.sh <환경>` 같은 자리표시로 둔다 (실제 서버 없음).

| 묶음 | 스텝 | 다루는 것 | 채점 |
|---|---|---|---|
| **1 · CI 기초** | 1-1 첫 워크플로 | `on: push / pull_request`, job · steps, checkout → setup-node → `npm ci` → `npm test` | 시뮬 + 구조 |
| | 1-2 트리거 거르기 | `branches` · `paths-ignore`(문서만 바뀌면 건너뜀) · `workflow_dispatch` | 시뮬 (바뀐 파일 시나리오) |
| | 1-3 여러 job 과 needs | lint · test 병렬 → build 는 둘 다 성공 후, 실패 시 건너뜀 | 시뮬 (실패 시나리오) |
| | 1-4 캐시와 아티팩트 | `cache: npm`, build 의 `dist` 를 upload → 다음 job 에서 download | 구조 |
| | 1-final 이 프로젝트 CI | 테스트 · 타입 검사 · 빌드 + `concurrency` · `timeout-minutes` · `permissions` (이 저장소 `ci.yml` 과 같은 수준) | 시뮬 + 구조 |
| **2 · CI 심화** | 2-1 matrix | Node 20 · 22 × ubuntu · windows, `include` / `exclude`, `fail-fast` | 시뮬 (펼친 job 수) |
| | 2-2 조건 if | main push 에서만 실행, `always()` 로 결과 알림, `needs.<job>.result` | 시뮬 |
| | 2-3 시크릿 · 권한 | `secrets.*` 를 `env` 로, 로그에 찍지 않기, `permissions` 최소화, 포크 PR 에는 시크릿 없음 | 구조 + 시뮬 (포크 시나리오) |
| | 2-final PR 검사 파이프라인 | matrix + MySQL 서비스 컨테이너 + concurrency 취소 | 시뮬 + 구조 |
| **3 · CD: GitHub Pages** | 3-1 Pages 배포 워크플로 | `pages: write` · `id-token: write`, configure-pages → upload-pages-artifact → deploy-pages, `environment: github-pages` | 구조 + 시뮬 |
| | 3-2 Vite base 경로 | `vite.config.ts` 의 `base: '/<저장소>/'`, 새로고침 404 대응 | 구조 (TS 파일 정규식) |
| | 3-final 검사 통과 후 배포 | test · build 성공 + main push 일 때만 deploy, PR 에서는 deploy 건너뜀 | 시뮬 |
| **4 · CD: Docker 이미지** | 4-1 Dockerfile 기초 | `FROM` · `WORKDIR` · `COPY` · `RUN npm ci` · `EXPOSE` · `CMD` (Fastify 백엔드) | Dockerfile 구조 |
| | 4-2 레이어 캐시와 .dockerignore | `package*.json` 먼저 복사 → `npm ci` → 소스 복사, `node_modules` 제외 | Dockerfile 시뮬 (소스만 바뀜 → `npm ci` 층 캐시 유지) |
| | 4-3 멀티 스테이지 | build 단계에서 `tsc` · `prisma generate`, 실행 단계는 `--omit=dev` + `COPY --from=build` | Dockerfile 구조 + 시뮬 |
| | 4-final 태그로 이미지 릴리스 | `on: push: tags: ['v*']`, ghcr 로그인(`GITHUB_TOKEN`), metadata-action 태그, build-push-action, `packages: write` | 시뮬 (태그 · 브랜치 push) + 구조 |
| **5 · CD: 환경과 승인** | 5-1 environment | staging · production, 승인 대기(⏸), `environment.url` | 시뮬 (승인 여부 시나리오) |
| | 5-2 staging 자동 → production 승인 | needs 체인, production 은 승인 후, 환경별 시크릿 | 시뮬 |
| | 5-3 롤백 | `workflow_dispatch` 의 `inputs.version` 으로 이전 이미지 재배포 | 시뮬 (inputs 시나리오) |
| | 5-final 전체 파이프라인 | PR 검사 → main 머지 시 staging 자동 → 승인 후 production, 태그 시 이미지 | 시뮬 |

총 21단계. 묶음 2 의 MySQL 서비스는 테스트 코스 test-5-final 과 겹치므로 그 내용을 이어받아 matrix · concurrency 와 묶는다.

## 채점 엔진

### 워크플로 시뮬레이터 (`src/lib/workflow-sim/`)

입력: 워크플로 YAML 문자열 + 시나리오. 출력: 실행 계획.

```ts
interface WorkflowScenario {
  name: string                        // '문서만 바뀐 PR'
  event: 'push' | 'pull_request' | 'workflow_dispatch'
  ref?: string                        // push: 'refs/heads/main' · 'refs/tags/v1.2.0', workflow_dispatch: 실행 브랜치
  baseRef?: string                    // pull_request: 대상 브랜치 이름 ('main'). github.ref 는 'refs/pull/1/merge'
  changedFiles?: string[]             // paths 필터용
  inputs?: Record<string, string>     // workflow_dispatch
  fork?: boolean                      // 포크 PR → secrets 비어 있음
  failJobs?: string[]                 // 이 job 은 실패했다고 가정
  protectedEnvironments?: string[]    // 승인자가 설정된 environment (Settings → Environments)
  approved?: string[]                 // 승인된 environment
}

type JobStatus = 'success' | 'failure' | 'skipped' | 'waiting'   // waiting = 승인 대기 또는 앞 job 이 승인 대기

interface SimulationResult {
  triggered: boolean
  reason: string                      // 실행 안 됨 이유 ('paths-ignore 에 모두 해당' 등)
  jobs: { id: string; status: JobStatus; reason?: string; instances: number; stage: number }[]
  // stage: needs 기준 몇 번째 단계인지 (병렬은 같은 숫자)
  errors: string[]                    // 해석 불가 문법 · YAML 오류 · 없는 job 을 needs 등
}
```

**시뮬레이터 범위** (실제 GitHub 동작과 같게):

- 트리거: `on` 의 문자열 · 배열 · 객체 형태. `push`(`branches` · `branches-ignore` · `tags` · `tags-ignore` · `paths` · `paths-ignore`), `pull_request`(`branches` 는 대상 브랜치 기준, `paths*`), `workflow_dispatch`(`inputs`).
  - push 에 `branches` 만 있으면 태그 push 는 실행 안 됨, `tags` 만 있으면 브랜치 push 는 실행 안 됨, 둘 다 없으면 모두 실행.
  - 태그 push 에는 `paths*` 를 적용하지 않음.
  - 글롭: `*`(슬래시 제외) · `**` · `?` · `!` 부정 패턴(순서대로 마지막 일치가 이김).
- job 순서: `needs` (문자열 · 배열). 순환 · 없는 job 은 `errors`.
- `if`: 기본값 `success()`. `${{ }}` 있어도 없어도 해석. 지원 표현식:
  - 값: 문자열 · 숫자 · `true/false/null`, `github.event_name` · `github.ref` · `github.ref_name` · `github.ref_type` · `github.base_ref` · `github.head_ref` · `github.event.pull_request.head.repo.fork`, `inputs.<이름>`, `needs.<job>.result`, `secrets.<이름>` (포크면 빈 문자열, 아니면 `'***'`), `matrix.<키>`.
  - 연산: `== != && || ! ( )`, 함수 `startsWith` · `endsWith` · `contains` · `success()` · `failure()` · `always()` · `cancelled()`.
  - 그 밖의 표현식은 `errors` 에 `"<식>" 은 이 앱이 해석하지 못합니다` 를 넣고 해당 job 은 판단하지 않는다.
- 상태 결정: 트리거 안 됨 → job 없음. `failJobs` 에 있으면 failure. 의존 job 이 failure/skipped 이고 `if` 에 상태 함수가 없으면 skipped. `environment`(문자열 또는 `{ name, url }`) 가 `protectedEnvironments` 에 있고 `approved` 에 없으면 waiting (보호 안 된 환경은 기다리지 않음 — 실제 GitHub 와 같음), 그 뒤 job 도 waiting.
- `strategy.matrix`: 키 조합 × `include` − `exclude` 로 `instances` 계산. matrix 안의 `if` 는 인스턴스별 평가 없이 job 단위로만.
- 실행하지 않는 것: `run`, `uses` 의 실제 동작, `concurrency` 취소, 타임아웃. 이것들은 구조 검사로만 본다.

### Dockerfile 해석 (`src/lib/workflow-sim/dockerfile.ts`)

- 명령 목록으로 파싱: `{ instruction, args, stage, line }`. 줄 이어쓰기(`\`), 주석, `FROM ... AS <이름>` 단계 구분.
- 캐시 시뮬레이션: 시나리오 `{ name, changedFiles }` → 단계마다 "어느 명령부터 다시 실행되는지". `COPY`/`ADD` 의 원본 패턴에 바뀐 파일이 걸리면 그 명령부터 무효, 이후 `RUN` 도 다시 실행. `.dockerignore` 파일이 있으면 그 패턴에 걸린 파일은 무시.
- 최종 이미지: 마지막 단계의 `FROM` 과 그 단계의 명령만 (멀티 스테이지 확인용).

### 스텝 채점 스펙

```ts
interface WorkflowSpec {
  file: string                                   // 채점할 파일 경로
  kind: 'workflow' | 'dockerfile'
  scenarios: {
    scenario: WorkflowScenario | DockerScenario
    expect: { triggered?: boolean; jobs?: Record<string, JobStatus | { status: JobStatus; instances?: number }>; rebuildFrom?: string }
  }[]
  rules?: { message: string; check: (parsed) => boolean }[]   // 구조 검사 (도우미 함수 제공)
}
```

- `StepValidator.workflow?: WorkflowSpec` 를 추가하고 `use-validator.ts` 에서 기존 `testSuite` 처럼 분기한다.
- 오류 문구:
  - YAML 문법 오류: `<파일> 의 YAML 을 읽을 수 없습니다: <줄>번째 줄 — <원인>`
  - 시나리오 불일치: `시나리오 "<이름>": <job> 은 <기대> 이어야 하는데 <실제> 입니다 (<이유>)`
  - 트리거 불일치: `시나리오 "<이름>": 워크플로가 실행되어야 하는데 실행되지 않습니다 (<이유>)` / 반대
- 결과 창: 시나리오마다 실행 계획을 표시 (job · 상태 아이콘 ✓ ✗ ⏭ ⏸ · 단계 · 인스턴스 수 · 이유), 기대와 다른 칸 강조. Dockerfile 은 명령 목록에 "캐시 사용 / 다시 실행" 표시.

### 편집기

- `FileTemplate.language` 에 `'yaml'` · `'dockerfile'` 추가, `CodeEditor.vue` 의 확장자 표에 `yml`·`yaml` → yaml, 파일 이름 `Dockerfile` → dockerfile.

## 로컬 실습

- `localPracticeKind: 'github'` 를 추가해 제목을 "🖥️ 내 GitHub 저장소에서 직접 해보기 (선택)" 로 보여 준다 (Workbench 안내 숨김).
- 실습 대상은 이 저장소(`uxicode/study-editor`, 공개) 또는 학습자가 만든 저장소.
  - Actions 탭에서 실행 결과 보기, PR 로 검사 결과 보기.
  - Pages: Settings → Pages → Source: GitHub Actions.
  - environment 승인: Settings → Environments → production → Required reviewers.
  - ghcr: 저장소의 Packages 에서 이미지 확인, `docker pull` 은 Docker 가 있을 때만 (선택).
- 비공개 저장소는 무료 플랜에서 Pages · 승인자가 막혀 있다는 점을 명시.

## 빌더에게 맡기는 것

- 시뮬레이터 내부 구조 · 표현식 파서 구현 방식, 도우미 함수 이름.
- 스텝별 정확한 시나리오 수(스텝당 3~5개 권장)와 문구.
- 결과 창의 세부 스타일 (기존 `function-test-results` 스타일 재사용).

## 진행 순서 (빌더 판단)

1. 시뮬레이터 · Dockerfile 해석 · 채점 연결 · 결과 창 → 2. 묶음 1 → **사용자가 브라우저에서 확인** → 3. 묶음 2 → 4. 묶음 3 · 4 → 5. 묶음 5.
- 작업 브랜치는 main 에서 새로 만든다 (`feat/cicd-course`). 커밋 · PR 은 사용자 요청 시.
- 시나리오의 `expect.jobs` 에 적지 않은 job 은 검사하지 않는다.

## 검증

- 시뮬레이터 단위 테스트: 트리거 규칙(브랜치/태그/경로 조합) · needs 실패 전파 · if 표현식 · matrix 개수 · environment 대기 · 해석 불가 문법.
- 코스 테스트: 스텝마다 정답이 모든 시나리오를 통과, 빈 템플릿은 실패, 시나리오는 3개 이상.
- 실제 GitHub 와 맞는지: 정답 워크플로 중 대표 3개(1-final · 3-final · 5-final)를 이 저장소 브랜치에서 실제로 돌려 시뮬레이터 결과와 비교 (사용자 확인 단계).
