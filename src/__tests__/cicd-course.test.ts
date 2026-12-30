import { describe, it, expect } from 'vitest'
import type { CurriculumStep } from '@/types/curriculum'
import { CURRICULUMS } from '@/data/curriculum-steps'
import { gradeWorkflow, parseYaml } from '@/lib/workflow-sim'
import { cleanCodeSnippet, detectCodeSnippetType, splitCodeSnippetIntoFiles } from '@/utils/code-snippet-processor'
import { applyMultipleFiles, applySingleFile, findTargetFile } from '@/utils/file-applier'

const ALL_GROUP_TITLES = ['1 · CI 기초', '2 · CI 심화', '3 · CD: GitHub Pages', '4 · CD: Docker 이미지', '5 · CD: 환경과 승인']

const cicd = CURRICULUMS.find((c) => c.id === 'cicd')
const steps = cicd?.steps ?? []

/** answer-baseline 과 같은 흐름으로 마지막 힌트의 정답을 에디터 파일에 적용한다 */
function applyAnswer(step: CurriculumStep) {
  const files = step.initialFiles.map((f) => ({ name: f.name, path: f.path, content: f.content, readonly: f.readonly }))
  const cleaned = cleanCodeSnippet(step.hints[step.hints.length - 1]?.codeSnippet ?? '')
  const multiple = splitCodeSnippetIntoFiles(cleaned, files.map((f) => f.path))
  if (multiple.length > 0) {
    applyMultipleFiles(multiple, files, [], '')
  } else {
    const type = detectCodeSnippetType(cleaned)
    const target = type ? findTargetFile(type.targetFile, files) : null
    if (target && type) applySingleFile(target, cleaned, type.isPartialCode, [])
  }
  return files
}

describe('정답 적용: YAML · Dockerfile', () => {
  const FILES = ['.github/workflows/ci.yml', 'Dockerfile', '.dockerignore']

  it('# 경로 헤더 하나짜리 YAML 정답은 그 파일 전체를 바꾸고, 헤더는 YAML 주석이라 그대로 둬도 된다', () => {
    const snippet = '# .github/workflows/ci.yml\non: push\njobs:\n  test:\n    runs-on: ubuntu-latest\n'
    const type = detectCodeSnippetType(snippet)
    expect(type).toEqual({ targetFile: '.github/workflows/ci.yml', isPartialCode: false })
    expect(parseYaml(snippet, 'ci.yml').error).toBeUndefined()
  })

  it('findTargetFile 은 경로가 같은 파일을 찾는다', () => {
    const files = [
      { name: 'ci.yml', path: '.github/workflows/ci.yml', content: '' },
      { name: 'deploy.yml', path: '.github/workflows/deploy.yml', content: '' }
    ]
    expect(findTargetFile('.github/workflows/deploy.yml', files)?.name).toBe('deploy.yml')
  })

  it('# 경로 헤더로 여러 파일(확장자 없는 Dockerfile 포함)을 나눈다', () => {
    const snippet = '# Dockerfile\nFROM node:22\n\n# .dockerignore\nnode_modules\n\n# .github/workflows/ci.yml\non: push\n'
    const parts = splitCodeSnippetIntoFiles(snippet, FILES)
    expect(parts.map((p) => p.name)).toEqual(['Dockerfile', '.dockerignore', '.github/workflows/ci.yml'])
    expect(parts[0].content).toBe('FROM node:22')
  })

  it('에디터에 없는 경로의 # 주석은 파일 구분자로 보지 않는다', () => {
    const snippet = '# .github/workflows/ci.yml\non: push\n# 아래는 job\njobs: {}\n'
    expect(splitCodeSnippetIntoFiles(snippet, FILES)).toEqual([])
  })
})

describe('CI/CD 익히기 코스', () => {
  it('cicd 코스는 testing 다음에 있고 제목 · 아이콘 · 묶음 제목이 맞다', () => {
    const ids = CURRICULUMS.map((c) => c.id)
    expect(ids.indexOf('cicd')).toBe(ids.indexOf('testing') + 1)
    expect(cicd?.title).toBe('CI/CD 익히기')
    expect(cicd?.icon).toBe('🚀')
    const titles = cicd?.groupTitles ?? []
    expect(titles.length).toBeGreaterThan(0)
    expect(titles).toEqual(ALL_GROUP_TITLES.slice(0, titles.length))
    expect(Object.values(cicd!.levelCounts).reduce((a, b) => a + b, 0)).toBe(steps.length)
  })

  it('id · order 가 겹치지 않고 order 는 2000 보다 크다', () => {
    expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length)
    expect(new Set(steps.map((s) => s.order)).size).toBe(steps.length)
    expect(steps.every((s) => s.order > 2000)).toBe(true)
  })

  describe.each(steps.filter((s) => s.validator.workflow).map((s) => [s.id, s] as const))('%s', (_id, step) => {
    const spec = step.validator.workflow!

    it('시나리오가 3개 이상이다', () => {
      expect(spec.scenarios.length).toBeGreaterThanOrEqual(3)
    })

    it('정답을 적용하면 채점을 통과하고, 정답 YAML 은 읽을 수 있다', () => {
      const files = applyAnswer(step)
      expect(gradeWorkflow(spec, files).errors).toEqual([])
      for (const file of files.filter((f) => /\.ya?ml$/.test(f.path))) {
        expect(parseYaml(file.content, file.path).error).toBeUndefined()
      }
    })

    it('빈 템플릿도 YAML 문법은 맞다 (채점 오류가 YAML 오류가 아니라 할 일을 알려 준다)', () => {
      for (const file of step.initialFiles.filter((f) => /\.ya?ml$/.test(f.path))) {
        expect(parseYaml(file.content, file.path).error).toBeUndefined()
      }
    })

    it('steps · env 를 목록 · 객체가 아닌 값으로 잘못 써도 채점이 멈추지 않는다', () => {
      if (spec.kind !== 'workflow') return
      const broken = 'on: [push, pull_request, workflow_dispatch]\njobs:\n' + ['test', 'build', 'lint', 'deploy', 'deploy-preview', 'notify', 'upload-coverage', 'image', 'deploy-staging', 'deploy-production', 'rollback']
        .map((id) => `  ${id}:\n    runs-on: ubuntu-latest\n    env: oops\n    environment: 3\n    strategy: x\n    services: y\n    steps: npm test\n`).join('')
      const files = step.initialFiles.map((f) => ({ path: f.path, content: f.path === spec.file ? broken : f.content }))
      expect(() => gradeWorkflow(spec, files)).not.toThrow()
      expect(gradeWorkflow(spec, files).errors.length).toBeGreaterThan(0)
    })

    it('빈 템플릿은 채점을 통과하지 못한다', () => {
      const files = step.initialFiles.map((f) => ({ path: f.path, content: f.content }))
      expect(gradeWorkflow(spec, files).errors.length).toBeGreaterThan(0)
    })
  })
})
