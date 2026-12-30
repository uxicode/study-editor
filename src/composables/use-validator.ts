import type { CurriculumStep } from '@/types/curriculum'
import type { RuntimeFile, ExecutionResult, ValidationResult, ValidationError } from '@/types/runtime'
import { CURRICULUM_STEPS } from '@/data/curriculum-steps'
import { useCurriculum } from '@/composables/use-curriculum'
import { stripComments } from '@/utils/strip-comments'
import { runFunctionTests } from '@/utils/function-test-runner'
import { SQL_STEP_SPECS } from '@/data/sql-checks'
import { gradeSql } from '@/lib/sql-engine'
import { gradeTestSuite, type TestSuiteReport } from '@/lib/test-runner'
import { gradeWorkflow, type WorkflowReport } from '@/lib/workflow-sim/grade'
import type { StaticCheck } from '@/types/curriculum'
import type { StepSqlSpec } from '@/types/sql-check'

/**
 * SQL 엔진이 구조를 직접 검사하는 스텝에서 정규식 정적 검사를 계속 적용할지 결정한다.
 * '주석' 설명을 요구하는 검사와 스펙이 명시한 검사만 남긴다.
 */
function isStaticCheckStillRequired(check: StaticCheck, spec: StepSqlSpec): boolean {
  return (
    check.message.includes('주석') ||
    (spec.keepStaticMessages ?? []).some((prefix) => check.message.startsWith(prefix))
  )
}

