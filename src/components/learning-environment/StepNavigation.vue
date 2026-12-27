<template>
  <div class="step-navigation-container">
    <!-- Collapsed Top Bar -->
    <div class="top-bar">
      <div class="left-section">
        <span class="week-badge">
          {{ currentWeekName }}
        </span>
        <h2 class="current-title" v-if="currentStep">
          Step {{ currentStepInWeekNumber }}. {{ cleanTitle(currentStep.title) }}
        </h2>
        <span v-if="currentStep && isOptionalStep(currentStep.id)" class="optional-badge">선택</span>
        <span v-if="isCurrentStepCompleted" class="status-badge completed">완료됨</span>
        <span v-else class="status-badge active">진행 중</span>
      </div>

      <div class="center-section">
        <div class="progress-wrapper">
          <span class="progress-text">진척도: {{ completedCount }} / {{ totalCount }}</span>
          <div class="progress-bar-bg">
            <div
              class="progress-bar-fill"
              :style="{ width: progressPercentage + '%' }"
            ></div>
          </div>
          <span class="progress-percent">{{ progressPercentage.toFixed(0) }}%</span>
        </div>
      </div>

      <div class="right-section">
        <button class="toggle-button" @click="toggleOpen">
          <span>{{ isOpen ? '커리큘럼 닫기' : '커리큘럼 전체 보기' }}</span>
          <svg
            class="chevron-icon"
            :class="{ 'rotate-180': isOpen }"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
      </div>
    </div>

    <!-- Expanded Dropdown Panel -->
    <transition name="slide-fade">
      <div v-if="isOpen" class="roadmap-panel">
        <div v-if="optionalCountInCurriculum > 0" class="roadmap-toolbar">
          <label class="optional-toggle">
            <input type="checkbox" v-model="showOptional" />
            선택 연습 {{ optionalCountInCurriculum }}개 보기
          </label>
          <span class="optional-help">선택 연습은 건너뛰어도 되고, 진척도에 들어가지 않습니다.</span>
        </div>
        <div class="roadmap-grid" :style="{ '--col-count': weeks.length }">
          <div
            v-for="(week, weekIdx) in weeks"
            :key="weekIdx"
            class="week-column"
          >
            <div class="week-header">
              <span class="week-title">{{ week.title }}</span>
              <span class="week-progress">
                {{ getWeekCompletedCount(week.steps) }} / {{ getRequiredSteps(week.steps).length }} 완료
              </span>
            </div>

            <div class="steps-list">
              <button
                v-for="step in getVisibleSteps(week.steps)"
                :key="step.id"
                class="step-card"
                :class="{
                  active: isStepActive(step.id),
                  completed: isStepCompleted(step.id),
                  locked: isStepLocked(step.id),
                  optional: isOptionalStep(step.id)
                }"
                @click="handleStepClick(step)"
              >
                <div class="step-card-left">
                  <span class="step-num">Step {{ getStepIndexInWeek(step.id, week.steps) }}</span>
                  <span class="step-name">
                    <span v-if="isOptionalStep(step.id)" class="optional-badge">선택</span>
                    {{ cleanTitle(step.title) }}
                  </span>
                </div>

                <div class="step-card-right">
                  <!-- Completed Icon -->
                  <svg
                    v-if="isStepCompleted(step.id)"
                    class="status-icon success-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>

                  <!-- Active/Current Icon -->
                  <span v-else-if="isStepActive(step.id)" class="status-pulse-badge">
                    <span class="pulse-dot"></span>
                    진행 중
                  </span>

                  <!-- Locked Icon -->
                  <svg
                    v-else-if="isStepLocked(step.id)"
                    class="status-icon lock-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCurriculum } from '@/composables/use-curriculum'
import { useAuthStore } from '@/stores/auth-store'
import type { CurriculumStep } from '@/types/curriculum'
import { CURRICULUMS, isOptionalStep } from '@/data/curriculum-steps'

const router = useRouter()
const authStore = useAuthStore()
const {
  currentStep,
  allSteps,
  userProgress,
  loadStep,
  activeCurriculumId
} = useCurriculum()

const isOpen = ref(false)

// 선택 연습 표시 여부 (기본: 접어 둠). 브라우저에만 기억한다
const OPTIONAL_PREF_KEY = 'showOptionalSteps'
function readOptionalPref(): boolean {
  try {
    return localStorage.getItem(OPTIONAL_PREF_KEY) === '1'
  } catch {
    return false
  }
}
const showOptional = ref(readOptionalPref())
watch(showOptional, (value) => {
  try {
    localStorage.setItem(OPTIONAL_PREF_KEY, value ? '1' : '0')
  } catch {
    // ignore
  }
})

function getRequiredSteps(steps: CurriculumStep[]): CurriculumStep[] {
  return steps.filter((s) => !isOptionalStep(s.id))
}

