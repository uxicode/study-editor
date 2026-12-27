/**
 * MySQL 문법 → SQLite 문법 변환.
 *
 * 학습 커리큘럼이 쓰는 MySQL 전용 문법만 다룬다 (AUTO_INCREMENT, 인라인 KEY, ENGINE, COMMENT, EXPLAIN,
 * INSERT IGNORE, ON DUPLICATE KEY UPDATE, SELECT ... FOR UPDATE, CURRENT_TIMESTAMP(3) 등).
 * MySQL 이 거부하는 값(VARCHAR 길이 초과, UNSIGNED 음수, INT 범위 초과, 정수 칸의 문자열)은 숨은 CHECK 제약으로 거부한다.
 * 지원하지 않는 문법은 그대로 두어 SQLite 가 오류를 내도록 한다.
 */

/** 주석을 제거하고 `;` 기준으로 구문을 나눈다 (문자열·백틱 안의 `;` 는 무시) */
export function splitSqlStatements(script: string): string[] {
  const statements: string[] = []
  let current = ''
  let i = 0

  while (i < script.length) {
    const ch = script[i]
    const next = script[i + 1]

    if (ch === '-' && next === '-') {
      while (i < script.length && script[i] !== '\n') i++
      continue
    }
    if (ch === '#') {
      while (i < script.length && script[i] !== '\n') i++
      continue
    }
    if (ch === '/' && next === '*') {
      const end = script.indexOf('*/', i + 2)
      i = end === -1 ? script.length : end + 2
      current += ' '
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch
      current += ch
      i++
      while (i < script.length) {
        current += script[i]
        if (script[i] === quote) {
          if (script[i + 1] === quote) {
            current += script[i + 1]
            i += 2
            continue
          }
          i++
          break
        }
        i++
      }
      continue
    }
    if (ch === ';') {
      if (current.trim()) statements.push(current.trim())
      current = ''
      i++
      continue
    }

    current += ch
    i++
  }

  if (current.trim()) statements.push(current.trim())
  return statements
}

/** MySQL 구문 하나를 SQLite 구문 목록으로 변환한다 (건너뛸 구문은 빈 배열) */
export function translateStatement(statement: string): string[] {
  const sql = statement.trim()

  if (/^(USE|SET|SHOW|DESCRIBE|DESC|CREATE\s+DATABASE|DROP\s+DATABASE)\b/i.test(sql)) {
    return []
  }
  if (/^START\s+TRANSACTION\b/i.test(sql)) {
    return ['BEGIN']
  }
  if (/^EXPLAIN\b/i.test(sql)) {
    const rest = sql
      .replace(/^EXPLAIN\s+(?:ANALYZE\s+|FORMAT\s*=\s*\w+\s+)?/i, '')
      .replace(/^QUERY\s+PLAN\s+/i, '')
    return [`EXPLAIN QUERY PLAN ${translateDml(rest)}`]
  }
  if (/^CREATE\s+(?:TEMPORARY\s+)?TABLE\b/i.test(sql)) {
    return translateCreateTable(sql)
  }

  return [translateDml(sql)]
}

/** NOW(), NOW(3), CURRENT_TIMESTAMP(3) → CURRENT_TIMESTAMP (SQLite 는 소수점 초 정밀도 인자를 받지 않는다) */
function replaceFunctions(sql: string): string {
  return sql.replace(/\b(?:NOW|CURRENT_TIMESTAMP|LOCALTIMESTAMP)\s*\(\s*\d*\s*\)/gi, 'CURRENT_TIMESTAMP')
}

