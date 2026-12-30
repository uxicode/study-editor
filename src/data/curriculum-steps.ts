import type { CurriculumStep } from '@/types/curriculum'
import { test_1_1 } from './steps/test-1-1'
import { test_1_2 } from './steps/test-1-2'
import { test_1_3 } from './steps/test-1-3'
import { test_1_4 } from './steps/test-1-4'
import { test_1_5 } from './steps/test-1-5'
import { test_1_final } from './steps/test-1-final'
import { test_2_1 } from './steps/test-2-1'
import { test_2_2 } from './steps/test-2-2'
import { test_2_3 } from './steps/test-2-3'
import { test_2_4 } from './steps/test-2-4'
import { test_2_5 } from './steps/test-2-5'
import { test_2_6 } from './steps/test-2-6'
import { test_2_final } from './steps/test-2-final'
import { test_3_1 } from './steps/test-3-1'
import { test_3_2 } from './steps/test-3-2'
import { test_3_3 } from './steps/test-3-3'
import { test_3_4 } from './steps/test-3-4'
import { test_4_1 } from './steps/test-4-1'
import { test_4_2 } from './steps/test-4-2'
import { test_4_3 } from './steps/test-4-3'
import { test_4_4 } from './steps/test-4-4'
import { test_4_final } from './steps/test-4-final'
import { test_5_1 } from './steps/test-5-1'
import { test_5_2 } from './steps/test-5-2'
import { test_5_3 } from './steps/test-5-3'
import { test_5_4 } from './steps/test-5-4'
import { test_5_final } from './steps/test-5-final'
import { cicd_1_1 } from './steps/cicd-1-1'
import { cicd_1_2 } from './steps/cicd-1-2'
import { cicd_1_3 } from './steps/cicd-1-3'
import { cicd_1_4 } from './steps/cicd-1-4'
import { cicd_1_final } from './steps/cicd-1-final'
import { cicd_2_1 } from './steps/cicd-2-1'
import { cicd_2_2 } from './steps/cicd-2-2'
import { cicd_2_3 } from './steps/cicd-2-3'
import { cicd_2_final } from './steps/cicd-2-final'
import { cicd_3_1 } from './steps/cicd-3-1'
import { cicd_3_2 } from './steps/cicd-3-2'
import { cicd_3_final } from './steps/cicd-3-final'
import { cicd_4_1 } from './steps/cicd-4-1'
import { cicd_4_2 } from './steps/cicd-4-2'
import { cicd_4_3 } from './steps/cicd-4-3'
import { cicd_4_final } from './steps/cicd-4-final'
import { cicd_5_1 } from './steps/cicd-5-1'
import { cicd_5_2 } from './steps/cicd-5-2'
import { cicd_5_3 } from './steps/cicd-5-3'
import { cicd_5_final } from './steps/cicd-5-final'

// Week 1 — MySQL DDL · 기본 쿼리
import { week_2_1 } from './steps/week-2-1'
import { week_2_1_p1 } from './steps/week-2-1-p1'
import { week_2_1_p2 } from './steps/week-2-1-p2'
import { week_2_1_p3 } from './steps/week-2-1-p3'
import { week_2_2 } from './steps/week-2-2'
import { week_2_2_p1 } from './steps/week-2-2-p1'
import { week_2_2_p2 } from './steps/week-2-2-p2'
import { week_2_2_p3 } from './steps/week-2-2-p3'
import { week_2_3 } from './steps/week-2-3'
import { week_2_3_p1 } from './steps/week-2-3-p1'
import { week_2_3_p2 } from './steps/week-2-3-p2'
import { week_2_3_p3 } from './steps/week-2-3-p3'
import { week_2_4 } from './steps/week-2-4'
import { week_2_4_p1 } from './steps/week-2-4-p1'
import { week_2_4_p2 } from './steps/week-2-4-p2'
import { week_2_4_p3 } from './steps/week-2-4-p3'
import { week_2_5 } from './steps/week-2-5'
import { week_2_5_p1 } from './steps/week-2-5-p1'
import { week_2_5_p2 } from './steps/week-2-5-p2'
import { week_2_5_p3 } from './steps/week-2-5-p3'
import { week_2_6 } from './steps/week-2-6'
import { week_2_6_p1 } from './steps/week-2-6-p1'
import { week_2_6_p2 } from './steps/week-2-6-p2'
import { week_2_6_p3 } from './steps/week-2-6-p3'
import { week_2_final } from './steps/week-2-final'
import { week_2_final_p1 } from './steps/week-2-final-p1'
import { week_2_final_p2 } from './steps/week-2-final-p2'
import { week_2_final_p3 } from './steps/week-2-final-p3'

