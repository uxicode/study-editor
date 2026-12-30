import { describe, it, expect } from 'vitest'
import { parseWorkflow } from '@/lib/workflow-sim/parse'
import { isTriggered } from '@/lib/workflow-sim/triggers'
import { matchFilters, matchGlob } from '@/lib/workflow-sim/glob'
import type { WorkflowScenario } from '@/lib/workflow-sim/types'

const FILE = '.github/workflows/ci.yml'

function triggered(source: string, scenario: Omit<WorkflowScenario, 'name'>) {
  const { workflow, error } = parseWorkflow(source, FILE)
  if (!workflow) throw new Error(error)
  return isTriggered(workflow, { name: 't', ...scenario })
}

const JOBS = `
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - run: npm test
`

const pushMain = { event: 'push', ref: 'refs/heads/main' } as const

describe('글롭', () => {
  it('* 는 / 를 넘지 않고 ** 는 넘는다', () => {
    expect(matchGlob('docs/*', 'docs/a.md')).toBe(true)
    expect(matchGlob('docs/*', 'docs/sub/a.md')).toBe(false)
    expect(matchGlob('docs/**', 'docs/sub/a.md')).toBe(true)
    expect(matchGlob('**.md', 'docs/sub/a.md')).toBe(true)
    expect(matchGlob('v?', 'v1')).toBe(true)
  })

  it('! 부정 패턴은 순서대로, 마지막 일치가 이긴다', () => {
    expect(matchFilters(['release/**', '!release/old'], 'release/old')).toBe(false)
    expect(matchFilters(['release/**', '!release/old'], 'release/new')).toBe(true)
    expect(matchFilters(['!release/old', 'release/**'], 'release/old')).toBe(true)
  })
})

describe('트리거', () => {
  it('on 을 문자열 · 배열 · 객체로 써도 같게 동작한다', () => {
    expect(triggered(`on: push\n${JOBS}`, pushMain).triggered).toBe(true)
    expect(triggered(`on: [push, pull_request]\n${JOBS}`, pushMain).triggered).toBe(true)
    expect(triggered(`on:\n  push:\n${JOBS}`, pushMain).triggered).toBe(true)
    expect(triggered(`on: [push, pull_request]\n${JOBS}`, { event: 'pull_request', baseRef: 'main' }).triggered).toBe(true)
    expect(triggered(`on: push\n${JOBS}`, { event: 'pull_request', baseRef: 'main' }).triggered).toBe(false)
  })

  it('push.branches 에 없는 브랜치는 실행하지 않는다', () => {
    const src = `on:\n  push:\n    branches: [main]\n${JOBS}`
    expect(triggered(src, pushMain).triggered).toBe(true)
    const dev = triggered(src, { event: 'push', ref: 'refs/heads/dev' })
    expect(dev.triggered).toBe(false)
    expect(dev.reason).toContain('branches')
  })

  it('branches 만 있으면 태그 push 는, tags 만 있으면 브랜치 push 는 실행하지 않는다', () => {
    const branchesOnly = `on:\n  push:\n    branches: [main]\n${JOBS}`
    expect(triggered(branchesOnly, { event: 'push', ref: 'refs/tags/v1.0.0' }).triggered).toBe(false)
    const tagsOnly = `on:\n  push:\n    tags: ['v*']\n${JOBS}`
    expect(triggered(tagsOnly, pushMain).triggered).toBe(false)
    expect(triggered(tagsOnly, { event: 'push', ref: 'refs/tags/v1.2.0' }).triggered).toBe(true)
    expect(triggered(`on: push\n${JOBS}`, { event: 'push', ref: 'refs/tags/v1.2.0' }).triggered).toBe(true)
  })

  it('branches-ignore · tags-ignore 를 따른다', () => {
    const src = `on:\n  push:\n    branches-ignore: ['dependabot/**']\n${JOBS}`
    expect(triggered(src, { event: 'push', ref: 'refs/heads/dependabot/npm' }).triggered).toBe(false)
    expect(triggered(src, pushMain).triggered).toBe(true)
  })

  it('pull_request.branches 는 대상(base) 브랜치 기준이다', () => {
    const src = `on:\n  pull_request:\n    branches: [main]\n${JOBS}`
    expect(triggered(src, { event: 'pull_request', baseRef: 'main' }).triggered).toBe(true)
    expect(triggered(src, { event: 'pull_request', baseRef: 'release' }).triggered).toBe(false)
  })

  it('paths-ignore 에 모두 해당하면 실행하지 않는다', () => {
    const src = `on:\n  pull_request:\n    paths-ignore: ['docs/**', '**.md']\n${JOBS}`
    const docs = triggered(src, { event: 'pull_request', baseRef: 'main', changedFiles: ['docs/a.md', 'README.md'] })
    expect(docs.triggered).toBe(false)
    expect(docs.reason).toContain('paths-ignore 에 모두 해당')
    expect(triggered(src, { event: 'pull_request', baseRef: 'main', changedFiles: ['docs/a.md', 'src/a.ts'] }).triggered).toBe(true)
  })

  it('paths 에 하나도 해당하지 않으면 실행하지 않는다', () => {
    const src = `on:\n  push:\n    paths: ['src/**']\n${JOBS}`
    expect(triggered(src, { ...pushMain, changedFiles: ['docs/a.md'] }).triggered).toBe(false)
    expect(triggered(src, { ...pushMain, changedFiles: ['src/a.ts'] }).triggered).toBe(true)
  })

  it('태그 push 에는 paths 필터를 적용하지 않는다', () => {
    const src = `on:\n  push:\n    tags: ['v*']\n    paths: ['src/**']\n${JOBS}`
    expect(triggered(src, { event: 'push', ref: 'refs/tags/v1.0.0', changedFiles: ['docs/a.md'] }).triggered).toBe(true)
  })

  it('workflow_dispatch 가 없으면 수동 실행되지 않는다', () => {
    expect(triggered(`on: push\n${JOBS}`, { event: 'workflow_dispatch', ref: 'refs/heads/main' }).triggered).toBe(false)
    expect(triggered(`on:\n  push:\n  workflow_dispatch:\n${JOBS}`, { event: 'workflow_dispatch', ref: 'refs/heads/main' }).triggered).toBe(true)
  })
})