const LOCKING_READ = /\s+(?:FOR\s+(?:UPDATE|SHARE)(?:\s+OF\s+[\w`"\s,]+?)?(?:\s+(?:NOWAIT|SKIP\s+LOCKED))?|LOCK\s+IN\s+SHARE\s+MODE)\s*$/i

/** SELECT/INSERT/UPDATE 등 데이터 조작 구문 변환 */
function translateDml(statement: string): string {
  let sql = replaceFunctions(statement)

  // SELECT ... FOR UPDATE / FOR SHARE / LOCK IN SHARE MODE → 잠금 절 제거 (SQLite 에는 행 잠금이 없다)
  sql = sql.replace(LOCKING_READ, '')

  // INSERT IGNORE INTO → INSERT OR IGNORE INTO
  sql = sql.replace(/^INSERT\s+IGNORE\s+(?:INTO\s+)?/i, 'INSERT OR IGNORE INTO ')

  return translateOnDuplicateKey(sql)
}

/**
 * INSERT ... ON DUPLICATE KEY UPDATE a = VALUES(a) → INSERT ... ON CONFLICT DO UPDATE SET a = excluded.a
 * MySQL 8 의 행 별칭(`VALUES (...) AS new ... new.a`)도 excluded 로 바꾼다.
 */
function translateOnDuplicateKey(sql: string): string {
  const match = sql.match(/\bON\s+DUPLICATE\s+KEY\s+UPDATE\b/i)
  if (!match || match.index === undefined) return sql

  let head = sql.slice(0, match.index).trimEnd()
  let assignments = sql.slice(match.index + match[0].length).trim()

  const alias = head.match(/\)\s+AS\s+([`"]?)(\w+)\1(?:\s*\([^)]*\))?$/i)
  if (alias) {
    head = head.slice(0, head.length - alias[0].length + 1)
    assignments = assignments.replace(new RegExp(`\\b${alias[2]}\\.`, 'g'), 'excluded.')
  }
  assignments = assignments.replace(/\bVALUES\s*\(\s*([`"]?\w+[`"]?)\s*\)/gi, 'excluded.$1')

  return `${head} ON CONFLICT DO UPDATE SET ${assignments}`
}

/** 학습자가 MySQL 에만 있는 기능을 썼을 때 보여 줄 안내 (채점에는 영향 없음) */
export function mysqlCompatNotices(statement: string): string[] {
  const notices: string[] = []
  if (/^\s*(?:\(\s*)?SELECT\b/i.test(statement) && LOCKING_READ.test(statement.trim())) {
    notices.push(
      'SELECT ... FOR UPDATE / FOR SHARE 는 문법만 통과합니다. 이 앱의 SQL 엔진(SQLite)은 한 사람만 접속하므로 실제 행 잠금이나 잠금 대기는 일어나지 않습니다. 잠금 동작은 로컬 MySQL 에서 터미널 두 개로 확인하세요.'
    )
  }
  return notices
}

/* ------------------------------------------------------------------ *
 * MySQL 처럼 값 거부하기
 * SQLite 는 VARCHAR(n) 길이, UNSIGNED, INT 범위, 정수 칸의 문자열을 검사하지 않는다.
 * CREATE TABLE 을 변환할 때 이름 붙은 CHECK 제약을 몰래 추가하고, 위반 오류를 MySQL 오류 문구로 바꾼다.
 * ------------------------------------------------------------------ */

const HIDDEN_PREFIX = '__mysql_'

const INTEGER_RANGES: Record<string, { signed: [string, string] | null; unsigned: string }> = {
  TINYINT: { signed: ['-128', '127'], unsigned: '255' },
  BOOL: { signed: ['-128', '127'], unsigned: '255' },
  BOOLEAN: { signed: ['-128', '127'], unsigned: '255' },
  SMALLINT: { signed: ['-32768', '32767'], unsigned: '65535' },
  MEDIUMINT: { signed: ['-8388608', '8388607'], unsigned: '16777215' },
  INT: { signed: ['-2147483648', '2147483647'], unsigned: '4294967295' },
  INTEGER: { signed: ['-2147483648', '2147483647'], unsigned: '4294967295' },
  // SQLite 정수 자체가 BIGINT 범위라 부호 있는 BIGINT 는 따로 검사할 필요가 없다
  BIGINT: { signed: null, unsigned: '18446744073709551615' }
}

const DECIMAL_TYPES = new Set(['DECIMAL', 'NUMERIC', 'DEC', 'FIXED', 'FLOAT', 'DOUBLE', 'REAL'])
const STRING_LENGTH_TYPES = new Set(['VARCHAR', 'CHAR', 'NVARCHAR', 'NCHAR'])

function hiddenChecksFor(definition: string): string[] {
  if (/\bAUTO_INCREMENT\b/i.test(definition)) return []

  const match = definition.match(/^([`"]?)(\w+)\1\s+(\w+)\s*(?:\(\s*([^)]*?)\s*\))?((?:\s*\b(?:UNSIGNED|SIGNED|ZEROFILL)\b)*)/i)
  if (!match) return []

  const [, , name, rawType, param, modifiers] = match
  const column = `"${name}"`
  const type = rawType.toUpperCase()
  const unsigned = /\bUNSIGNED\b/i.test(modifiers ?? '')
  const checks: string[] = []

  if (STRING_LENGTH_TYPES.has(type)) {
    const length = param === undefined ? (type.endsWith('CHAR') && !type.includes('VAR') ? 1 : null) : Number(param)
    if (length !== null && Number.isInteger(length)) {
      checks.push(`CONSTRAINT ${HIDDEN_PREFIX}len__${name}__${length} CHECK (length(${column}) <= ${length})`)
    }
    return checks
  }

  const integer = INTEGER_RANGES[type]
  if (integer || DECIMAL_TYPES.has(type)) {
    checks.push(`CONSTRAINT ${HIDDEN_PREFIX}num__${name}__${integer ? 'integer' : 'decimal'} CHECK (typeof(${column}) IN ('integer', 'real', 'null'))`)
  }
  if (integer) {
    const range: [string, string] | null = unsigned ? ['0', integer.unsigned] : integer.signed
    if (range) {
      const label = `${type}${unsigned ? '_UNSIGNED' : ''}`
      // BIGINT UNSIGNED 의 상한은 SQLite 정수로 표현할 수 없으므로 하한만 검사한다
      const condition = type === 'BIGINT' ? `${column} >= 0` : `${column} BETWEEN ${range[0]} AND ${range[1]}`
      checks.push(`CONSTRAINT ${HIDDEN_PREFIX}range__${name}__${label} CHECK (${condition})`)
    }
  } else if (unsigned && DECIMAL_TYPES.has(type)) {
    checks.push(`CONSTRAINT ${HIDDEN_PREFIX}range__${name}__${type}_UNSIGNED CHECK (${column} >= 0)`)
  }

  return checks
}

function rangeText(label: string): string {
  const unsigned = label.endsWith('_UNSIGNED')
  const type = label.replace(/_UNSIGNED$/, '')
  const integer = INTEGER_RANGES[type]
  if (!integer) return unsigned ? `${type} UNSIGNED 는 음수를 저장할 수 없습니다` : type
  if (unsigned) return `${type} UNSIGNED 는 0 ~ ${integer.unsigned} 만 저장할 수 있습니다`
  return integer.signed ? `${type} 는 ${integer.signed[0]} ~ ${integer.signed[1]} 만 저장할 수 있습니다` : type
}

/**
 * 숨은 CHECK 제약 위반을 MySQL 오류 문구로 바꾼다. 해당하지 않으면 원래 메시지를 그대로 돌려준다.
 * (채점의 `rejects` 검사는 원래 SQLite 메시지로 판단하므로, 화면에 보여 줄 때만 쓴다)
 */
export function toMysqlErrorMessage(message: string): string {
  const match = message.match(/CHECK constraint failed: __mysql_(len|num|range)__(\w+?)__(\w+)/)
  if (!match) return message

  const [, kind, column, detail] = match
  switch (kind) {
    case 'len':
      return `ERROR 1406 (22001): Data too long for column '${column}' — 최대 ${detail}자까지 저장할 수 있습니다`
    case 'num':
      return `ERROR 1366 (HY000): Incorrect ${detail} value for column '${column}' — 숫자 칸에 문자열은 저장할 수 없습니다`
    default:
      return `ERROR 1264 (22003): Out of range value for column '${column}' — ${rangeText(detail)}`
  }
}

interface CreateTableParts {
  head: string
  body: string
  tableName: string
}

function parseCreateTable(sql: string): CreateTableParts | null {
  const open = sql.indexOf('(')
  if (open === -1) return null

  let depth = 0
  let quote: string | null = null
  let close = -1
  for (let i = open; i < sql.length; i++) {
    const ch = sql[i]
    if (quote) {
      if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
    } else if (ch === '(') {
      depth++
    } else if (ch === ')') {
      depth--
      if (depth === 0) {
        close = i
        break
      }
    }
  }
  if (close === -1) return null

  const head = sql.slice(0, open).trim()
  const nameMatch = head.match(/([`"]?)(\w+)\1\s*$/)
  if (!nameMatch) return null

  return { head, body: sql.slice(open + 1, close), tableName: nameMatch[2] }
}

function splitTopLevel(body: string): string[] {
  const parts: string[] = []
  let depth = 0
  let quote: string | null = null
  let current = ''

  for (const ch of body) {
    if (quote) {
      current += ch
      if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      current += ch
    } else if (ch === '(') {
      depth++
      current += ch
    } else if (ch === ')') {
      depth--
      current += ch
    } else if (ch === ',' && depth === 0) {
      parts.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  if (current.trim()) parts.push(current.trim())
  return parts
}

function translateCreateTable(sql: string): string[] {
  const parts = parseCreateTable(sql)
  if (!parts) return [sql]

  const extraStatements: string[] = []
  const definitions: string[] = []

  for (const definition of splitTopLevel(parts.body)) {
    const keyMatch = definition.match(/^(UNIQUE\s+)?(?:KEY|INDEX)\s+(?:[`"]?(\w+)[`"]?\s*)?\(([^)]+)\)/i)
    if (keyMatch) {
      const [, unique, indexName, columns] = keyMatch
      if (unique) {
        definitions.push(`UNIQUE (${columns})`)
      } else {
        const name = indexName ?? `idx_${parts.tableName}_${columns.replace(/\W+/g, '_')}`
        extraStatements.push(`CREATE INDEX ${name} ON ${parts.tableName} (${columns})`)
      }
      continue
    }
    if (/^(FULLTEXT|SPATIAL)\b/i.test(definition)) continue

    definitions.push(isTableConstraint(definition) ? definition : translateColumn(definition))
  }

  return [`${parts.head} (\n  ${definitions.join(',\n  ')}\n)`, ...extraStatements]
}

function isTableConstraint(definition: string): boolean {
  return /^(CONSTRAINT\b|PRIMARY\s+KEY\b|FOREIGN\s+KEY\b|UNIQUE\b|CHECK\b)/i.test(definition)
}

function translateColumn(definition: string): string {
  const hiddenChecks = hiddenChecksFor(definition)
  let column = definition
    .replace(/\b(?:UNSIGNED|ZEROFILL)\b/gi, '')
    .replace(/\bCOMMENT\s+'(?:[^']|'')*'/gi, '')
    .replace(/\bON\s+UPDATE\s+CURRENT_TIMESTAMP(?:\s*\(\s*\d*\s*\))?/gi, '')
    .replace(/\b(?:CHARACTER\s+SET|CHARSET)\s+\w+/gi, '')
    .replace(/\bCOLLATE\s+\w+/gi, '')

  column = replaceFunctions(column)

  const enumMatch = column.match(/^([`"]?\w+[`"]?)\s+ENUM\s*\(([^)]*)\)/i)
  if (enumMatch) {
    column = column.replace(enumMatch[0], `${enumMatch[1]} TEXT CHECK (${enumMatch[1]} IN (${enumMatch[2]}))`)
  }

  if (/\bAUTO_INCREMENT\b/i.test(column)) {
    column = column
      .replace(/^([`"]?\w+[`"]?)\s+(?:TINYINT|SMALLINT|MEDIUMINT|INT|INTEGER|BIGINT)(?:\s*\(\d+\))?/i, '$1 INTEGER')
      .replace(/\bAUTO_INCREMENT\b/gi, '')
    if (/\bPRIMARY\s+KEY\b/i.test(column)) {
      column = column.replace(/\bPRIMARY\s+KEY\b/i, 'PRIMARY KEY AUTOINCREMENT')
    }
  }

  return [column, ...hiddenChecks].join(' ').replace(/\s+/g, ' ').trim()
}
