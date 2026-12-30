import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const RETRY = `/**
 * fn 을 실행하고, 실패하면 delayMs 만큼 기다렸다가 다시 시도한다.
 * 최대 times 번 시도하고, 모두 실패하면 마지막 에러를 던진다.
 */
export async function retry<T>(fn: () => Promise<T>, times: number, delayMs: number): Promise<T> {
  let lastError: unknown
  for (let attempt = 1; attempt <= times; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      if (attempt < times) {
        await new Promise((resolve) => setTimeout(resolve, delayMs))
      }
    }
  }
  throw lastError
}
`

const TOKEN = `export interface Token {
  value: string
  expiresAt: Date
}

/** 지금 시각이 만료 시각과 같거나 지났으면 만료 */
export function isExpired(token: Token): boolean {
  return Date.now() >= token.expiresAt.getTime()
}
`

export const test_2_6: CurriculumStep = {
  id: 'test-2-6',
  title: '중급 · 시간 다루기 (가짜 타이머 · setSystemTime)',
  order: 1016,
  category: 'advanced',
  content: {
    mission:
      '`src/timing.test.ts` 에 `retry` 와 `isExpired` 의 테스트를 작성하세요. `vi.useFakeTimers()` 로 기다리는 시간을 건너뛰고, `vi.setSystemTime` 으로 현재 시각을 고정합니다.',
    theory: `
      ## 시간이 들어간 코드의 문제

      \`retry(fn, 3, 1000)\` 을 진짜로 실행하면 테스트 하나에 2초가 걸립니다.
      \`isExpired\` 는 실행하는 시각에 따라 결과가 바뀝니다. 어제 통과한 테스트가 오늘 실패할 수 있습니다.

      ## 가짜 타이머

      **\`vi.useFakeTimers()\` 는 \`setTimeout\` · \`setInterval\` · \`Date\` 를 테스트가 직접 조종하는 가짜로 바꿉니다.**
      가짜 타이머에서는 시간이 저절로 흐르지 않습니다. 테스트가 앞으로 돌려야 흐릅니다.

      \`\`\`ts
      beforeEach(() => { vi.useFakeTimers() })
      afterEach(() => { vi.useRealTimers() })
      \`\`\`

      | 함수 | 하는 일 |
      |---|---|
      | \`vi.advanceTimersByTime(ms)\` | ms 만큼 시간을 흘린다 |
      | \`await vi.advanceTimersByTimeAsync(ms)\` | 위와 같고, 중간에 Promise 도 처리한다 |
      | \`await vi.runAllTimersAsync()\` | 남은 타이머를 모두 실행한다 |
      | \`vi.setSystemTime(날짜)\` | \`Date.now()\` · \`new Date()\` 가 돌려줄 시각을 정한다 |

      **async 코드 안의 타이머는 \`Async\` 가 붙은 함수를 쓰세요.** \`retry\` 는 \`await\` 와 \`setTimeout\` 을 번갈아 쓰기 때문입니다.

      ## 기다렸는지 확인하기

      \`\`\`ts
      const fn = vi.fn().mockRejectedValueOnce(new Error('일시 오류')).mockResolvedValue('ok')
      const promise = retry(fn, 3, 1000)

      await vi.advanceTimersByTimeAsync(999)
      expect(fn).toHaveBeenCalledTimes(1)    // 아직 1초가 안 지났다

      await vi.advanceTimersByTimeAsync(1)
      expect(fn).toHaveBeenCalledTimes(2)    // 1초가 지나서 다시 시도

      await expect(promise).resolves.toBe('ok')
      \`\`\`

      ## 실패할 Promise 는 먼저 붙잡기

      끝내 실패하는 \`retry\` 를 테스트할 때, 타이머를 돌리는 동안 Promise 가 실패하면 "처리되지 않은 실패" 경고가 납니다.
      **타이머를 돌리기 전에 \`expect(...).rejects\` 를 먼저 걸어 두고**, 타이머를 돌린 뒤 \`await\` 합니다.

      \`\`\`ts
      const assertion = expect(retry(fn, 3, 1000)).rejects.toThrow('계속 실패')
      await vi.runAllTimersAsync()
      await assertion
      \`\`\`

      ## 시각 고정

      \`\`\`ts
      vi.setSystemTime(new Date('2030-01-01T00:00:00Z'))
      expect(isExpired({ value: 't', expiresAt: new Date('2030-01-01T00:00:00Z') })).toBe(true)
      \`\`\`

      만료 시각과 **정확히 같은 순간**과 **1ms 전**을 확인하면 \`>=\` 와 \`>\` 를 구분할 수 있습니다.
    `,
    objectives: [
      'vi.useFakeTimers 로 기다리는 시간 건너뛰기',
      'advanceTimersByTimeAsync 로 기다림 시간까지 확인하기',
      '실패할 Promise 에 rejects 를 먼저 걸어 두기',
      'setSystemTime 으로 현재 시각을 고정해 경계값 테스트하기'
    ],
    exercise: `
1. \`beforeEach\` 에서 \`vi.useFakeTimers()\`, \`afterEach\` 에서 \`vi.useRealTimers()\` 를 부르세요.
2. 한 번 실패 후 성공하는 \`fn\` 으로, 999ms 에는 다시 시도하지 않고 1000ms 에 다시 시도하는지 확인하세요.
3. 계속 실패하는 \`fn\` 으로, 정확히 3번 시도하고 마지막 에러를 던지는지 확인하세요.
4. \`setSystemTime\` 으로 시각을 고정하고, 만료 시각과 같으면 만료 · 1ms 전이면 만료 아님을 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 4개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/retry.ts', 'src/token.ts', 'src/timing.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'retry.ts', path: 'src/retry.ts', language: 'typescript', readonly: true, content: RETRY },
    { name: 'token.ts', path: 'src/token.ts', language: 'typescript', readonly: true, content: TOKEN },
    {
      name: 'timing.test.ts',
      path: 'src/timing.test.ts',
      language: 'typescript',
      content: `import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { retry } from './retry'
import { isExpired } from './token'

// TODO: beforeEach 에서 vi.useFakeTimers(), afterEach 에서 vi.useRealTimers()

// TODO: retry 가 delayMs 만큼 기다렸다가 다시 시도하는지 확인하세요.

// TODO: retry 가 times 번 시도하고 마지막 에러를 던지는지 확인하세요.

// TODO: isExpired 의 만료 경계를 setSystemTime 으로 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [{ type: 'includes', target: 'src/timing.test.ts', pattern: 'vi.useFakeTimers(', message: 'vi.useFakeTimers() 로 가짜 타이머를 켜세요.' }],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/timing.test.ts',
      modules: { 'src/retry.ts': RETRY, 'src/token.ts': TOKEN },
      mutants: [
        { description: '다시 시도하기 전에 기다리지 않음', modules: { 'src/retry.ts': RETRY.replace('setTimeout(resolve, delayMs)', 'setTimeout(resolve, 0)') } },
        { description: '시도 횟수가 하나 적음', modules: { 'src/retry.ts': RETRY.replace('attempt <= times; attempt++', 'attempt < times; attempt++') } },
        { description: '마지막 에러 대신 새 에러를 던짐', modules: { 'src/retry.ts': RETRY.replace('  throw lastError\n', "  throw new Error('재시도 실패')\n") } },
        { description: '만료 시각과 같은 순간을 만료로 보지 않음 (>)', modules: { 'src/token.ts': TOKEN.replace('Date.now() >= token.expiresAt.getTime()', 'Date.now() > token.expiresAt.getTime()') } }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: '`vi.fn().mockRejectedValueOnce(new Error(...)).mockResolvedValue(\'ok\')` 로 한 번 실패 후 성공하는 함수를 만들고, `await vi.advanceTimersByTimeAsync(999)` 뒤와 `(1)` 뒤의 호출 횟수를 비교하세요.'
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 기다리지 않음 → 999ms 시점에 아직 1번만 불렸는지 확인
- 시도 횟수가 하나 적음 → 계속 실패하는 fn 의 호출 횟수 확인
- 새 에러를 던짐 → fn 이 던진 에러 메시지로 rejects 확인
- 만료 경계 → 만료 시각과 정확히 같은 순간`
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/timing.test.ts
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { retry } from './retry'
import { isExpired } from './token'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('retry', () => {
  test('실패하면 delayMs 를 기다렸다가 다시 시도한다', async () => {
    const fn = vi.fn().mockRejectedValueOnce(new Error('일시 오류')).mockResolvedValue('ok')
    const promise = retry(fn, 3, 1000)

    await vi.advanceTimersByTimeAsync(999)
    expect(fn).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(2)

    await expect(promise).resolves.toBe('ok')
  })

  test('times 번 모두 실패하면 마지막 에러를 던진다', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('계속 실패'))

    const assertion = expect(retry(fn, 3, 1000)).rejects.toThrow('계속 실패')
    await vi.runAllTimersAsync()
    await assertion

    expect(fn).toHaveBeenCalledTimes(3)
  })
})

describe('isExpired', () => {
  const expiresAt = new Date('2030-01-01T00:00:00Z')

  test('만료 시각과 같은 순간이면 만료', () => {
    vi.setSystemTime(expiresAt)
    expect(isExpired({ value: 't', expiresAt })).toBe(true)
  })

  test('만료 1ms 전이면 만료 아님', () => {
    vi.setSystemTime(new Date(expiresAt.getTime() - 1))
    expect(isExpired({ value: 't', expiresAt })).toBe(false)
  })
})
`
    }
  ]
}