describe('YAML 읽기', () => {
  it('탭 들여쓰기는 줄 번호가 있는 오류로 알려 준다', () => {
    const { workflow, error } = parseWorkflow('on: push\njobs:\n\ttest:\n\t\truns-on: ubuntu-latest\n', FILE)
    expect(workflow).toBeUndefined()
    expect(error).toMatch(/^\.github\/workflows\/ci\.yml 의 YAML 을 읽을 수 없습니다: 3번째 줄 — /)
    expect(error).toContain('탭')
  })

  it('같은 키가 두 번 있으면 한국어로 알려 준다', () => {
    const { error } = parseWorkflow('on: push\non: pull_request\njobs:\n  a:\n    runs-on: x\n', FILE)
    expect(error).toContain('같은 키')
  })

  it('on 이나 jobs 가 없으면 오류', () => {
    expect(parseWorkflow(JOBS, FILE).error).toContain('on')
    expect(parseWorkflow('on: push\n', FILE).error).toContain('jobs')
  })

  it('! 로 시작하는 값은 YAML 태그로 읽히므로 ${{ }} 로 감싸라고 알려 준다', () => {
    const src = 'on: push\njobs:\n  a:\n    if: !github.event.pull_request.head.repo.fork\n    runs-on: ubuntu-latest\n'
    expect(parseWorkflow(src, FILE).error).toBe(
      `${FILE} 의 YAML 을 읽을 수 없습니다: 4번째 줄 — ! 로 시작하는 값은 YAML 태그로 읽힙니다. \${{ !… }} 처럼 \${{ }} 로 감싸세요.`
    )
  })

  it('빈 파일이나 객체가 아닌 YAML 도 예외 없이 오류로 돌려준다', () => {
    expect(parseWorkflow('', FILE).error).toBeTruthy()
    expect(parseWorkflow('# TODO: 작성하세요\n', FILE).error).toBe(`${FILE} 이 비어 있습니다 (주석만 있습니다). on 과 jobs 를 작성하세요.`)
    expect(parseWorkflow('- a\n- b\n', FILE).error).toBeTruthy()
  })
})