/** 선택 연습을 접어 둔 상태여도, 지금 보고 있거나 이미 푼 선택 연습은 보여 준다 */
function getVisibleSteps(steps: CurriculumStep[]): CurriculumStep[] {
  if (showOptional.value) return steps
  return steps.filter((s) => !isOptionalStep(s.id) || isStepActive(s.id) || isStepCompleted(s.id))
}

const optionalCountInCurriculum = computed(() => allSteps.value.filter((s) => isOptionalStep(s.id)).length)

function toggleOpen() {
  isOpen.value = !isOpen.value
}

// 주차명 매핑 맵
const weekTitlesMap: Record<string, string> = {
  'sql-level-1': '1. 스키마 설계 (1:N · 정규화 · JOIN)',
  'sql-level-2': '2. Prisma ↔ SQL 대조 (쿼리 로그 읽기)',
  'sql-level-3': '3. 인덱스',
  'sql-level-4': '4. EXPLAIN (실제 MySQL 로 실습)',
  'sql-level-5': '5. N+1 문제',
  'sql-level-6': '6. 트랜잭션',
  'sql-level-7': '7. 격리 수준',
  'week-1': '1주차: MySQL DDL & 기본 쿼리',
  'week-2': '2주차: Prisma ORM & 아키텍처',
  'week-3': '3주차: 트랜잭션 & 성능 최적화',
  'week-5': '1주차: 정규식 & 데이터 처리',
  'week-6-level-1': '1주차: 스택 & 큐',
  'week-6-level-2': '2주차: 그래프 & DFS',
  'week-6-level-3': '3주차: 최단 경로 & BFS',
  'week-6-level-4': '4주차: 동적 계획법 (DP)',
  'week-7': '1주차: Next.js & React Hooks',
  'week-8': '2주차: 전역 상태 관리',
  'week-9': '3주차: 로그인 및 고급 인증',
  'week-10': '1주차: 문제 해결 (라이브 코딩)',
  'week-11': '2주차: 작업 구조화',
  'week-12': '3주차: 의사소통 & 협업'
}

// 활성 커리큘럼의 스텝 동적 그룹화
const weeks = computed(() => {
  const activeCurriculum = CURRICULUMS.find(c => c.id === activeCurriculumId.value)
  if (!activeCurriculum) return []

  const result: { weekNum: number; title: string; steps: CurriculumStep[] }[] = []
  let stepOffset = 0

  const levels = Object.keys(activeCurriculum.levelCounts)
    .map(Number)
    .sort((a, b) => a - b)

  levels.forEach((level, idx) => {
    const count = activeCurriculum.levelCounts[level]
    const stepsInLevel = allSteps.value.slice(stepOffset, stepOffset + count)
    stepOffset += count

    let titleKey = ''
    if (activeCurriculumId.value === 'sql') {
      titleKey = `sql-level-${level}`
    } else if (activeCurriculumId.value === 'backend') {
      titleKey = `week-${level}`
    } else if (activeCurriculumId.value === 'regex') {
      titleKey = 'week-5'
    } else if (activeCurriculumId.value === 'nextjs') {
      titleKey = `week-${level + 6}`
    } else if (activeCurriculumId.value === 'algorithm') {
      titleKey = `week-6-level-${level}`
    } else if (activeCurriculumId.value === 'interview') {
      titleKey = `week-${level + 9}`
    }

    const title = activeCurriculum.groupTitles?.[idx] || weekTitlesMap[titleKey] || `${idx + 1}주차`

    result.push({
      weekNum: idx + 1,
      title,
      steps: stepsInLevel
    })
  })

  return result
})

const completedCount = computed(() => {
  // 현재 활성화된 커리큘럼의 필수 스텝 중 완료한 스텝 수 (선택 연습 제외)
  return getRequiredSteps(allSteps.value).filter(s => userProgress.value.completedSteps.includes(s.id)).length
})

const totalCount = computed(() => getRequiredSteps(allSteps.value).length)

const progressPercentage = computed(() => {
  if (totalCount.value === 0) return 0
  return (completedCount.value / totalCount.value) * 100
})

const currentWeekNumber = computed(() => {
  if (!currentStep.value) return 1
  const id = currentStep.value.id
  const wIndex = weeks.value.findIndex(w => w.steps.some(s => s.id === id))
  return wIndex >= 0 ? wIndex + 1 : 1
})

const currentWeekName = computed(() => {
  return `${currentWeekNumber.value}주차`
})

const currentStepInWeekNumber = computed(() => {
  if (!currentStep.value) return ''
  const activeWeek = weeks.value.find(w => w.steps.some(s => s.id === currentStep.value?.id))
  return getStepIndexInWeek(currentStep.value.id, activeWeek?.steps)
})

