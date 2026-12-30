/**
 * 시나리오에서 워크플로가 실행되는지 판단한다 (GitHub Actions 의 on 필터 규칙).
 */
import { matchFilters } from './glob'
import type { ParsedWorkflow, TriggerConfig, WorkflowScenario } from './types'

interface TriggerDecision {
  triggered: boolean
  reason: string
}

const no = (reason: string): TriggerDecision => ({ triggered: false, reason })

function stripRef(ref: string, prefix: string): string {
  return ref.startsWith(prefix) ? ref.slice(prefix.length) : ref
}

function checkNameFilters(
  config: TriggerConfig,
  name: string,
  kind: 'branches' | 'tags'
): TriggerDecision | null {
  const include = config[kind]
  const ignore = config[`${kind}-ignore`]
  if (include && !matchFilters(include, name)) return no(`${kind} 필터에 '${name}' 이 해당하지 않습니다`)
  if (ignore && matchFilters(ignore, name)) return no(`${kind}-ignore 에 '${name}' 이 해당합니다`)
  return null
}

function checkPathFilters(config: TriggerConfig, changedFiles: string[] | undefined): TriggerDecision | null {
  if (!changedFiles || changedFiles.length === 0) return null
  if (config.paths && !changedFiles.some((file) => matchFilters(config.paths!, file))) {
    return no('paths 에 해당하는 바뀐 파일이 없습니다')
  }
  if (config['paths-ignore'] && changedFiles.every((file) => matchFilters(config['paths-ignore']!, file))) {
    return no('바뀐 파일이 paths-ignore 에 모두 해당합니다')
  }
  return null
}

export function isTriggered(workflow: ParsedWorkflow, scenario: WorkflowScenario): TriggerDecision {
  const config = workflow.on[scenario.event]
  if (!config) return no(`on 에 ${scenario.event} 가 없습니다`)

  if (scenario.event === 'push') {
    const ref = scenario.ref ?? 'refs/heads/main'
    const hasBranchFilter = Boolean(config.branches || config['branches-ignore'])
    const hasTagFilter = Boolean(config.tags || config['tags-ignore'])

    if (ref.startsWith('refs/tags/')) {
      if (hasBranchFilter && !hasTagFilter) return no('branches 필터만 있어서 태그 push 에는 실행되지 않습니다')
      const tagCheck = checkNameFilters(config, stripRef(ref, 'refs/tags/'), 'tags')
      if (tagCheck) return tagCheck
      // 태그 push 에는 paths 필터를 적용하지 않는다
      return { triggered: true, reason: '태그 push' }
    }

    if (hasTagFilter && !hasBranchFilter) return no('tags 필터만 있어서 브랜치 push 에는 실행되지 않습니다')
    const branchCheck = checkNameFilters(config, stripRef(ref, 'refs/heads/'), 'branches')
    if (branchCheck) return branchCheck
    return checkPathFilters(config, scenario.changedFiles) ?? { triggered: true, reason: 'push' }
  }

  if (scenario.event === 'pull_request') {
    const base = stripRef(scenario.baseRef ?? 'main', 'refs/heads/')
    const branchCheck = checkNameFilters(config, base, 'branches')
    if (branchCheck) return branchCheck
    return checkPathFilters(config, scenario.changedFiles) ?? { triggered: true, reason: 'pull_request' }
  }

  return { triggered: true, reason: '수동 실행 (workflow_dispatch)' }
}