describe('실행 계획', async () => {
  const { simulateWorkflow } = await import('@/lib/workflow-sim/simulate')
  const { evaluateExpression } = await import('@/lib/workflow-sim/expression')
  const sim = (source: string, scenario: Omit<WorkflowScenario, 'name'>) => simulateWorkflow(source, FILE, { name: 't', ...scenario })
  const statuses = (result: ReturnType<typeof sim>) => Object.fromEntries(result.jobs.map((j) => [j.id, j.status]))

  const PIPELINE = `on: [push, pull_request]
jobs:
  lint:
    runs-on: ubuntu-latest
    steps: [{ run: npm run lint }]
  test:
    runs-on: ubuntu-latest
    steps: [{ run: npm test }]
  build:
    needs: [lint, test]
    runs-on: ubuntu-latest
    steps: [{ run: npm run build }]
  notify:
    needs: [build]
    if: always()
    runs-on: ubuntu-latest
    steps: [{ run: echo done }]
  report:
    needs: [build]
    if: failure()
    runs-on: ubuntu-latest
    steps: [{ run: echo failed }]
`

  it('needs 로 단계를 나누고 병렬 job 은 같은 단계다', () => {
    const result = sim(PIPELINE, pushMain)
    expect(result.errors).toEqual([])
    expect(result.jobs.map((j) => [j.id, j.stage])).toEqual([['lint', 1], ['test', 1], ['build', 2], ['notify', 3], ['report', 3]])
    expect(statuses(result)).toEqual({ lint: 'success', test: 'success', build: 'success', notify: 'success', report: 'skipped' })
  })

  it('앞 job 이 실패하면 뒤 job 은 건너뛰고, always() · failure() 는 실행된다', () => {
    const result = sim(PIPELINE, { ...pushMain, failJobs: ['test'] })
    expect(statuses(result)).toEqual({ lint: 'success', test: 'failure', build: 'skipped', notify: 'success', report: 'success' })
    expect(result.jobs.find((j) => j.id === 'build')?.reason).toContain('test')
  })

  it('${{ }} 로 감싼 if 와 감싸지 않은 if 가 같다', () => {
    const job = (cond: string) => `on: [push, pull_request]
jobs:
  deploy:
    if: ${cond}
    runs-on: ubuntu-latest
    steps: [{ run: ./deploy.sh }]
`
    for (const cond of [`github.ref == 'refs/heads/main'`, `\${{ github.ref == 'refs/heads/main' }}`]) {
      expect(statuses(sim(job(cond), pushMain))).toEqual({ deploy: 'success' })
      expect(statuses(sim(job(cond), { event: 'pull_request', baseRef: 'main' }))).toEqual({ deploy: 'skipped' })
    }
  })

  it('표현식: 함수 · 연산자 · inputs · needs.result · secrets', () => {
    const base = {
      github: { ref: 'refs/tags/v1.2.0', event_name: 'push', ref_name: 'v1.2.0' },
      inputs: { version: 'v1.1.0' },
      needs: { build: { result: 'success' } },
      secrets: { TOKEN: '***' },
      matrix: {},
      status: { success: true, failure: false, cancelled: false }
    }
    expect(evaluateExpression(`startsWith(github.ref, 'refs/tags/')`, base).value).toBe(true)
    expect(evaluateExpression(`github.event_name == 'push' && !contains(github.ref, 'dev')`, base).value).toBe(true)
    expect(evaluateExpression(`inputs.version != ''`, base).value).toBe(true)
    expect(evaluateExpression(`needs.build.result == 'success'`, base).value).toBe(true)
    expect(evaluateExpression(`github.event_name == 'PUSH'`, base).value).toBe(true)
    expect(evaluateExpression(`(false || endsWith(github.ref_name, '.0'))`, base).value).toBe(true)
    expect(evaluateExpression(`hashFiles('x') != ''`, base).error).toBe(`"hashFiles('x') != ''" 은 이 앱이 해석하지 못합니다`)
  })

  it('job 의 if 에 secrets 를 쓰면 GitHub 처럼 오류로 알리고, 포크 여부는 github.event 로 판단한다', () => {
    const withSecret = `on: pull_request
jobs:
  upload:
    if: secrets.TOKEN != ''
    runs-on: ubuntu-latest
    steps: [{ run: upload }]
`
    const result = sim(withSecret, { event: 'pull_request', baseRef: 'main' })
    expect(result.errors).toEqual([`job 'upload' 의 if 에는 secrets 를 쓸 수 없습니다 (GitHub 가 워크플로를 거부합니다). 포크 PR 은 github.event.pull_request.head.repo.fork 로 거르세요.`])
    expect(result.jobs).toEqual([])

    const byFork = withSecret.replace("secrets.TOKEN != ''", '${{ !github.event.pull_request.head.repo.fork }}')
    expect(statuses(sim(byFork, { event: 'pull_request', baseRef: 'main' }))).toEqual({ upload: 'success' })
    expect(statuses(sim(byFork, { event: 'pull_request', baseRef: 'main', fork: true }))).toEqual({ upload: 'skipped' })
  })

  it('해석하지 못하는 if 는 오류로 알려 주고 그 job 은 판단하지 않는다', () => {
    const src = `on: push
jobs:
  a:
    if: hashFiles('package-lock.json') != ''
    runs-on: ubuntu-latest
    steps: [{ run: x }]
`
    const result = sim(src, pushMain)
    expect(result.errors).toEqual([`"hashFiles('package-lock.json') != ''" 은 이 앱이 해석하지 못합니다`])
    expect(result.jobs).toEqual([])
  })

  it('matrix 는 조합 × include − exclude 로 펼친다', () => {
    const src = (extra: string) => `on: push
jobs:
  test:
    runs-on: \${{ matrix.os }}
    strategy:
      matrix:
        node: [20, 22]
        os: [ubuntu-latest, windows-latest]
${extra}
    steps: [{ run: npm test }]
`
    expect(sim(src(''), pushMain).jobs[0].instances).toBe(4)
    expect(sim(src('        exclude:\n          - node: 20\n            os: windows-latest'), pushMain).jobs[0].instances).toBe(3)
    expect(
      sim(src('        exclude:\n          - node: 20\n            os: windows-latest\n        include:\n          - node: 24\n            os: ubuntu-latest'), pushMain).jobs[0].instances
    ).toBe(4)
  })

  it('보호된 environment 는 승인 전까지 기다리고, 뒤 job 도 기다린다', () => {
    const src = `on: push
jobs:
  staging:
    environment: staging
    runs-on: ubuntu-latest
    steps: [{ run: deploy staging }]
  production:
    needs: staging
    environment:
      name: production
      url: https://example.com
    runs-on: ubuntu-latest
    steps: [{ run: deploy production }]
  smoke:
    needs: production
    runs-on: ubuntu-latest
    steps: [{ run: smoke }]
`
    const protectedEnvironments = ['production']
    expect(statuses(sim(src, { ...pushMain, protectedEnvironments }))).toEqual({ staging: 'success', production: 'waiting', smoke: 'waiting' })
    expect(statuses(sim(src, { ...pushMain, protectedEnvironments, approved: ['production'] }))).toEqual({
      staging: 'success',
      production: 'success',
      smoke: 'success'
    })
    // 보호되지 않은 환경은 기다리지 않는다
    expect(statuses(sim(src, pushMain))).toEqual({ staging: 'success', production: 'success', smoke: 'success' })
  })

  it('없는 job 을 needs 하거나 순환하면 오류', () => {
    const ghost = sim(`on: push\njobs:\n  a:\n    needs: ghost\n    runs-on: x\n    steps: [{ run: x }]\n`, pushMain)
    expect(ghost.errors.join()).toContain('ghost')
    const cycle = sim(
      `on: push\njobs:\n  a:\n    needs: b\n    runs-on: x\n    steps: [{ run: x }]\n  b:\n    needs: a\n    runs-on: x\n    steps: [{ run: x }]\n`,
      pushMain
    )
    expect(cycle.errors.join()).toContain('순환')
  })

  it('트리거되지 않으면 job 이 없다', () => {
    const result = sim(`on: pull_request\n${JOBS}`, pushMain)
    expect(result.triggered).toBe(false)
    expect(result.jobs).toEqual([])
  })

  it('YAML 오류는 errors 로 돌려준다', () => {
    const result = sim('on: push\njobs:\n\ta: 1\n', pushMain)
    expect(result.triggered).toBe(false)
    expect(result.errors[0]).toContain('YAML 을 읽을 수 없습니다')
  })
})

