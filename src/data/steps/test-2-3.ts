import type { CurriculumStep } from '@/types/curriculum'
import { TEST_SUITE_GRADING_NOTE, vitestLocalPractice } from './testing-shared'

const LOGGER = `export const logger = {
  info(message: string): void {
    console.log(\`[INFO] \${message}\`)
  }
}
`

const ORDER_SERVICE = `import { logger } from './logger'

/** 주문을 처리하고 주문 번호를 돌려준다. 처리한 주문만 한 번 로그를 남긴다 */
export function processOrder(orderId: number, amount: number): string {
  if (amount <= 0) {
    throw new Error('금액이 올바르지 않습니다.')
  }
  logger.info(\`주문 \${orderId} 처리: \${amount}원\`)
  return \`order-\${orderId}\`
}
`

export const test_2_3: CurriculumStep = {
  id: 'test-2-3',
  title: '중급 · 기존 함수 감시하기 (vi.spyOn)',
  order: 1013,
  category: 'advanced',
  content: {
    mission:
      '`src/order-service.test.ts` 에 `processOrder` 의 테스트를 작성하세요. `logger.info` 를 `vi.spyOn` 으로 감시해서, 처리한 주문만 정확한 메시지로 한 번 로그를 남기는지 확인합니다.',
    theory: `
      ## vi.spyOn

      **\`vi.spyOn(객체, '메서드이름')\` 은 이미 있는 객체의 메서드를 호출 기록이 남는 가짜로 바꿉니다.**

      \`\`\`ts
      const spy = vi.spyOn(logger, 'info')

      processOrder(1, 5000)

      expect(spy).toHaveBeenCalledWith('주문 1 처리: 5000원')
      \`\`\`

      \`vi.fn()\` 은 새 함수를 만들어 **인자로 넘길 때** 씁니다.
      \`vi.spyOn\` 은 코드가 **직접 import 해서 부르는 객체의 메서드**를 감시할 때 씁니다.

      ## 원래 동작 막기

      \`spyOn\` 만 하면 원래 메서드도 그대로 실행됩니다(콘솔에 로그가 찍힘). 막으려면 가짜 동작을 정합니다.

      \`\`\`ts
      vi.spyOn(logger, 'info').mockImplementation(() => {})
      \`\`\`

      ## 원래대로 되돌리기

      **\`vi.restoreAllMocks()\` 는 spyOn 으로 바꾼 메서드를 모두 원래대로 되돌립니다.** 보통 \`afterEach\` 에 둡니다.

      \`\`\`ts
      afterEach(() => {
        vi.restoreAllMocks()
      })
      \`\`\`

      되돌리지 않으면 다음 테스트에도 가짜가 남아서, 호출 횟수가 앞 테스트와 합쳐집니다.

      | 함수 | 하는 일 |
      |---|---|
      | \`vi.clearAllMocks()\` | 호출 기록만 지움 |
      | \`vi.resetAllMocks()\` | 호출 기록 + 정해 둔 가짜 동작 지움 |
      | \`vi.restoreAllMocks()\` | spyOn 한 메서드를 원래 메서드로 되돌림 |

      ## "안 불렸다" 도 확인한다

      금액이 0 이하인 주문은 에러를 던지고 **로그를 남기면 안 됩니다.**
      \`expect(spy).not.toHaveBeenCalled()\` 로 확인합니다.
    `,
    objectives: [
      'vi.spyOn 으로 import 한 객체의 메서드 감시하기',
      'mockImplementation 으로 원래 동작 막기',
      'afterEach 에서 restoreAllMocks 로 되돌리기',
      '불리면 안 되는 경우를 not.toHaveBeenCalled 로 확인하기'
    ],
    exercise: `
1. \`vi.spyOn(logger, 'info')\` 로 감시하고, \`afterEach\` 에서 \`vi.restoreAllMocks()\` 를 부르세요.
2. \`processOrder(1, 5000)\` 이 \`'order-1'\` 을 돌려주고, \`'주문 1 처리: 5000원'\` 로그를 **한 번** 남기는지 확인하세요.
3. 금액이 0 인 주문은 에러를 던지고 로그를 남기지 않는지 확인하세요.
    `.trim(),
    expectedOutput: '올바른 코드에서 모두 통과 + 버그 4개를 모두 잡음',
    localPractice: vitestLocalPractice(['src/order-service.ts', 'src/logger.ts', 'src/order-service.test.ts']),
    localPracticeKind: 'node'
  },
  initialFiles: [
    { name: 'order-service.ts', path: 'src/order-service.ts', language: 'typescript', readonly: true, content: ORDER_SERVICE },
    { name: 'logger.ts', path: 'src/logger.ts', language: 'typescript', readonly: true, content: LOGGER },
    {
      name: 'order-service.test.ts',
      path: 'src/order-service.test.ts',
      language: 'typescript',
      content: `import { test, expect, vi, afterEach } from 'vitest'
import { processOrder } from './order-service'
import { logger } from './logger'

// TODO: afterEach 에서 vi.restoreAllMocks() 를 부르세요.

// TODO: vi.spyOn(logger, 'info') 로 감시하고, 로그 메시지와 횟수를 확인하세요.

// TODO: 금액이 0 이면 에러 + 로그 없음을 확인하세요.
`
    }
  ],
  validator: {
    ignoreComments: true,
    staticChecks: [{ type: 'includes', target: 'src/order-service.test.ts', pattern: 'vi.spyOn(', message: 'vi.spyOn(logger, \'info\') 로 로그 호출을 감시하세요.' }],
    dynamicChecks: [],
    testSuite: {
      testFile: 'src/order-service.test.ts',
      modules: { 'src/order-service.ts': ORDER_SERVICE, 'src/logger.ts': LOGGER },
      mutants: [
        { description: '로그를 남기지 않음', modules: { 'src/order-service.ts': ORDER_SERVICE.replace('  logger.info(`주문 ${orderId} 처리: ${amount}원`)\n', '') } },
        {
          description: '로그를 두 번 남김',
          modules: { 'src/order-service.ts': ORDER_SERVICE.replace('  logger.info(`주문 ${orderId} 처리: ${amount}원`)\n', '  logger.info(`주문 ${orderId} 처리: ${amount}원`)\n  logger.info(`주문 ${orderId} 처리: ${amount}원`)\n') }
        },
        { description: '로그에 금액이 빠짐', modules: { 'src/order-service.ts': ORDER_SERVICE.replace('`주문 ${orderId} 처리: ${amount}원`', '`주문 ${orderId} 처리`') } },
        {
          description: '잘못된 주문도 로그를 먼저 남김',
          modules: {
            'src/order-service.ts': ORDER_SERVICE.replace(
              "  if (amount <= 0) {\n    throw new Error('금액이 올바르지 않습니다.')\n  }\n  logger.info(`주문 ${orderId} 처리: ${amount}원`)\n",
              "  logger.info(`주문 ${orderId} 처리: ${amount}원`)\n  if (amount <= 0) {\n    throw new Error('금액이 올바르지 않습니다.')\n  }\n"
            )
          }
        }
      ]
    }
  },
  hints: [
    {
      level: 1,
      content: "`const spy = vi.spyOn(logger, 'info').mockImplementation(() => {})` 로 감시한 뒤 `toHaveBeenCalledTimes(1)` 과 `toHaveBeenCalledWith('주문 1 처리: 5000원')` 을 함께 확인하세요."
    },
    {
      level: 2,
      content: `${TEST_SUITE_GRADING_NOTE}

이 스텝에 심은 버그:
- 로그를 안 남김 · 두 번 남김 → 횟수 확인
- 로그에 금액이 빠짐 → 메시지 전체 확인
- 잘못된 주문도 로그를 남김 → 에러 테스트에서 \`not.toHaveBeenCalled()\``
    },
    {
      level: 3,
      content: '정답 예시입니다.',
      codeSnippet: `// src/order-service.test.ts
import { test, expect, vi, afterEach } from 'vitest'
import { processOrder } from './order-service'
import { logger } from './logger'

afterEach(() => {
  vi.restoreAllMocks()
})

test('주문을 처리하고 로그를 한 번 남긴다', () => {
  const spy = vi.spyOn(logger, 'info').mockImplementation(() => {})

  expect(processOrder(1, 5000)).toBe('order-1')

  expect(spy).toHaveBeenCalledTimes(1)
  expect(spy).toHaveBeenCalledWith('주문 1 처리: 5000원')
})

test('금액이 0 이면 에러를 던지고 로그를 남기지 않는다', () => {
  const spy = vi.spyOn(logger, 'info').mockImplementation(() => {})

  expect(() => processOrder(2, 0)).toThrow('금액이 올바르지 않습니다')

  expect(spy).not.toHaveBeenCalled()
})
`
    }
  ]
}
