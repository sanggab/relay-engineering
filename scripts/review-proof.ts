import assert from 'node:assert/strict'
import { parse, stringify } from 'yaml'
import { generate, simulate, tickets, validate, type Status, type Step } from '../src/engine'

const ticket = tickets.find(t => t.id === 'COM-128')
assert.ok(ticket)
assert.equal(ticket.after, 30000)

// 생성기와 독립적으로 적은 기대 조건이다. 생성기와 검사기가 함께 바뀌어도 이 예시의 누락을 잡는다.
const allowed = {
  ticket: 'COM-128',
  policy: 'POL-021',
  spec: 'UI-041',
  cases: [
    { id: 'QA-01', screen: 'cart', amount: 29999, expected: '배송비 3,000원' },
    { id: 'QA-02', screen: 'cart', amount: 30000, expected: '무료배송 적용' },
    { id: 'QA-03', screen: 'order', amount: 30001, expected: '주문서' },
    { id: 'QA-04', screen: 'order', amount: 30001, expected: '무료배송 적용', requires: 'QA-03' },
  ],
}
const draft = generate(ticket)
assert.deepEqual(parse(draft), allowed)
assert.equal(validate(ticket, draft), null)

// 한 번에 조건 하나만 바꾼다. 유효한 YAML을 유지해 문법 오류 때문에 거부되는 일을 피한다.
const changes: [string, (plan: typeof allowed) => void][] = [
  ['30,000원 검사 삭제', p => p.cases.splice(1, 1)],
  ['30,000원 기대값을 유료 배송으로 변경', p => { p.cases[1].expected = '배송비 3,000원' }],
  ['정책 ID를 POL-000으로 변경', p => { p.policy = 'POL-000' }],
  ['주문서 혜택 검사의 진입 조건 삭제', p => { delete p.cases[3].requires }],
]
for (const [name, edit] of changes) {
  const plan = structuredClone(allowed)
  edit(plan)
  assert.notDeepEqual(plan, allowed, name)
  const yaml = stringify(plan)
  assert.deepEqual(parse(yaml), plan, name)
  const reason = validate(ticket, yaml)
  assert.ok(reason, name)
  assert.throws(() => simulate(ticket, yaml, '2.4.1', true), { message: reason }, name)
}

const initial = simulate(ticket, draft, '2.4.0', false)
const corrected = simulate(ticket, draft, '2.4.1', false)
const recovered = simulate(ticket, draft, '2.4.1', true)
const labels: Record<Status, string> = { pass: '통과', fail: '실패', blocked: '차단', skipped: '미실행' }
function row(name: string, steps: Step[], statuses: Status[], actual: string[]): string {
  assert.deepEqual(steps.map(s => s.id), allowed.cases.map(c => c.id), name)
  assert.deepEqual(steps.map(s => s.status), statuses, name)
  assert.deepEqual(steps.map(s => s.actual), actual, name)
  return '| ' + [name, ...steps.map(s => labels[s.status]), steps[1].actual].join(' | ') + ' |'
}

const fee = '배송비 3,000원'
const free = '무료배송 적용'
const rows = [
  row('2.4.0 최초', initial, ['pass', 'fail', 'blocked', 'skipped'], [fee, fee, '장바구니', '관측 없음']),
  row('2.4.1 비교식 수정', corrected, ['pass', 'pass', 'blocked', 'skipped'], [fee, free, '장바구니', '관측 없음']),
  row('2.4.1 주문서 진입 복구', recovered, ['pass', 'pass', 'pass', 'pass'], [fee, free, '주문서', free]),
]

// 모든 단언이 통과한 뒤에만 보고서를 출력한다.
console.log([
  '# 무료배송 검토 초안과 재실행 결과',
  '',
  '가상 일감 COM-128에서 고정 규칙으로 만든 초안을 검사했습니다. 실제 AI 모델이나 기기와 연결하지 않았습니다.',
  '의도적으로 고른 소수의 사례이므로 모델 정확도나 실무 생산성을 측정한 통계로 해석할 수 없습니다.',
  '',
  '## 실행 전 초안 검사',
  '',
  '| 초안 | 조건 검사 | 모의 실행 |',
  '| --- | --- | --- |',
  '| 원래 조건을 모두 포함 | 통과 | 허용 |',
  ...changes.map(([name]) => '| ' + name + ' | 거부 | 차단 |'),
  '',
  '## 같은 정상 초안으로 비교한 세 가지 상태',
  '',
  '| 모의 앱 | 29,999원 | 30,000원 | 주문서 진입 | 30,001원 주문서 혜택 | 30,000원 관측 문구 |',
  '| --- | --- | --- | --- | --- | --- |',
  ...rows,
  '',
  '비교식을 `>`에서 `>=`로 고치면 정확히 30,000원일 때 무료배송이 적용됩니다. 주문서에 들어가지 못한 동안에는 혜택 표시를 확인할 수 없습니다. 진입 조건을 복구한 뒤 마지막 검사를 다시 수행했습니다.',
].join('\n'))
