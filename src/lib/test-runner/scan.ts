/** JS 코드에서 괄호 짝을 찾는 작은 스캐너. 문자열 · 템플릿 · 주석 · 정규식 안의 괄호는 무시한다. */

const CLOSERS: Record<string, string> = { '(': ')', '{': '}', '[': ']' }

/** 앞 코드로 보아 `/` 가 나눗셈이 아니라 정규식의 시작인지 */
function startsRegex(before: string): boolean {
  const text = before.trimEnd()
  return text === '' || /[(,=:[!&|?{};+\-*%<>~^]$/.test(text) || /(?:^|[^\w$.])(?:return|typeof|case|in|of|void|await)$/.test(text)
}

function skipQuoted(code: string, start: number): number {
  for (let i = start + 1; i < code.length; i++) {
    if (code[i] === '\\') i++
    else if (code[i] === code[start]) return i + 1
  }
  return code.length
}

function skipTemplate(code: string, start: number): number {
  for (let i = start + 1; i < code.length; i++) {
    if (code[i] === '\\') i++
    else if (code[i] === '`') return i + 1
    else if (code[i] === '$' && code[i + 1] === '{') {
      const close = findClosing(code, i + 1)
      if (close === -1) return code.length
      i = close
    }
  }
  return code.length
}

function skipRegex(code: string, start: number): number {
  let inClass = false
  for (let i = start + 1; i < code.length && code[i] !== '\n'; i++) {
    if (code[i] === '\\') i++
    else if (code[i] === '[') inClass = true
    else if (code[i] === ']') inClass = false
    else if (code[i] === '/' && !inClass) return i + 1
  }
  return start + 1
}

/** i 에서 문자열 · 템플릿 · 주석 · 정규식이 시작하면 그 다음 위치, 아니면 i */
function skipLiteral(code: string, i: number): number {
  const ch = code[i]
  if (ch === '"' || ch === "'") return skipQuoted(code, i)
  if (ch === '`') return skipTemplate(code, i)
  if (ch !== '/') return i
  if (code[i + 1] === '/') {
    const end = code.indexOf('\n', i)
    return end === -1 ? code.length : end
  }
  if (code[i + 1] === '*') {
    const end = code.indexOf('*/', i + 2)
    return end === -1 ? code.length : end + 2
  }
  // 앞 글자만 보면 되므로 가까운 부분만 잘라 본다
  return startsRegex(code.slice(Math.max(0, i - 200), i)) ? skipRegex(code, i) : i
}

/** code[openIndex] 의 여는 괄호와 짝이 맞는 닫는 괄호 위치. 없으면 -1 */
export function findClosing(code: string, openIndex: number): number {
  const open = code[openIndex]
  const close = CLOSERS[open]
  let depth = 0
  for (let i = openIndex; i < code.length; ) {
    const next = skipLiteral(code, i)
    if (next > i) {
      i = next
      continue
    }
    if (code[i] === open) depth++
    else if (code[i] === close && --depth === 0) return i
    i++
  }
  return -1
}
