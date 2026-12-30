/**
 * GitHub Actions 표현식(`if:` · `${{ }}`)의 일부를 해석한다.
 * 지원: 문자열 · 숫자 · true/false/null, github · inputs · needs · secrets · matrix 경로,
 * == != < <= > >= && || ! ( ), startsWith · endsWith · contains · success · failure · always · cancelled.
 * 그 밖의 문법은 "해석하지 못합니다" 오류로 돌려준다.
 */

export interface ExpressionContext {
  github: Record<string, unknown>
  inputs: Record<string, unknown>
  needs: Record<string, { result: string }>
  secrets: Record<string, unknown>
  matrix: Record<string, unknown>
  status: { success: boolean; failure: boolean; cancelled: boolean }
}

type Token =
  | { type: 'string'; value: string }
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }

class Unsupported extends Error {}

const STATUS_FUNCTIONS = ['success', 'failure', 'always', 'cancelled']
const ROOTS = ['github', 'inputs', 'needs', 'secrets', 'matrix']

/** `${{ ... }}` 로 감싼 식이면 안쪽만 꺼낸다 */
export function stripExpression(expr: string): string {
  const match = expr.match(/^\s*\$\{\{([\s\S]*)\}\}\s*$/)
  return (match ? match[1] : expr).trim()
}

export function usesStatusFunction(expr: string): boolean {
  return new RegExp(`\\b(${STATUS_FUNCTIONS.join('|')})\\s*\\(`).test(expr)
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < source.length) {
    const ch = source[i]
    if (/\s/.test(ch)) {
      i++
    } else if (ch === "'") {
      let value = ''
      i++
      while (true) {
        if (i >= source.length) throw new Unsupported()
        if (source[i] === "'") {
          if (source[i + 1] === "'") {
            value += "'"
            i += 2
            continue
          }
          i++
          break
        }
        value += source[i++]
      }
      tokens.push({ type: 'string', value })
    } else if (/[0-9]/.test(ch) || (ch === '-' && /[0-9]/.test(source[i + 1] ?? ''))) {
      const match = source.slice(i).match(/^-?\d+(\.\d+)?/)!
      tokens.push({ type: 'number', value: Number(match[0]) })
      i += match[0].length
    } else if (/[A-Za-z_]/.test(ch)) {
      const match = source.slice(i).match(/^[A-Za-z_][A-Za-z0-9_-]*(\.[A-Za-z_*][A-Za-z0-9_-]*)*/)!
      tokens.push({ type: 'ident', value: match[0] })
      i += match[0].length
    } else {
      const two = source.slice(i, i + 2)
      if (['==', '!=', '<=', '>=', '&&', '||'].includes(two)) {
        tokens.push({ type: 'op', value: two })
        i += 2
      } else if ('!()<>,'.includes(ch)) {
        tokens.push({ type: 'op', value: ch })
        i++
      } else {
        throw new Unsupported()
      }
    }
  }
  return tokens
}

function truthy(value: unknown): boolean {
  return !(value === false || value === null || value === undefined || value === '' || value === 0 || Number.isNaN(value))
}

function toNumber(value: unknown): number {
  if (value === null || value === undefined || value === '') return 0
  if (typeof value === 'boolean') return value ? 1 : 0
  return Number(value)
}

/** GitHub 처럼: 문자열끼리는 대소문자 무시, 타입이 다르면 숫자로 바꿔 비교 */
function looseEquals(a: unknown, b: unknown): boolean {
  if (typeof a === 'string' && typeof b === 'string') return a.toLowerCase() === b.toLowerCase()
  if ((a === null || a === undefined) && (b === null || b === undefined)) return true
  if (typeof a === typeof b) return a === b
  return toNumber(a) === toNumber(b)
}

function asText(value: unknown): string {
  if (value === null || value === undefined) return ''
  return String(value)
}

class Parser {
  private pos = 0
  constructor(private readonly tokens: Token[], private readonly context: ExpressionContext) {}

  parse(): unknown {
    const value = this.or()
    if (this.pos < this.tokens.length) throw new Unsupported()
    return value
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos]
  }

  private takeOp(op: string): boolean {
    const token = this.peek()
    if (token?.type === 'op' && token.value === op) {
      this.pos++
      return true
    }
    return false
  }

  private or(): unknown {
    let left = this.and()
    while (this.takeOp('||')) {
      const right = this.and()
      left = truthy(left) ? left : right
    }
    return left
  }

  private and(): unknown {
    let left = this.compare()
    while (this.takeOp('&&')) {
      const right = this.compare()
      left = truthy(left) ? right : left
    }
    return left
  }

  private compare(): unknown {
    let left = this.unary()
    while (true) {
      const token = this.peek()
      if (token?.type !== 'op' || !['==', '!=', '<', '<=', '>', '>='].includes(token.value)) return left
      this.pos++
      const right = this.unary()
      switch (token.value) {
        case '==': left = looseEquals(left, right); break
        case '!=': left = !looseEquals(left, right); break
        case '<': left = toNumber(left) < toNumber(right); break
        case '<=': left = toNumber(left) <= toNumber(right); break
        case '>': left = toNumber(left) > toNumber(right); break
        case '>=': left = toNumber(left) >= toNumber(right); break
      }
    }
  }

  private unary(): unknown {
    if (this.takeOp('!')) return !truthy(this.unary())
    return this.primary()
  }

  private primary(): unknown {
    const token = this.peek()
    if (!token) throw new Unsupported()
    this.pos++
    if (token.type === 'string' || token.type === 'number') return token.value
    if (token.type === 'op') {
      if (token.value !== '(') throw new Unsupported()
      const value = this.or()
      if (!this.takeOp(')')) throw new Unsupported()
      return value
    }
    // 식별자: 리터럴 · 함수 호출 · 경로
    if (token.value === 'true') return true
    if (token.value === 'false') return false
    if (token.value === 'null') return null
    if (this.takeOp('(')) return this.call(token.value)
    return this.lookup(token.value)
  }

  private call(name: string): unknown {
    const args: unknown[] = []
    if (!this.takeOp(')')) {
      do args.push(this.or())
      while (this.takeOp(','))
      if (!this.takeOp(')')) throw new Unsupported()
    }
    const { status } = this.context
    switch (name) {
      case 'success': return status.success
      case 'failure': return status.failure
      case 'cancelled': return status.cancelled
      case 'always': return true
      case 'startsWith': return asText(args[0]).toLowerCase().startsWith(asText(args[1]).toLowerCase())
      case 'endsWith': return asText(args[0]).toLowerCase().endsWith(asText(args[1]).toLowerCase())
      case 'contains': {
        if (Array.isArray(args[0])) return args[0].some((item) => looseEquals(item, args[1]))
        return asText(args[0]).toLowerCase().includes(asText(args[1]).toLowerCase())
      }
      default: throw new Unsupported()
    }
  }

  private lookup(path: string): unknown {
    const [root, ...rest] = path.split('.')
    if (!ROOTS.includes(root)) throw new Unsupported()
    let value: unknown = this.context[root as keyof ExpressionContext]
    for (const key of rest) {
      if (value === null || value === undefined || typeof value !== 'object') return null
      value = (value as Record<string, unknown>)[key]
    }
    return value ?? null
  }
}

export function evaluateExpression(expr: string, context: ExpressionContext): { value?: unknown; error?: string } {
  const source = stripExpression(expr)
  try {
    return { value: new Parser(tokenize(source), context).parse() }
  } catch {
    return { error: `"${source}" 은 이 앱이 해석하지 못합니다` }
  }
}

export { truthy as isTruthy }