// Week 2 — Prisma ORM · Layered architecture
import { week_3_1 } from './steps/week-3-1'
import { week_3_1_p1 } from './steps/week-3-1-p1'
import { week_3_1_p2 } from './steps/week-3-1-p2'
import { week_3_1_p3 } from './steps/week-3-1-p3'
import { week_3_2 } from './steps/week-3-2'
import { week_3_2_p1 } from './steps/week-3-2-p1'
import { week_3_2_p2 } from './steps/week-3-2-p2'
import { week_3_2_p3 } from './steps/week-3-2-p3'
import { week_3_3 } from './steps/week-3-3'
import { week_3_3_p1 } from './steps/week-3-3-p1'
import { week_3_3_p2 } from './steps/week-3-3-p2'
import { week_3_3_p3 } from './steps/week-3-3-p3'
import { week_3_4 } from './steps/week-3-4'
import { week_3_4_p1 } from './steps/week-3-4-p1'
import { week_3_4_p2 } from './steps/week-3-4-p2'
import { week_3_4_p3 } from './steps/week-3-4-p3'
import { week_3_5 } from './steps/week-3-5'
import { week_3_5_p1 } from './steps/week-3-5-p1'
import { week_3_5_p2 } from './steps/week-3-5-p2'
import { week_3_5_p3 } from './steps/week-3-5-p3'
import { week_3_final } from './steps/week-3-final'
import { week_3_final_p1 } from './steps/week-3-final-p1'
import { week_3_final_p2 } from './steps/week-3-final-p2'
import { week_3_final_p3 } from './steps/week-3-final-p3'

// Week 3 — Transactions · indexes · performance
import { week_4_1 } from './steps/week-4-1'
import { week_4_1_p1 } from './steps/week-4-1-p1'
import { week_4_1_p2 } from './steps/week-4-1-p2'
import { week_4_1_p3 } from './steps/week-4-1-p3'
import { week_4_2 } from './steps/week-4-2'
import { week_4_2_p1 } from './steps/week-4-2-p1'
import { week_4_2_p2 } from './steps/week-4-2-p2'
import { week_4_2_p3 } from './steps/week-4-2-p3'
import { week_4_3 } from './steps/week-4-3'
import { week_4_3_p1 } from './steps/week-4-3-p1'
import { week_4_3_p2 } from './steps/week-4-3-p2'
import { week_4_3_p3 } from './steps/week-4-3-p3'
import { week_4_4 } from './steps/week-4-4'
import { week_4_4_p1 } from './steps/week-4-4-p1'
import { week_4_4_p2 } from './steps/week-4-4-p2'
import { week_4_4_p3 } from './steps/week-4-4-p3'
import { week_4_5 } from './steps/week-4-5'
import { week_4_5_p1 } from './steps/week-4-5-p1'
import { week_4_5_p2 } from './steps/week-4-5-p2'
import { week_4_5_p3 } from './steps/week-4-5-p3'
import { week_4_6 } from './steps/week-4-6'
import { week_4_6_p1 } from './steps/week-4-6-p1'
import { week_4_6_p2 } from './steps/week-4-6-p2'
import { week_4_6_p3 } from './steps/week-4-6-p3'
import { week_4_7 } from './steps/week-4-7'
import { week_4_7_p1 } from './steps/week-4-7-p1'
import { week_4_7_p2 } from './steps/week-4-7-p2'
import { week_4_7_p3 } from './steps/week-4-7-p3'
import { week_4_8 } from './steps/week-4-8'
import { week_4_9 } from './steps/week-4-9'
import { week_4_final } from './steps/week-4-final'
import { week_4_final_p1 } from './steps/week-4-final-p1'
import { week_4_final_p2 } from './steps/week-4-final-p2'
import { week_4_final_p3 } from './steps/week-4-final-p3'

