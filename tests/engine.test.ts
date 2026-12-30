import test from 'node:test'
import assert from 'node:assert/strict'
import { parse, stringify } from 'yaml'
import { generate, simulate, tickets, validate, won } from '../src/engine'

test('티켓별 근거와 검증 식별자는 중복되지 않는다', () => {
  for (const key of ['id', 'policy', 'spec', 'after', 'source'] as const) {
    assert.equal(new Set(tickets.map((t) => t[key])).size, tickets.length)
  }
  assert.equal(won(30000), '30,000원')
})

for (const ticket of tickets) {
  const raw = generate(ticket)
  test(ticket.id + ' · 주석과 표기법을 바꿔도 동일한 실행 결과를 재현한다', () => {
    assert.ok(ticket.before > ticket.after)
    assert.equal(ticket.after % 1000, 0)
    const { cases, ...links } = parse(raw)
    const edited = '# 검토함\n' + stringify({ cases, ...links })
    assert.equal(validate(ticket, edited), null)
    assert.deepEqual(simulate(ticket, edited, '2.4.0', false), simulate(ticket, raw, '2.4.0', false))
  })

  test(ticket.id + ' · 이전 버전의 경계값 오류와 진입 차단은 별도로 보존한다', () => {
    const run = simulate(ticket, raw, '2.4.0', false)
    assert.deepEqual(
      run.map((step) => step.id),
      ['QA-01', 'QA-02', 'QA-03', 'QA-04'],
    )
    assert.deepEqual(
      run.map((step) => step.status),
      ['pass', 'fail', 'blocked', 'skipped'],
    )
    assert.equal(run[0].amount, ticket.after - 1)
    assert.equal(run[0].expected, ticket.no)
    assert.equal(run[1].amount, ticket.after)
    assert.equal(run[1].expected, ticket.yes)
    assert.equal(run[1].actual, ticket.no)
    assert.equal(run[2].screen, 'cart')
    assert.equal(run[3].actual, '관측 없음')
    assert.ok(run.every((step) => step.logs.length && step.evidence))
    assert.deepEqual(
      simulate(ticket, raw, '2.4.1', false).map((s) => s.status),
      ['pass', 'pass', 'blocked', 'skipped'],
    )
    assert.deepEqual(
      simulate(ticket, raw, '2.4.0', true).map((s) => s.status),
      ['pass', 'fail', 'pass', 'pass'],
    )
    const retry = simulate(ticket, raw, '2.4.1', true)
    assert.ok(retry.every((step) => step.status === 'pass' && step.actual === step.expected))
    assert.equal(retry[2].screen, 'order')
    assert.equal(retry[3].amount, ticket.after + 1)
    assert.equal(run[1].status, 'fail')
    assert.equal(run[3].status, 'skipped')
  })

  test(ticket.id + ' · 다른 티켓이나 임의 수정된 정책, 순서, 입력값, 선행 조건은 거부한다', () => {
    const { cases, ...links } = parse(raw)
    const wrongPlans = [
      ...tickets.filter((t) => t !== ticket).map(generate),
      raw.replace(ticket.policy, 'POL-000'),
      raw.replace(ticket.spec, 'UI-000'),
      raw.replace('QA-01', 'QA-02'),
      raw.replace('screen: cart', 'screen: order'),
      raw.replace(ticket.yes, '무조건 통과'),
      raw.replace(String(ticket.after), '"' + ticket.after + '"'),
      raw.replace(String(ticket.after), String(ticket.after + 1)),
      raw.replace('requires: QA-03', 'requires: QA-01'),
      raw.replace('screen: cart', 'screen: cart, extra: true'),
      stringify({ ...links, cases: cases.slice(1) }),
      stringify({ ...links, cases: cases.reverse() }),
    ]
    for (const invalid of wrongPlans) {
      assert.ok(validate(ticket, invalid))
      assert.throws(() => simulate(ticket, invalid, '2.4.1', true))
    }
  })
}

test('허용되지 않은 문법, 참조 및 과도한 크기는 실행 전에 거부한다', () => {
  const t = tickets[0]
  const raw = generate(t)
  for (const invalid of [
    '',
    '[',
    'null',
    raw + 'extra: true',
    raw + 'ticket: ' + t.id,
    raw + '---\n' + raw,
    raw + '#' + 'x'.repeat(4096),
    raw.replace('QA-01', '!!str QA-01'),
    raw.replace('QA-01', '&id QA-01'),
    raw.replace('QA-03', '&step QA-03').replace('requires: QA-03', 'requires: *step'),
  ]) {
    assert.ok(validate(t, invalid))
    assert.throws(() => simulate(t, invalid, '2.4.0', false))
  }
})