const isCurrentStepCompleted = computed(() => {
  if (!currentStep.value) return false
  return userProgress.value.completedSteps.includes(currentStep.value.id)
})

function getStepIndexInWeek(stepId: string, weekSteps?: CurriculumStep[]): string {
  const parts = stepId.split('-')
  if (parts.length < 3) return ''
  const val = parts[2]
  if (val === 'final') return '종합'
  
  if (weekSteps) {
    const idx = weekSteps.findIndex(s => s.id === stepId)
    if (idx >= 0) {
      return val === 'final' ? '종합' : String(idx + 1)
    }
  }
  return val
}

function getWeekCompletedCount(steps: CurriculumStep[]): number {
  return getRequiredSteps(steps).filter((s) => userProgress.value.completedSteps.includes(s.id)).length
}

function cleanTitle(title: string): string {
  return title.replace(/^\d+주차\s*·\s*/, '')
}

function isStepActive(stepId: string): boolean {
  return currentStep.value?.id === stepId
}

function isStepCompleted(stepId: string): boolean {
  return userProgress.value.completedSteps.includes(stepId)
}

function getActualWeekNum(stepId: string): number {
  const parts = stepId.split('-')
  if (parts.length >= 2) {
    return Number(parts[1])
  }
  return 1
}

function isStepLocked(stepId: string): boolean {
  const actualWeek = getActualWeekNum(stepId)
  // 기존 약속에 따라 2, 3, 4, 8, 9주차 스텝은 로그인 필요
  const requiresAuth = [2, 3, 4, 8, 9].includes(actualWeek)
  return requiresAuth && !authStore.isAuthenticated
}

async function handleStepClick(step: CurriculumStep) {
  if (isStepLocked(step.id)) {
    if (confirm('이 단계는 로그인이 필요합니다.\n로그인 페이지로 이동할까요?')) {
      isOpen.value = false
      router.push('/login')
    }
    return
  }

  // 스텝 로드
  await loadStep(step.id)
  isOpen.value = false
}
</script>

<style scoped lang="scss">
.step-navigation-container {
  position: relative;
  width: 100%;
  background: white;
  border-bottom: 1px solid #e5e7eb;
  z-index: 40;

  :global(.dark) & {
    background: #1f2937;
    border-bottom-color: #374151;
  }
}

.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 50px;
  padding: 0 24px;
}

.left-section {
  display: flex;
  align-items: center;
  gap: 12px;
}

.week-badge {
  display: inline-block;
  padding: 3px 8px;
  background: #f3f4f6;
  color: #4b5563;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;

  :global(.dark) & {
    background: #374151;
    color: #d1d5db;
  }
}

.current-title {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
  margin: 0;

  :global(.dark) & {
    color: #f9fafb;
  }
}

.status-badge {
  font-size: 10px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;

  &.completed {
    background: #d1fae5;
    color: #065f46;

    :global(.dark) & {
      background: #064e3b;
      color: #a7f3d0;
    }
  }

  &.active {
    background: #dbeafe;
    color: #1e40af;

    :global(.dark) & {
      background: #1e3a8a;
      color: #93c5fd;
    }
  }
}

.center-section {
  display: flex;
  align-items: center;
}

.progress-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
}

.progress-text {
  font-size: 11px;
  color: #6b7280;

  :global(.dark) & {
    color: #9ca3af;
  }
}

.progress-bar-bg {
  width: 140px;
  height: 6px;
  background: #e5e7eb;
  border-radius: 9999px;
  overflow: hidden;

  :global(.dark) & {
    background: #374151;
  }
}

.progress-bar-fill {
  height: 100%;
  background: #10b981;
  border-radius: 9999px;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.progress-percent {
  font-size: 11px;
  font-weight: 700;
  color: #10b981;
}

.right-section {
  display: flex;
  align-items: center;
}

.toggle-button {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: transparent;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: #f9fafb;
    border-color: #d1d5db;

    :global(.dark) & {
      background: #2d3748;
      border-color: #4a5568;
    }
  }

  :global(.dark) & {
    border-color: #4b5563;
    color: #e5e7eb;
  }
}

.chevron-icon {
  width: 14px;
  height: 14px;
  transition: transform 0.2s ease;

  &.rotate-180 {
    transform: rotate(180deg);
  }
}

/* Expanded panel */
.roadmap-panel {
  position: absolute;
  top: 100%;
  left: 0;
  width: 100%;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid #e5e7eb;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05);
  padding: 24px;
  box-sizing: border-box;
  z-index: 50;
  /* 스텝이 많아져도 화면 밖으로 잘리지 않도록 높이를 제한하고 스크롤 */
  max-height: calc(100vh - 140px);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #cbd5e1 transparent;

  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 4px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  :global(.dark) & {
    background: rgba(31, 41, 55, 0.95);
    border-bottom-color: #374151;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2);
    scrollbar-color: #4b5563 transparent;

    &::-webkit-scrollbar-thumb {
      background: #4b5563;
    }
  }
}