// Regex Level 1 — 기본 (메타문자 · 문자 클래스 · 수량자 · 앵커 · 플래그)
import { regex_1_1 } from './steps/regex-1-1'
import { regex_1_2 } from './steps/regex-1-2'
import { regex_1_3 } from './steps/regex-1-3'
import { regex_1_4 } from './steps/regex-1-4'
import { regex_1_5 } from './steps/regex-1-5'
import { regex_1_final } from './steps/regex-1-final'

// Regex Level 2 — 중급 (캡처 그룹 · 비캡처 · Lookahead · String 메서드)
import { regex_2_1 } from './steps/regex-2-1'
import { regex_2_2 } from './steps/regex-2-2'
import { regex_2_3 } from './steps/regex-2-3'
import { regex_2_4 } from './steps/regex-2-4'
import { regex_2_5 } from './steps/regex-2-5'
import { regex_2_final } from './steps/regex-2-final'

// Regex Level 3 — 고급 (Named 그룹 · URL 파싱 · 동적 패턴 · CSV · 로그 분석)
import { regex_3_1 } from './steps/regex-3-1'
import { regex_3_2 } from './steps/regex-3-2'
import { regex_3_3 } from './steps/regex-3-3'
import { regex_3_4 } from './steps/regex-3-4'
import { regex_3_5 } from './steps/regex-3-5'
import { regex_3_final } from './steps/regex-3-final'

// Week 5 — 데이터 처리 (map · filter · reduce · find · Object 메서드)
import { week_5_3 } from './steps/week-5-3'
import { week_5_4 } from './steps/week-5-4'
import { week_5_5 } from './steps/week-5-5'

// Week 6 — Algorithms
import { week_6_1 } from './steps/week-6-1'
import { week_6_2 } from './steps/week-6-2'
import { week_6_3 } from './steps/week-6-3'
import { week_6_4 } from './steps/week-6-4'
import { week_6_5 } from './steps/week-6-5'
import { week_6_6 } from './steps/week-6-6'
import { week_6_7 } from './steps/week-6-7'
import { week_6_8 } from './steps/week-6-8'
import { week_6_9 } from './steps/week-6-9'
import { week_6_10 } from './steps/week-6-10'
import { week_6_11 } from './steps/week-6-11'
import { week_6_12 } from './steps/week-6-12'
import { week_6_13 } from './steps/week-6-13'
import { week_6_14 } from './steps/week-6-14'
import { week_6_15 } from './steps/week-6-15'
import { week_6_final } from './steps/week-6-final'

// Week 7 — Next.js & React Hooks
import { week_7_1 } from './steps/week-7-1'
import { week_7_2 } from './steps/week-7-2'
import { week_7_3 } from './steps/week-7-3'
import { week_7_4 } from './steps/week-7-4'
import { week_7_5 } from './steps/week-7-5'
import { week_7_final } from './steps/week-7-final'

// Week 8 — Zustand & TanStack Query
import { week_8_1 } from './steps/week-8-1'
import { week_8_2 } from './steps/week-8-2'
import { week_8_3 } from './steps/week-8-3'
import { week_8_4 } from './steps/week-8-4'
import { week_8_5 } from './steps/week-8-5'
import { week_8_final } from './steps/week-8-final'

// Week 9 — Authentication & Security
import { week_9_1 } from './steps/week-9-1'
import { week_9_2 } from './steps/week-9-2'
import { week_9_3 } from './steps/week-9-3'
import { week_9_4 } from './steps/week-9-4'
import { week_9_5 } from './steps/week-9-5'
import { week_9_6 } from './steps/week-9-6'
import { week_9_7 } from './steps/week-9-7'
import { week_9_final } from './steps/week-9-final'

