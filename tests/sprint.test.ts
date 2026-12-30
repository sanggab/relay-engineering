import test from 'node:test'
import assert from 'node:assert/strict'
import { tickets, validate } from '../src/engine'
import { startSession, transition } from '../src/session'
import { prepare, sprintDocument } from '../src/sprint'

test('스킬은 같은 티켓과 실행에서 검토용 초안을 만들고 승인 상태를 바꾸지 않는다', () => {
  for (const ticket of tickets) {
    const s = transition(startSession(ticket), { type: 'edit', raw: 'unreviewed_note' })
    const before = structuredClone(s)
    const items = prepare(s)
    const yaml = items.find((item) => item.skill === 'qa-scenario')!.output
    assert.equal(validate(ticket, yaml), null)
    const doc = sprintDocument(s)
    for (const key of [ticket.id, ticket.policy, ticket.spec, '근거 부족', '실패 1', '차단 1', '미실행 1'])
      assert.ok(doc.includes(key))
    assert.ok(!doc.includes('unreviewed_note'))
    assert.deepEqual(s, before)
    assert.equal(doc, sprintDocument(s))
  }
})

test('현재 실행과 연결되지 않은 검토본으로 스프린트 자료 생성을 거부한다', () => {
  const first = startSession(tickets[0])
  first.history[0].yaml = startSession(tickets[1]).draft
  assert.throws(() => sprintDocument(first), /연결 오류/)
})

import { basketReview } from '../src/contract'

test('OpenAPI 예제에서는 선택된 조회의 정수 필드만 읽는다', () => {
  assert.deepEqual(basketReview('GET', '/basket'), {
    operation: 'GET /basket',
    field: 'total',
    type: 'integer',
    minimum: 0,
  })
  assert.equal(basketReview('POST', '/basket/items'), null)
  assert.equal(basketReview('GET', '/basket/items'), null)
  assert.equal(basketReview('POST', '/basket'), null)
  const names = prepare(startSession(tickets[0])).map((a) => a.skill)
  for (const expected of [
    'run-sprint',
    'start-work-item',
    'policy-documentation',
    'policy-portal',
    'design-spec',
    'design-qa',
    'qa-scenario',
    'design-portal',
  ]) {
    assert.equal(names.filter((n) => n === expected).length, 1)
  }
})
