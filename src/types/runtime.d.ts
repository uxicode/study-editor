export interface RuntimeFile {
  name: string
  path: string
  content: string
  readonly?: boolean
}

export interface ConsoleLogEntry {
  id: string
  type: 'log' | 'info' | 'warn' | 'error'
  args: string[]
  timestamp: string
}

export interface ExecutionResult {
  success: boolean
  output: string
  error?: string
  logs: string[]
  consoleLogs?: ConsoleLogEntry[]
  queryLogs?: PrismaQueryLog[]
}

export interface PrismaQueryLog {
  timestamp: number
  query: string
  params: unknown[]
  duration: number
}

export interface ValidationResult {
  passed: boolean
  errors: ValidationError[]
  hints: string[]
  /** 정답 여부와 무관한 안내 (예: SQL 엔진이 MySQL 과 다르게 동작하는 부분) */
  notices?: string[]
  nextStep?: string
  functionTestResults?: FunctionTestResult[]
}

export interface FunctionTestResult {
  description: string
  call: string
  expected: string
  actual: string
  passed: boolean
  error?: string
}

export interface ValidationError {
  type: 'static' | 'dynamic'
  message: string
  line?: number
  column?: number
}

export interface DBSnapshot {
  tables: DBTable[]
  timestamp: number
  schemaSQL?: string // 생성된 SQL 스키마
}

export interface DBTable {
  name: string
  columns: DBColumn[]
  rows: Record<string, unknown>[]
}

export interface DBColumn {
  name: string
  type: string
  nullable: boolean
  primaryKey: boolean
}