describe('Dockerfile', async () => {
  const { parseDockerfile, simulateDockerCache } = await import('../lib/workflow-sim/dockerfile')

  const GOOD = [
    'FROM node:22',
    'WORKDIR /app',
    'COPY package*.json ./',
    'RUN npm ci',
    'COPY . .',
    'RUN npm run build'
  ].join('\n')
  const lineOf = (source: string, text: string) => source.split('\n').findIndex((l) => l.startsWith(text)) + 1

  it('소문자 명령 · \\ 이어쓰기 · 주석을 해석하고 AS 이름을 단계 이름으로 쓴다', () => {
    const source = ['# 빌드 단계', 'from node:22 as build', 'run apt-get update && \\', '    apt-get install -y git', 'copy . .'].join('\n')
    const parsed = parseDockerfile(source)
    expect(parsed.errors).toEqual([])
    expect(parsed.stages).toEqual(['build'])
    expect(parsed.instructions.map((i) => i.instruction)).toEqual(['FROM', 'RUN', 'COPY'])
    expect(parsed.instructions[1].args).toContain('apt-get install -y git')
    expect(parsed.instructions[1].line).toBe(3)
    expect(parsed.instructions.every((i) => i.stage === 'build')).toBe(true)
  })

  it('이름 없는 단계는 0, 1 … 로 부른다', () => {
    expect(parseDockerfile('FROM a\nFROM b').stages).toEqual(['0', '1'])
  })

  it('FROM 없이 시작하면 오류다', () => {
    expect(parseDockerfile('RUN echo hi').errors.length).toBeGreaterThan(0)
  })

  it('소스 파일만 바뀌면 COPY . . 부터, package.json 이 바뀌면 COPY package*.json 부터 다시 빌드한다', () => {
    const src = simulateDockerCache(GOOD, undefined, { name: '소스', changedFiles: ['src/app.ts'] })
    expect(src.stages[0].rebuildFrom).toBe(lineOf(GOOD, 'COPY . .'))
    const pkg = simulateDockerCache(GOOD, undefined, { name: '패키지', changedFiles: ['package.json'] })
    expect(pkg.stages[0].rebuildFrom).toBe(lineOf(GOOD, 'COPY package'))
  })

  it('COPY . . 가 npm ci 앞이면 소스만 바뀌어도 npm ci 앞에서 캐시가 깨진다', () => {
    const bad = ['FROM node:22', 'WORKDIR /app', 'COPY . .', 'RUN npm ci', 'RUN npm run build'].join('\n')
    const result = simulateDockerCache(bad, undefined, { name: '소스', changedFiles: ['src/app.ts'] })
    expect(result.stages[0].rebuildFrom).toBe(3)
  })

  it('.dockerignore 에 걸린 파일만 바뀌면 전부 캐시를 쓴다', () => {
    const result = simulateDockerCache(GOOD, 'node_modules\n*.md\n', { name: '문서', changedFiles: ['README.md'] })
    expect(result.stages[0].rebuildFrom).toBeNull()
  })

  it('멀티 스테이지면 마지막 단계가 최종 이미지이고, 앞 단계가 다시 빌드되면 COPY --from 부터 다시 빌드한다', () => {
    const multi = [
      'FROM node:22 AS build',
      'WORKDIR /app',
      'COPY . .',
      'RUN npm run build',
      'FROM nginx:alpine',
      'COPY --from=build /app/dist /usr/share/nginx/html'
    ].join('\n')
    const result = simulateDockerCache(multi, undefined, { name: '소스', changedFiles: ['src/app.ts'] })
    expect(result.finalStage).toBe('1')
    expect(result.finalInstructions.some((i) => i.args.startsWith('--from=build'))).toBe(true)
    expect(result.stages).toMatchObject([
      { stage: 'build', rebuildFrom: 3, rebuildInstruction: 'COPY . .' },
      { stage: '1', rebuildFrom: 6 }
    ])
  })

  it('Dockerfile 자체가 바뀌면 모든 단계를 첫 명령부터 다시 빌드한다', () => {
    const result = simulateDockerCache(GOOD, undefined, { name: '도커파일', changedFiles: ['Dockerfile'] })
    expect(result.stages[0].rebuildFrom).toBe(1)
  })
})

