import { describe, it, expect } from 'vitest'
import { CURRICULUMS, CURRICULUM_STEPS, FOCUS_8_WEEK_ROUTE, buildRoute } from '@/data/curriculum-steps'

const focus8 = CURRICULUMS.find((c) => c.id === 'focus8')!
const backend = CURRICULUMS.find((c) => c.id === 'backend')!

describe('8주 집중루트', () => {
  it('백엔드 코어 바로 다음 코스로 추가되고, 기존 코스는 그대로다', () => {
    const ids = CURRICULUMS.map((c) => c.id)
    expect(ids.indexOf('focus8')).toBe(ids.indexOf('backend') + 1)
    expect(backend.levelCounts).toEqual({ 1: 28, 2: 24, 3: 34 })
  })

  it('정의한 순서대로 스텝을 담는다', () => {
    expect(focus8.steps.map((s) => s.id)).toEqual(FOCUS_8_WEEK_ROUTE.groups.flatMap((g) => g.stepIds))
  })

  it('스텝을 복사하지 않고 백엔드 코어의 같은 객체를 가리킨다 (완료 기록 공유)', () => {
    for (const step of focus8.steps) {
      expect(backend.steps.find((s) => s.id === step.id)).toBe(step)
    }
  })

  it('주차 묶음 제목과 개수가 맞다', () => {
    expect(focus8.groupTitles).toEqual(['1~2주 · 저장 API', '3~4주 · 중복 방지', '5~6주 · 트랜잭션', '7~8주 · 이력 조회'])
    expect(focus8.levelCounts).toEqual({ 1: 9, 2: 3, 3: 2, 4: 4 })
    expect(Object.values(focus8.levelCounts).reduce((a, b) => a + b, 0)).toBe(focus8.steps.length)
  })

  it('전체 스텝 목록에 중복으로 들어가지 않는다', () => {
    const ids = CURRICULUM_STEPS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('없는 id 를 쓰면 바로 알려 준다', () => {
    expect(() =>
      buildRoute({ ...FOCUS_8_WEEK_ROUTE, groups: [{ title: 'x', stepIds: ['week-2-1', 'no-such-step'] }] }, backend.steps)
    ).toThrow('no-such-step')
  })
})

describe('8주 집중루트의 "다음 단계"', () => {
  it('정답을 맞히면 이 루트의 순서대로 다음 스텝을 알려 준다', async () => {
    const { vi } = await import('vitest')
    const { useCurriculum } = await import('@/composables/use-curriculum')
    const { useValidator } = await import('@/composables/use-validator')
    const { cleanCodeSnippet, splitCodeSnippetIntoFiles, detectCodeSnippetType } = await import('@/utils/code-snippet-processor')
    const { applyMultipleFiles, applySingleFile, findTargetFile } = await import('@/utils/file-applier')
    vi.spyOn(console, 'log').mockImplementation(() => undefined)

    const { activeCurriculumId } = useCurriculum()
    const { validateStep } = useValidator()

    async function nextAfter(curriculumId: 'focus8' | 'backend', stepId: string) {
      activeCurriculumId.value = curriculumId
      const step = CURRICULUM_STEPS.find((s) => s.id === stepId)!
      const files = step.initialFiles.map((f) => ({ name: f.name, path: f.path, content: f.content, readonly: f.readonly }))
      const snippet = cleanCodeSnippet(step.hints[step.hints.length - 1].codeSnippet ?? '')
      const multiple = splitCodeSnippetIntoFiles(snippet, files.map((f) => f.path))
      if (multiple.length > 0) {
        applyMultipleFiles(multiple, files, [], '')
      } else {
        const type = detectCodeSnippetType(snippet)!
        applySingleFile(findTargetFile(type.targetFile, files)!, snippet, type.isPartialCode, [])
      }
      const result = await validateStep(step, files, { success: true, output: '', logs: ['Mock Runtime'] })
      expect(result.errors).toEqual([])
      return result.nextStep
    }

    try {
      // 묶음 경계를 넘어가는 곳 (백엔드 코어에서는 다음 스텝이 전혀 다르다)
      expect(await nextAfter('focus8', 'week-3-final')).toBe('week-3-3-p3')
      expect(await nextAfter('focus8', 'week-4-2-p1')).toBe('week-4-9')
      expect(await nextAfter('focus8', 'week-4-9')).toBe('week-4-1')
      expect(await nextAfter('focus8', 'week-4-8')).toBe('week-4-2')
      expect(await nextAfter('focus8', 'week-4-6')).toBeUndefined()

      expect(await nextAfter('backend', 'week-3-final')).toBe('week-3-final-p1')
      expect(await nextAfter('backend', 'week-4-8')).toBe('week-4-9')
      expect(await nextAfter('backend', 'week-4-9')).toBeUndefined()
    } finally {
      activeCurriculumId.value = 'backend'
      vi.restoreAllMocks()
    }
  })
})
