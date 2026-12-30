/** 로그인이 필요한 주차 (week-N-* 등 기존 스텝) */
const LOGIN_REQUIRED_WEEKS = [2, 3, 4, 8, 9]

/** 스텝을 열려면 로그인이 필요한지. 테스트 코스(test-묶음-*)는 2번째 묶음부터 모두 필요하다 */
export function requiresLogin(stepId: string): boolean {
  const [prefix, group] = stepId.split('-')
  const groupNumber = Number(group ?? 1)
  if (prefix === 'test') return groupNumber >= 2
  return LOGIN_REQUIRED_WEEKS.includes(groupNumber)
}
