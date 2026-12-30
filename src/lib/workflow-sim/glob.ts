/**
 * GitHub Actions 필터 글롭 (branches · tags · paths).
 * `*` 는 `/` 를 넘지 않고, `**` 는 넘는다. `?` 는 `/` 가 아닌 한 글자.
 */

const cache = new Map<string, RegExp>()

function toRegExp(pattern: string): RegExp {
  const cached = cache.get(pattern)
  if (cached) return cached
  let source = ''
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i]
    if (ch === '*') {
      if (pattern[i + 1] === '*') {
        // `**/` 는 0개 이상의 디렉터리
        if (pattern[i + 2] === '/') {
          source += '(?:.*/)?'
          i += 2
        } else {
          source += '.*'
          i += 1
        }
      } else {
        source += '[^/]*'
      }
    } else if (ch === '?') {
      source += '[^/]'
    } else {
      source += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&')
    }
  }
  const regExp = new RegExp(`^${source}$`)
  cache.set(pattern, regExp)
  return regExp
}

export function matchGlob(pattern: string, value: string): boolean {
  return toRegExp(pattern).test(value)
}

/** 패턴을 순서대로 보며 `!` 는 제외, 마지막으로 일치한 패턴이 결과를 정한다 */
export function matchFilters(patterns: string[], value: string): boolean {
  let matched = false
  for (const pattern of patterns) {
    const negated = pattern.startsWith('!')
    if (matchGlob(negated ? pattern.slice(1) : pattern, value)) matched = !negated
  }
  return matched
}
