/** 모듈 변환 코드나 프라미스 검사가 읽는 이름은 없는 그대로 둔다 */
const PASS_THROUGH = /^(?:__\w+|then|default|toJSON|constructor|prototype)$/

/** 없는 API 를 부르면 "~ is not a function" 대신 이 실습에서 지원하지 않는다고 알려 준다 */
export function explainMissing<T extends object>(target: T, prefix: string): T {
  return new Proxy(target, {
    get(object, key, receiver) {
      if (typeof key === 'symbol' || key in object || PASS_THROUGH.test(key)) return Reflect.get(object, key, receiver)
      return () => {
        throw new Error(`이 실습 환경에서는 ${prefix}${key}() 를 지원하지 않습니다. 이름이 맞는지 확인하거나 다른 방법으로 작성하세요.`)
      }
    }
  })
}