.roadmap-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin-bottom: 16px;
  font-size: 12px;
}

.optional-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: #374151;
  cursor: pointer;

  :global(.dark) & {
    color: #e5e7eb;
  }
}

.optional-help {
  color: #6b7280;

  :global(.dark) & {
    color: #9ca3af;
  }
}

.optional-badge {
  display: inline-block;
  margin-right: 4px;
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px dashed #9ca3af;
  font-size: 10px;
  font-weight: 600;
  color: #6b7280;
  vertical-align: middle;

  :global(.dark) & {
    border-color: #6b7280;
    color: #9ca3af;
  }
}

.step-card.optional:not(.active) {
  opacity: 0.7;
}

.roadmap-grid {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: 20px;

  @media (min-width: 768px) {
    grid-template-columns: repeat(min(2, var(--col-count, 4)), minmax(0, 1fr));
  }

  @media (min-width: 1024px) {
    grid-template-columns: repeat(var(--col-count, 4), minmax(0, 1fr));
  }
}

.week-column {
  background: #f9fafb;
  border: 1px solid #f3f4f6;
  border-radius: 12px;
  padding: 16px;

  :global(.dark) & {
    background: rgba(17, 24, 39, 0.4);
    border-color: rgba(55, 65, 81, 0.5);
  }
}

.week-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 8px;

  :global(.dark) & {
    border-bottom-color: #374151;
  }
}

.week-title {
  font-size: 12px;
  font-weight: 700;
  color: #111827;

  :global(.dark) & {
    color: #f3f4f6;
  }
}

.week-progress {
  font-size: 10px;
  font-weight: 500;
  color: #6b7280;

  :global(.dark) & {
    color: #9ca3af;
  }
}

.steps-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.step-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 10px 12px;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);

  :global(.dark) & {
    background: #1f2937;
    border-color: #374151;
  }

  &:hover:not(.locked) {
    transform: translateY(-1px);
    border-color: #cbd5e1;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);

    :global(.dark) & {
      border-color: #4b5563;
      background: #253043;
    }
  }

  &.active {
    border-color: #3b82f6;
    background: #eff6ff;
    box-shadow: 0 0 0 1px #3b82f6;

    :global(.dark) & {
      border-color: #3b82f6;
      background: rgba(30, 58, 138, 0.3);
      box-shadow: 0 0 0 1px #3b82f6;
    }
  }

  &.completed {
    border-color: #a7f3d0;
    background: rgba(240, 253, 250, 0.5);

    :global(.dark) & {
      border-color: rgba(4, 120, 87, 0.4);
      background: rgba(4, 120, 87, 0.08);
    }
  }

  &.locked {
    opacity: 0.55;
    background: #f9fafb;
    border-color: #e5e7eb;
    cursor: not-allowed;

    :global(.dark) & {
      background: #111827;
      border-color: #1f2937;
    }
  }
}

.step-card-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.step-num {
  font-size: 9px;
  font-weight: 700;
  color: #9ca3af;
  text-transform: uppercase;

  .step-card.active & {
    color: #3b82f6;
  }

  .step-card.completed & {
    color: #10b981;
  }
}

.step-name {
  font-size: 11px;
  font-weight: 500;
  color: #4b5563;

  :global(.dark) & {
    color: #d1d5db;
  }

  .step-card.active & {
    color: #1e3a8a;
    font-weight: 600;

    :global(.dark) & {
      color: #93c5fd;
    }
  }

  .step-card.completed & {
    color: #065f46;

    :global(.dark) & {
      color: #a7f3d0;
    }
  }
}

.step-card-right {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.status-icon {
  width: 14px;
  height: 14px;

  &.success-icon {
    color: #10b981;
  }

  &.lock-icon {
    color: #9ca3af;
  }
}

.status-pulse-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 9px;
  font-weight: 600;
  color: #3b82f6;
  background: #dbeafe;
  padding: 2px 5px;
  border-radius: 4px;

  :global(.dark) & {
    background: #1e3a8a;
    color: #93c5fd;
  }
}

.pulse-dot {
  width: 5px;
  height: 5px;
  background: #3b82f6;
  border-radius: 50%;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0% {
    transform: scale(0.9);
    opacity: 1;
  }
  50% {
    transform: scale(1.3);
    opacity: 0.4;
  }
  100% {
    transform: scale(0.9);
    opacity: 1;
  }
}

/* Animations */
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: all 0.25s ease-out;
}

.slide-fade-enter-from,
.slide-fade-leave-to {
  transform: translateY(-8px);
  opacity: 0;
}
</style>