// Interview — 문제 해결 · 작업 구조화 · 의사소통과 협업
import { week_10_1 } from './steps/week-10-1'
import { week_10_2 } from './steps/week-10-2'
import { week_10_3 } from './steps/week-10-3'
import { week_10_4 } from './steps/week-10-4'
import { week_10_5 } from './steps/week-10-5'
import { week_10_6 } from './steps/week-10-6'
import { week_10_7 } from './steps/week-10-7'
import { week_10_8 } from './steps/week-10-8'
import { week_10_final } from './steps/week-10-final'
import { week_11_1 } from './steps/week-11-1'
import { week_11_2 } from './steps/week-11-2'
import { week_11_3 } from './steps/week-11-3'
import { week_11_4 } from './steps/week-11-4'
import { week_11_5 } from './steps/week-11-5'
import { week_11_6 } from './steps/week-11-6'
import { week_11_final } from './steps/week-11-final'
import { week_12_1 } from './steps/week-12-1'
import { week_12_2 } from './steps/week-12-2'
import { week_12_3 } from './steps/week-12-3'
import { week_12_4 } from './steps/week-12-4'
import { week_12_5 } from './steps/week-12-5'
import { week_12_6 } from './steps/week-12-6'
import { week_12_7 } from './steps/week-12-7'
import { week_12_8 } from './steps/week-12-8'
import { week_12_final } from './steps/week-12-final'

export type CurriculumType = 'sql' | 'backend' | 'focus8' | 'testing' | 'cicd' | 'regex' | 'algorithm' | 'nextjs' | 'interview'

export interface Curriculum {
  id: CurriculumType
  title: string
  icon: string
  description: string
  steps: CurriculumStep[]
  levelCounts: Record<number, number>
  /** 메뉴에 보여 줄 묶음 제목 (levelCounts 순서). 없으면 기존 주차명 규칙을 쓴다 */
  groupTitles?: string[]
}

/**
 * 선택(optional) 연습 문제.
 * 같은 문법을 반복하거나 SQL 과 거리가 먼 연습이라, 건너뛰어도 진척도 · 주차 완료에 영향이 없다.
 * 완료하면 기록은 남지만 진척도 계산에서는 빠진다.
 */
export const OPTIONAL_STEP_IDS: ReadonlySet<string> = new Set([
  // 1주차 · CREATE TABLE 기본 — 같은 문법 반복
  'week-2-1-p1', 'week-2-1-p2', 'week-2-1-p3',
  // 1주차 · 기본키와 자동증가 — ③ "취소된 주문 번호" 만 필수
  'week-2-2-p1', 'week-2-2-p2',
  // 1주차 · 제약조건 — CHECK · UNIQUE 연습만 필수
  'week-2-3-p1',
  // 2주차 · Prisma 초기 설정 — 외우는 내용
  'week-3-1-p1', 'week-3-1-p2', 'week-3-1-p3',
  // 2주차 · 모델 정의 — ① Post 모델만 필수
  'week-3-2-p2', 'week-3-2-p3',
  // 2주차 · CRUD — where · upsert 만 필수
  'week-3-3-p1',
  // 2주차 · 레이어드 아키텍처 — ③ 의존성 역전만 필수
  'week-3-5-p1', 'week-3-5-p2',
  // 2주차 · Fastify API — SQL 이 아니라 HTTP 내용
  'week-3-final-p1', 'week-3-final-p2', 'week-3-final-p3',
  // 3주차 종합 — ③ 보조 정렬 키만 SQL 과 관련
  'week-4-final-p1', 'week-4-final-p2'
])

export function isOptionalStep(stepId: string): boolean {
  return OPTIONAL_STEP_IDS.has(stepId)
}

