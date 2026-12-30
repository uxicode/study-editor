/**
 * CI/CD 코스 묶음 4 (Docker) 가 같이 쓰는 채점 도우미.
 */
import type { DockerRule } from '@/types/curriculum'
import type { DockerInstruction } from '@/lib/workflow-sim'

type ParsedDockerfile = { instructions: DockerInstruction[]; stages: string[] }

export const DOCKERFILE = 'Dockerfile'
export const DOCKERIGNORE = '.dockerignore'

/** 단계의 명령들. stage 를 주지 않으면 마지막(최종) 단계 */
export function stageInstructions(df: ParsedDockerfile, stage?: string): DockerInstruction[] {
  const target = stage ?? df.stages[df.stages.length - 1]
  return df.instructions.filter((item) => item.stage === target)
}

/** 이 명령이 있고 인자가 패턴에 맞는가 */
export function hasInstruction(df: ParsedDockerfile, instruction: string, pattern: RegExp, stage?: string): boolean {
  return stageInstructions(df, stage).some((item) => item.instruction === instruction && pattern.test(item.args))
}

/** CMD 는 배열(exec) 형태여야 한다 */
export const CMD_EXEC_RULE: DockerRule = {
  message: 'CMD 는 CMD ["node", "파일"] 처럼 배열 형태로 쓰세요. 문자열 형태는 셸을 거쳐 실행되어 종료 신호(SIGTERM)가 node 에 전달되지 않습니다.',
  check: (df) => stageInstructions(df).some((item) => item.instruction === 'CMD' && /^\[.*\]$/.test(item.args))
}

/** .dockerignore 의 패턴 목록 (주석 · 빈 줄 제외) */
export function ignoreLines(dockerignore: string | undefined): string[] {
  return (dockerignore ?? '').split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith('#'))
}

/** 로컬 실습: Docker Desktop 이 있을 때만 해 보는 빌드 · 실행 */
export const DOCKER_LOCAL_STEPS = `Docker Desktop(또는 OrbStack 등)이 설치되어 있을 때만 해 봅니다. 없으면 건너뛰어도 됩니다.

\`\`\`bash
docker build -t my-api .
docker run --rm -p 3000:3000 my-api
\`\`\`

- 빌드 로그에서 단계마다 \`CACHED\` 가 붙은 줄은 캐시를 쓴 것입니다.
- 소스 파일 하나만 고치고 다시 \`docker build\` 하면 어느 줄부터 \`CACHED\` 가 사라지는지 볼 수 있습니다.`

/** 정답 예시 힌트 앞에 붙는 Dockerfile 채점 방식 안내 */
export const DOCKER_GRADING_NOTE = `채점은 이렇게 합니다.
1. Dockerfile 을 명령 단위로 읽습니다 (실제로 빌드하지는 않습니다).
2. 여러 상황(바뀐 파일)에서 **어느 줄부터 다시 빌드되는지** 계산해서 기대와 비교합니다.
3. 스텝마다 정한 명령 · 설정이 있는지 확인합니다.

결과 창의 "🔀 실행 계획" 에서 시나리오별로 다시 빌드가 시작되는 줄을 볼 수 있습니다.`