export function useValidator() {
  const { activeCurriculum } = useCurriculum()
  async function validateStep(
    step: CurriculumStep,
    files: RuntimeFile[],
    executionResult: ExecutionResult
  ): Promise<ValidationResult> {
    const errors: ValidationError[] = []
    const hints: string[] = []

    console.log('🔍 검증 시작:', step.title)
    console.log('정적 검사 항목:', step.validator.staticChecks.length)
    console.log('동적 검사 항목:', step.validator.dynamicChecks.length)
    console.log('함수 테스트 항목:', step.validator.functionTests?.length ?? 0)

    // SQL 실행 검증 (엔진을 불러올 수 있으면 구조 검사용 정규식 대신 실제 실행 결과로 판단한다)
    const sqlSpec = SQL_STEP_SPECS[step.id]
    const sqlFiles = files.filter(f => f.path.endsWith('.sql')).map(f => ({ name: f.name, content: f.content }))
    const sqlResult = sqlSpec ? await gradeSql(sqlSpec, sqlFiles) : null
    if (sqlResult?.available) {
      errors.push(...sqlResult.errors.map(message => ({ type: 'dynamic' as const, message })))
    }
    const staticChecks = sqlSpec && sqlResult?.available
      ? step.validator.staticChecks.filter(check => isStaticCheckStillRequired(check, sqlSpec))
      : step.validator.staticChecks

    // 정적 검증
    for (const check of staticChecks) {
      const targetFile = files.find(f => f.path === check.target)
      if (!targetFile) {
        errors.push({
          type: 'static',
          message: `파일을 찾을 수 없습니다: ${check.target}`
        })
        console.log('❌ 파일 없음:', check.target)
        continue
      }

      const content = step.validator.ignoreComments
        ? stripComments(targetFile.content, targetFile.path)
        : targetFile.content

      switch (check.type) {
        case 'includes':
          if (!content.includes(String(check.pattern))) {
            errors.push({
              type: 'static',
              message: check.message
            })
            console.log('❌ includes 실패:', check.pattern)
          } else {
            console.log('✓ includes 통과:', check.pattern)
          }
          break

        case 'regex':
          const regex = check.pattern instanceof RegExp 
            ? check.pattern 
            : new RegExp(check.pattern)
          if (!regex.test(content)) {
            errors.push({
              type: 'static',
              message: check.message
            })
            console.log('❌ regex 실패:', check.pattern)
          } else {
            console.log('✓ regex 통과:', check.pattern)
          }
          break

        case 'ast':
          // TODO: AST 기반 검증 구현
          console.log('⚠️ AST 검증은 아직 구현되지 않았습니다')
          break
      }
    }

    // 테스트 작성 스텝: 학습자 테스트를 정답 구현과 돌연변이에 실제로 돌려 검증
    let testSuiteReport: TestSuiteReport | undefined
    if (step.validator.testSuite) {
      const grade = await gradeTestSuite(step.validator.testSuite, files)
      testSuiteReport = grade.report
      errors.push(...grade.errors.map(message => ({ type: 'dynamic' as const, message })))
    }

    // CI/CD 스텝: 워크플로 · Dockerfile 을 시나리오별로 시뮬레이션해 검증
    let workflowReport: WorkflowReport | undefined
    if (step.validator.workflow) {
      const grade = gradeWorkflow(step.validator.workflow, files)
      workflowReport = grade.report
      errors.push(...grade.errors.map(message => ({ type: 'dynamic' as const, message })))
    }

    // 함수 테스트 (Mock Runtime 포함 — 실제 함수 호출로 검증)
    const functionTestResults = step.validator.functionTests?.length
      ? runFunctionTests(files, step.validator.functionTests)
      : []

    for (const result of functionTestResults) {
      if (result.passed) {
        console.log('✓ 함수 테스트 통과:', result.description, result.call)
        continue
      }

      errors.push({
        type: 'dynamic',
        message: result.error
          ? `${result.description}: ${result.error}`
          : `${result.description}: ${result.call} => ${result.actual} (기대값: ${result.expected})`
      })
      console.log('❌ 함수 테스트 실패:', result.description, result.call)
    }

    // 동적 검증 (Mock Runtime에서는 더 관대하게 처리)
    const isMockRuntime = executionResult.logs.some(log => 
      log.includes('코드 분석 모드') || log.includes('Mock Runtime')
    )

    if (executionResult.success && !isMockRuntime) {
      // 실제 런타임일 경우에만 동적 검증 수행
      console.log('동적 검증 수행 (실제 런타임)')
      for (const check of step.validator.dynamicChecks) {
        try {
          const passed = await check.test(executionResult)
          if (!passed) {
            errors.push({
              type: 'dynamic',
              message: check.message
            })
            console.log('❌ 동적 검증 실패')
          } else {
            console.log('✓ 동적 검증 통과')
          }
        } catch (error) {
          errors.push({
            type: 'dynamic',
            message: `검증 중 오류 발생: ${error instanceof Error ? error.message : String(error)}`
          })
          console.log('❌ 동적 검증 에러:', error)
        }
      }
    } else if (isMockRuntime) {
      // Mock Runtime일 경우: 실행 성공 + 정적 검증 통과면 OK
      console.log('✓ Mock Runtime 모드: 정적 검증으로 판단')
    }

    // 힌트 생성
    if (errors.length > 0) {
      // 에러 개수에 따라 적절한 힌트 제공
      const errorCount = errors.length
      const availableHints = step.hints.filter(h => h.level <= Math.min(3, errorCount))
      hints.push(...availableHints.map(h => h.content))
    }

    const passed = errors.length === 0

    return {
      passed,
      errors,
      hints,
      notices: sqlResult?.available && sqlResult.notices.length > 0 ? sqlResult.notices : undefined,
      testSuiteReport,
      workflowReport,
      nextStep: passed ? getNextStepId(step.id) : undefined,
      functionTestResults: functionTestResults.length > 0 ? functionTestResults : undefined
    }
  }

  function getNextStepId(currentStepId: string): string | undefined {
    // 같은 스텝이 여러 커리큘럼(예: SQL 집중 루트)에 들어 있으므로, 지금 보고 있는 커리큘럼의 순서를 우선한다
    const steps = activeCurriculum.value.steps.some((s) => s.id === currentStepId)
      ? activeCurriculum.value.steps
      : CURRICULUM_STEPS
    const idx = steps.findIndex((s) => s.id === currentStepId)
    if (idx < 0 || idx >= steps.length - 1) return undefined
    return steps[idx + 1].id
  }

  return {
    validateStep
  }
}