describe('gradeWorkflow', async () => {
  const { gradeWorkflow } = await import('../lib/workflow-sim/grade')
  const { jobOf, findStep, stepIndex } = await import('../lib/workflow-sim/helpers')
  type Spec = import('@/types/curriculum').WorkflowSpec

  const FILE = '.github/workflows/ci.yml'
  const CI = [
    'on: [push, pull_request]',
    'jobs:',
    '  test:',
    '    runs-on: ubuntu-latest',
    '    steps:',
    '      - uses: actions/checkout@v4',
    '      - run: npm test',
    '  build:',
    '    needs: test',
    '    runs-on: ubuntu-latest',
    '    steps:',
    '      - run: npm run build'
  ].join('\n')
  const spec: Spec = {
    kind: 'workflow',
    file: FILE,
    scenarios: [
      { scenario: { name: 'push', event: 'push' }, expect: { triggered: true, jobs: { test: 'success', build: 'success' } } },
      { scenario: { name: 'test 실패', event: 'push', failJobs: ['test'] }, expect: { jobs: { build: 'success' } } }
    ]
  }

  it('기대와 다른 job 상태를 이유와 함께 알려 주고, 시나리오별 결과를 남긴다', () => {
    const { errors, report } = gradeWorkflow(spec, [{ path: FILE, content: CI }])
    expect(errors).toEqual(['시나리오 "test 실패": build 은 성공 이어야 하는데 건너뜀 입니다 (needs: test 실패)'])
    expect(report.kind).toBe('workflow')
    expect(report.scenarios.map((s) => s.passed)).toEqual([true, false])
  })

  it('실행되어야 하는 시나리오에서 실행되지 않으면 이유를 알려 준다', () => {
    const only: Spec = { kind: 'workflow', file: FILE, scenarios: [{ scenario: { name: '수동', event: 'workflow_dispatch' }, expect: { triggered: true } }] }
    expect(gradeWorkflow(only, [{ path: FILE, content: CI }]).errors).toEqual([
      '시나리오 "수동": 워크플로가 실행되어야 하는데 실행되지 않습니다 (on 에 workflow_dispatch 가 없습니다)'
    ])
    const not: Spec = { kind: 'workflow', file: FILE, scenarios: [{ scenario: { name: 'push', event: 'push' }, expect: { triggered: false } }] }
    expect(gradeWorkflow(not, [{ path: FILE, content: CI }]).errors).toEqual(['시나리오 "push": 워크플로가 실행되지 않아야 하는데 실행됩니다'])
  })

  it('matrix 인스턴스 수가 다르면 알려 준다', () => {
    const m: Spec = { kind: 'workflow', file: FILE, scenarios: [{ scenario: { name: 'push', event: 'push' }, expect: { jobs: { test: { status: 'success', instances: 3 } } } }] }
    expect(gradeWorkflow(m, [{ path: FILE, content: CI }]).errors[0]).toContain('3')
  })

  it('파일이 없거나 YAML 이 깨지면 그 오류 하나만 알려 준다', () => {
    expect(gradeWorkflow(spec, []).errors).toEqual([`파일을 찾을 수 없습니다: ${FILE}`])
    const broken = gradeWorkflow(spec, [{ path: FILE, content: 'on: push\njobs:\n\tbuild: {}' }]).errors
    expect(broken).toHaveLength(1)
    expect(broken[0]).toContain('YAML')
  })

  it('구조 규칙이 실패하면 규칙의 메시지를 알려 준다', () => {
    const ruled: Spec = {
      ...spec,
      scenarios: [spec.scenarios[0]],
      rules: [
        { message: 'test job 에 actions/setup-node 단계가 없습니다', check: (wf: import('@/lib/workflow-sim').ParsedWorkflow) => Boolean(findStep(jobOf(wf, 'test'), 'actions/setup-node')) },
        { message: 'checkout 이 첫 단계여야 합니다', check: (wf: import('@/lib/workflow-sim').ParsedWorkflow) => stepIndex(jobOf(wf, 'test'), (s) => Boolean(s.uses?.startsWith('actions/checkout'))) === 0 }
      ]
    }
    expect(gradeWorkflow(ruled, [{ path: FILE, content: CI }]).errors).toEqual(['test job 에 actions/setup-node 단계가 없습니다'])
  })

  it('없는 job 은 시나리오마다 반복하지 않고 한 번만 알리고, 그동안 구조 규칙은 검사하지 않는다', () => {
    const two: Spec = {
      kind: 'workflow',
      file: FILE,
      scenarios: [
        { scenario: { name: 'a', event: 'push' }, expect: { jobs: { lint: 'success' } } },
        { scenario: { name: 'b', event: 'pull_request' }, expect: { jobs: { lint: 'success' } } }
      ],
      rules: [{ message: 'lint 규칙', check: () => false }]
    }
    expect(gradeWorkflow(two, [{ path: FILE, content: CI }]).errors).toEqual(["job 'lint' 이 워크플로에 없습니다. jobs 아래에 lint 를 만드세요."])
  })

  it('Dockerfile 캐시 기대와 다르면 실제 다시 빌드되는 명령을 알려 준다', () => {
    const docker: Spec = {
      kind: 'dockerfile',
      file: 'Dockerfile',
      scenarios: [
        { scenario: { name: '소스 변경', changedFiles: ['src/app.ts'] }, expect: { rebuildFrom: { instruction: 'COPY . .' } } },
        { scenario: { name: '문서 변경', changedFiles: ['README.md'] }, expect: { rebuildFrom: null } }
      ]
    }
    const bad = 'FROM node:22\nWORKDIR /app\nCOPY . .\nRUN npm ci'
    const good = 'FROM node:22\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nRUN npm run build'
    expect(gradeWorkflow(docker, [{ path: 'Dockerfile', content: good }]).errors).toEqual([
      '시나리오 "문서 변경": 모두 캐시 이어야 하는데 COPY . . 부터 다시 빌드 입니다'
    ])
    expect(gradeWorkflow({ ...docker, dockerignore: '*.md' }, [{ path: 'Dockerfile', content: good }]).errors).toEqual([])
    const wrong = gradeWorkflow({ ...docker, scenarios: [{ scenario: { name: '패키지', changedFiles: ['package.json'] }, expect: { rebuildFrom: { instruction: 'COPY package' } } }] }, [{ path: 'Dockerfile', content: bad }])
    expect(wrong.errors).toEqual(['시나리오 "패키지": COPY package 부터 다시 빌드되어야 하는데 COPY . . 부터 다시 빌드 입니다'])
  })

  it('기대한 Dockerfile 단계가 없으면 단계 이름을 붙이라고 알려 준다', () => {
    const docker: Spec = {
      kind: 'dockerfile',
      file: 'Dockerfile',
      scenarios: [{ scenario: { name: '소스 변경', changedFiles: ['src/a.ts'] }, expect: { rebuildFrom: { stage: 'build', instruction: 'COPY . .' } } }]
    }
    expect(gradeWorkflow(docker, [{ path: 'Dockerfile', content: 'FROM node:22\nCOPY . .' }]).errors).toEqual([
      '시나리오 "소스 변경": build 단계가 없습니다. FROM … AS build 로 단계 이름을 붙이세요.'
    ])
  })

  it('Dockerfile 규칙은 에디터의 .dockerignore 내용도 받는다', () => {
    const docker: Spec = {
      kind: 'dockerfile',
      file: 'Dockerfile',
      scenarios: [],
      rules: [{ message: '.dockerignore 에 node_modules 를 적으세요.', check: (_df, ctx) => /^node_modules$/m.test(ctx.dockerignore ?? '') }]
    }
    const dockerfile = { path: 'Dockerfile', content: 'FROM node:22' }
    expect(gradeWorkflow(docker, [dockerfile]).errors).toEqual(['.dockerignore 에 node_modules 를 적으세요.'])
    expect(gradeWorkflow(docker, [dockerfile, { path: '.dockerignore', content: 'node_modules\n' }]).errors).toEqual([])
  })

  it('validateStep 은 workflow 스텝의 시나리오 결과를 돌려준다', async () => {
    const { useValidator } = await import('@/composables/use-validator')
    const step = {
      id: 'wf-test', title: 't', order: 1, category: 'advanced' as const,
      content: { mission: '', theory: '', objectives: [] },
      initialFiles: [], hints: [],
      validator: { staticChecks: [], dynamicChecks: [], workflow: spec }
    }
    const result = await useValidator().validateStep(step, [{ name: 'ci.yml', path: FILE, content: CI }], { success: true, output: '', logs: ['Mock Runtime'] })
    expect(result.workflowReport?.scenarios).toHaveLength(2)
    expect(result.errors.every((e) => e.type === 'dynamic')).toBe(true)
    expect(result.passed).toBe(false)
  })
})
