/**
 * 테스트 코드 익히기 코스에서 여러 스텝이 같이 쓰는 문구.
 */

/**
 * Node 로 직접 돌려 보는 로컬 실습 안내 (MySQL 불필요).
 * @param files 만들 파일 경로. 첫 번째가 구현, 마지막이 테스트 파일이라고 가정한다.
 * @param stepInstall 이 스텝에 더 필요한 설치 명령. 실습 폴더를 이미 만든 사람도 실행하도록 따로 안내한다
 */
export function vitestLocalPractice(files: string[], extra = '', stepInstall = ''): string {
  const fileList = files.map((path) => `- \`${path}\``).join('\n')
  return `앱 채점과 진짜 Vitest 결과가 같은지 내 컴퓨터에서 확인해 봅니다. 명령은 Cursor · VS Code 의 **내장 터미널**에서 실행합니다.

### 1. 처음 한 번만: 실습 폴더 만들기

\`\`\`bash
mkdir vitest-practice
cd vitest-practice
npm init -y
npm install -D vitest
\`\`\`

이미 만들었다면 건너뛰고, 터미널이 \`vitest-practice\` 폴더에 있는지만 확인하세요.
${stepInstall ? `\n**이 묶음에 필요한 패키지 설치** — 폴더를 이미 만들었어도 한 번 실행합니다.\n\n\`\`\`bash\n${stepInstall}\n\`\`\`\n` : ''}
### 2. 파일 만들기

에디터에 있는 파일을 같은 경로로 만들고 내용을 그대로 붙여 넣습니다.

${fileList}

### 3. 실행

\`\`\`bash
npx vitest run
\`\`\`

- 통과한 테스트는 \`✓\`, 실패한 테스트는 \`×\` 로 표시되고 마지막 줄에 \`Tests  3 passed (3)\` 처럼 개수가 나옵니다.
- \`npx vitest\` (run 없이) 로 실행하면 **감시 모드**가 됩니다. 파일을 저장할 때마다 자동으로 다시 실행되고, \`q\` 를 누르면 끝납니다.

### 4. 일부러 버그 넣어 보기

구현 파일(\`${files[0]}\`)의 조건 하나를 바꾸고 다시 실행해 보세요. 내 테스트가 그 버그를 잡으면 \`×\` 가 나옵니다. 이 앱의 채점도 같은 방식입니다.
${extra ? `\n${extra}` : ''}`
}

/** 정답 예시 힌트 앞에 붙는 채점 방식 안내 */
export const TEST_SUITE_GRADING_NOTE = `채점은 이렇게 합니다.
1. 내 테스트를 **올바른 코드**에 돌립니다 → 모두 통과해야 합니다.
2. 내 테스트를 **버그를 심은 코드** 여러 개에 돌립니다 → 버그마다 테스트가 하나 이상 실패해야 합니다(버그를 잡아야 합니다).`
