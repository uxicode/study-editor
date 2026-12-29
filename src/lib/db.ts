import Dexie, { type EntityTable } from 'dexie'

/**
 * 사용자 정보
 */
export interface UserEntity {
  id: string
  email: string
  passwordHash: string
  createdAt: string
}

/**
 * 세션 정보
 */
export interface SessionEntity {
  id: string
  userId: string
  email: string
  createdAt: string
}

/**
 * 사용자 진도 정보
 */
export interface UserProgressEntity {
  userId: string
  completedSteps: string[]
  currentStep: string
  currentSteps: Record<string, string>
  activeCurriculum: string
  attempts: Record<string, number>
  updatedAt: string
}

/**
 * 학습 편집기 데이터베이스
 */
class StudyEditorDB extends Dexie {
  users!: EntityTable<UserEntity, 'id'>
  sessions!: EntityTable<SessionEntity, 'id'>
  userProgress!: EntityTable<UserProgressEntity, 'userId'>

  constructor() {
    super('StudyEditorDB')
    this.version(1).stores({
      users: 'id, &email',
      sessions: 'id, userId',
      userProgress: 'userId'
    })
  }
}

export const db = new StudyEditorDB()