export const CURRICULUMS: Curriculum[] = [
  {
    id: 'sql',
    title: 'SQL 집중 루트',
    icon: '🗄️',
    description: '실무·면접에 나오는 것만: 설계 → Prisma↔SQL 로그 읽기 → 인덱스 → EXPLAIN → N+1 → 트랜잭션 → 격리 수준. 백엔드 코어 스텝을 다시 묶은 순서라 완료 기록이 공유됩니다.',
    steps: [
      // 1. 스키마 설계 (1:N · 정규화 · N:M · JOIN · 종합 설계)
      week_2_4, week_2_4_p1, week_2_4_p2, week_2_4_p3,
      week_2_5, week_2_5_p1, week_2_5_p2, week_2_5_p3,
      week_2_6, week_2_6_p3,
      week_2_final, week_2_final_p1, week_2_final_p2, week_2_final_p3,
      // 2. Prisma ↔ SQL 대조 (쿼리 로그 읽기)
      week_4_6, week_4_6_p1, week_4_6_p2, week_4_6_p3,
      // 3. 인덱스
      week_4_2, week_4_2_p1, week_4_2_p2, week_4_2_p3, week_4_4_p3,
      // 4. EXPLAIN (로컬 MySQL 실습 권장)
      week_4_5, week_4_5_p1, week_4_5_p2, week_4_5_p3,
      // 5. N+1
      week_4_3, week_4_3_p1, week_4_3_p2, week_4_3_p3,
      // 6. 트랜잭션
      week_4_1, week_4_1_p1, week_4_1_p2, week_4_1_p3,
      // 7. 격리 수준
      week_4_8
    ],
    levelCounts: { 1: 14, 2: 4, 3: 5, 4: 4, 5: 4, 6: 4, 7: 1 }
  },
  {
    id: 'backend',
    title: '백엔드 코어',
    icon: '💻',
    description: 'MySQL DDL · 기본 쿼리, Prisma ORM 및 레이어드 아키텍처, ORM ↔ SQL 대조 · Raw SQL (스텝마다 연습 문제 3개 포함)',
    steps: [
      week_2_1, week_2_1_p1, week_2_1_p2, week_2_1_p3,
      week_2_2, week_2_2_p1, week_2_2_p2, week_2_2_p3,
      week_2_3, week_2_3_p1, week_2_3_p2, week_2_3_p3,
      week_2_4, week_2_4_p1, week_2_4_p2, week_2_4_p3,
      week_2_5, week_2_5_p1, week_2_5_p2, week_2_5_p3,
      week_2_6, week_2_6_p1, week_2_6_p2, week_2_6_p3,
      week_2_final, week_2_final_p1, week_2_final_p2, week_2_final_p3,

      week_3_1, week_3_1_p1, week_3_1_p2, week_3_1_p3,
      week_3_2, week_3_2_p1, week_3_2_p2, week_3_2_p3,
      week_3_3, week_3_3_p1, week_3_3_p2, week_3_3_p3,
      week_3_4, week_3_4_p1, week_3_4_p2, week_3_4_p3,
      week_3_5, week_3_5_p1, week_3_5_p2, week_3_5_p3,
      week_3_final, week_3_final_p1, week_3_final_p2, week_3_final_p3,

      week_4_1, week_4_1_p1, week_4_1_p2, week_4_1_p3,
      week_4_2, week_4_2_p1, week_4_2_p2, week_4_2_p3,
      week_4_3, week_4_3_p1, week_4_3_p2, week_4_3_p3,
      week_4_4, week_4_4_p1, week_4_4_p2, week_4_4_p3,
      week_4_5, week_4_5_p1, week_4_5_p2, week_4_5_p3,
      week_4_6, week_4_6_p1, week_4_6_p2, week_4_6_p3,
      week_4_7, week_4_7_p1, week_4_7_p2, week_4_7_p3,
      week_4_final, week_4_final_p1, week_4_final_p2, week_4_final_p3,
      week_4_8, week_4_9
    ],
    levelCounts: { 1: 28, 2: 24, 3: 34 }
  },
  {
    id: 'regex',
    title: '정규식 & 데이터 처리',
    icon: '🔍',
    description: '정규 표현식 기초부터 고급 패턴까지 + 자바스크립트 고차 함수 데이터 처리',
    steps: [
      // Level 1: 기본
      regex_1_1, regex_1_2, regex_1_3, regex_1_4, regex_1_5, regex_1_final,
      // Level 2: 중급
      regex_2_1, regex_2_2, regex_2_3, regex_2_4, regex_2_5, regex_2_final,
      // Level 3: 고급
      regex_3_1, regex_3_2, regex_3_3, regex_3_4, regex_3_5, regex_3_final,
      // 데이터 처리
      week_5_3, week_5_4, week_5_5,
    ],
    levelCounts: { 1: 6, 2: 6, 3: 9 }
  },
  {
    id: 'algorithm',
    title: '필수 알고리즘',
    icon: '🧮',
    description: '정렬, 스택/큐, 해시맵, 탐색(DFS/BFS), DP 기초',
    steps: [
      week_6_1, week_6_2, week_6_3, week_6_4,
      week_6_5, week_6_6, week_6_7, week_6_8,
      week_6_9, week_6_10, week_6_11, week_6_12,
      week_6_13, week_6_14, week_6_15, week_6_final
    ],
    levelCounts: { 1: 4, 2: 4, 3: 4, 4: 4 }
  },
  {
    id: 'nextjs',
    title: 'Next.js & 프론트엔드',
    icon: '⚛️',
    description: 'App Router, React Hooks, Zustand, TanStack Query 및 통합 인증',
    steps: [
      week_7_1, week_7_2, week_7_3, week_7_4, week_7_5, week_7_final,
      week_8_1, week_8_2, week_8_3, week_8_4, week_8_5, week_8_final,
      week_9_1, week_9_2, week_9_3, week_9_4, week_9_5, week_9_6, week_9_7, week_9_final
    ],
    levelCounts: { 1: 6, 2: 6, 3: 8 }
  },
  {
    id: 'interview',
    title: '소프트 엔지니어링 면접 대응',
    icon: '🎤',
    description: '웹 개발 면접에서 평가하는 문제 해결, 작업 구조화, 의사소통과 협업을 라이브 코딩과 서술형 답변으로 연습',
    steps: [
      // Level 1: 문제 해결 (라이브 코딩)
      week_10_1, week_10_2, week_10_3, week_10_4, week_10_5, week_10_6, week_10_7, week_10_8, week_10_final,
      // Level 2: 작업 구조화
      week_11_1, week_11_2, week_11_3, week_11_4, week_11_5, week_11_6, week_11_final,
      // Level 3: 의사소통 · 협업
      week_12_1, week_12_2, week_12_3, week_12_4, week_12_5, week_12_6, week_12_7, week_12_8, week_12_final
    ],
    levelCounts: { 1: 9, 2: 7, 3: 9 }
  }
]

