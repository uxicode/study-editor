/**
 * 정적 검사 전에 주석을 지운다. TODO 안내나 주석 처리한 코드가 검사를 통과시키지 않게 하기 위함이다.
 * 문자열 안의 `//`(URL 등)는 그대로 둔다.
 */
export function stripComments(content: string, path: string): string {
  if (/\.(?:[mc]?[jt]s|[jt]sx|prisma)$/.test(path)) return stripSlashComments(content)
  if (/\.ya?ml$/.test(path)) return content.replace(/(^|[ \t])#.*$/gm, '$1')
  if (/(?:^|\/)\.env[^/]*$/.test(path)) return content.replace(/^[ \t]*#.*$/gm, '')
  return content
}

function stripSlashComments(source: string): string {
  // 문자열 · 템플릿 · 이스케이프(정규식의 `\/`)를 먼저 소비해, 그 안의 `//` 를 주석으로 보지 않는다
  const token = /\\.|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`|\/\/.*|\/\*[\s\S]*?(?:\*\/|$)/g
  return source.replace(token, (match) => (match.startsWith('//') || match.startsWith('/*') ? ' ' : match))
}