/**
 * 다른 코스의 스텝을 id 로 다시 묶은 루트.
 * 스텝을 복사하지 않고 같은 객체를 가리키므로, 스텝 id 로 저장되는 완료 기록도 그대로 공유된다.
 */
interface RouteDefinition {
  id: CurriculumType
  title: string
  icon: string
  description: string
  groups: { title: string; stepIds: string[] }[]
}

/** 루트 정의의 id 를 실제 스텝으로 바꾼다. 없는 id 가 있으면 앱이 뜰 때 바로 알 수 있도록 예외를 던진다 */
export function buildRoute(route: RouteDefinition, steps: readonly CurriculumStep[]): Curriculum {
  const byId = new Map(steps.map((step) => [step.id, step] as const))
  const resolve = (id: string): CurriculumStep => {
    const step = byId.get(id)
    if (!step) throw new Error(`[${route.id}] 존재하지 않는 스텝 id 입니다: ${id}`)
    return step
  }

  return {
    id: route.id,
    title: route.title,
    icon: route.icon,
    description: route.description,
    steps: route.groups.flatMap((group) => group.stepIds.map(resolve)),
    levelCounts: Object.fromEntries(route.groups.map((group, i) => [i + 1, group.stepIds.length])),
    groupTitles: route.groups.map((group) => group.title)
  }
}

export const FOCUS_8_WEEK_ROUTE: RouteDefinition = {
  id: 'focus8',
  title: '8주 집중루트',
  icon: '📅',
  description: '저장 API → 중복 방지 → 트랜잭션 → 이력 조회를 2주씩 묶은 8주 과정. 백엔드 코어 스텝을 그대로 쓰므로 완료 기록이 공유됩니다.',
  groups: [
    {
      title: '1~2주 · 저장 API',
      stepIds: ['week-2-1', 'week-2-2', 'week-2-3', 'week-2-4', 'week-2-6', 'week-3-1', 'week-3-2', 'week-3-3', 'week-3-final']
    },
    { title: '3~4주 · 중복 방지', stepIds: ['week-3-3-p3', 'week-4-2-p1', 'week-4-9'] },
    { title: '5~6주 · 트랜잭션', stepIds: ['week-4-1', 'week-4-8'] },
    { title: '7~8주 · 이력 조회', stepIds: ['week-4-2', 'week-4-4', 'week-4-5', 'week-4-6'] }
  ]
}

/** 다른 코스를 다시 묶은 루트 (전체 스텝 목록을 만들 때는 원본 코스만 센다) */
const REBUNDLED_CURRICULUM_IDS: ReadonlySet<CurriculumType> = new Set(['sql', 'focus8'])

// 백엔드 코어 바로 다음에 보여 준다
CURRICULUMS.splice(
  CURRICULUMS.findIndex((c) => c.id === 'backend') + 1,
  0,
  buildRoute(FOCUS_8_WEEK_ROUTE, CURRICULUMS.filter((c) => !REBUNDLED_CURRICULUM_IDS.has(c.id)).flatMap((c) => c.steps))
)

// 테스트 코드 익히기: 8주 집중루트 바로 다음
CURRICULUMS.splice(CURRICULUMS.findIndex((c) => c.id === 'focus8') + 1, 0, {
  id: 'testing',
  title: '테스트 코드 익히기',
  icon: '🧪',
  description: 'Vitest 로 단위 테스트 → 테스트 더블 · 비동기 → API 테스트 → DB 테스트 → 테스트 전략. 내가 쓴 테스트가 심어 둔 버그를 잡는지 실제로 실행해서 채점합니다.',
  steps: [
    // 1 · 기초: 단위 테스트
    test_1_1, test_1_2, test_1_3, test_1_4, test_1_5, test_1_final,
    // 2 · 중급: 테스트 더블과 비동기
    test_2_1, test_2_2, test_2_3, test_2_4, test_2_5, test_2_6, test_2_final,
    // 3 · API 테스트 (Fastify)
    test_3_1, test_3_2, test_3_3, test_3_4,
    // 4 · DB 테스트 (Prisma + 로컬 MySQL)
    test_4_1, test_4_2, test_4_3, test_4_4, test_4_final,
    // 5 · 고급: 테스트 전략
    test_5_1, test_5_2, test_5_3, test_5_4, test_5_final
  ],
  levelCounts: { 1: 6, 2: 7, 3: 4, 4: 5, 5: 5 },
  groupTitles: ['1 · 기초: 단위 테스트', '2 · 중급: 테스트 더블과 비동기', '3 · API 테스트 (Fastify)', '4 · DB 테스트 (Prisma + 로컬 MySQL)', '5 · 고급: 테스트 전략']
})

// CI/CD 익히기: 테스트 코드 익히기 바로 다음
CURRICULUMS.splice(CURRICULUMS.findIndex((c) => c.id === 'testing') + 1, 0, {
  id: 'cicd',
  title: 'CI/CD 익히기',
  icon: '🚀',
  description: 'GitHub Actions 로 테스트 · 빌드 자동화(CI) → GitHub Pages · Docker 이미지 · 환경별 승인 배포(CD). 내가 쓴 워크플로가 상황별로 어떻게 실행될지 계산해서 채점합니다.',
  steps: [
    // 1 · CI 기초
    cicd_1_1, cicd_1_2, cicd_1_3, cicd_1_4, cicd_1_final,
    // 2 · CI 심화
    cicd_2_1, cicd_2_2, cicd_2_3, cicd_2_final,
    // 3 · CD: GitHub Pages
    cicd_3_1, cicd_3_2, cicd_3_final,
    // 4 · CD: Docker 이미지
    cicd_4_1, cicd_4_2, cicd_4_3, cicd_4_final,
    // 5 · CD: 환경과 승인
    cicd_5_1, cicd_5_2, cicd_5_3, cicd_5_final
  ],
  levelCounts: { 1: 5, 2: 4, 3: 3, 4: 4, 5: 4 },
  groupTitles: ['1 · CI 기초', '2 · CI 심화', '3 · CD: GitHub Pages', '4 · CD: Docker 이미지', '5 · CD: 환경과 승인']
})

/** 전체 스텝 (중복 제거). 'sql' · 'focus8' 루트는 다른 코스의 스텝을 재사용하므로 id 기준으로 한 번만 넣는다 */
export const CURRICULUM_STEPS: CurriculumStep[] = Array.from(
  new Map(
    CURRICULUMS.filter((c) => !REBUNDLED_CURRICULUM_IDS.has(c.id))
      .flatMap((c) => c.steps)
      .map((step) => [step.id, step] as const)
  ).values()
)

/**
 * 주차별 스텝 개수 (하위 호환성용)
 */
export const LEVEL_STEP_COUNTS = {
  1: 28,
  2: 24,
  3: 34,
  5: 21,  // regex 18 + 데이터처리 3
  6: 16,
  7: 6,
  8: 6,
  9: 8,
  10: 9,
  11: 7,
  12: 9
} as const
