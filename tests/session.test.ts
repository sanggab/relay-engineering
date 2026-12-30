import test from 'node:test'
import assert from 'node:assert/strict'
import { generate, tickets } from '../src/engine'
import {
  canRun,
  counts,
  initialSessions,
  orderVisual,
  report,
  startSession,
  summary,
  transition,
  type Action,
  type Session,
} from '../src/session'

const recheck = { type: 'recheck', text: tickets[0].yes, color: 'rgb(200, 67, 9)' } as const
const fresh = () => startSession(tickets[0])
const update = { type: 'install', version: '2.4.1' } as const
const advance = (s: Session, ...actions: Action[]) => actions.reduce(transition, s)

function finish(s: Session): Session {
  assert.equal(s.active?.completed, 0)
  const run = s.active.run
  let next = s
  for (let i = 1; i <= 4; i++) {
    next = transition(next, { type: 'tick' })
    if (i < 4) {
      assert.equal(next.active?.completed, i)
      assert.deepEqual(next.history, s.history)
    }
  }
  assert.equal(next.active, undefined)
  assert.deepEqual(next.history, [...s.history, run])
  assert.equal(transition(next, { type: 'tick' }), next)
  return next
}

test('세션마다 티켓과 결과가 분리되며 선택한 티켓만 초기화한다', () => {
  const sessions = initialSessions()
  const baseline = structuredClone(sessions)
  assert.deepEqual(
    Object.keys(sessions),
    tickets.map((t) => t.id),
  )
  for (const t of tickets) {
    const s = sessions[t.id]
    assert.equal(s.approved, generate(t))
    assert.equal(s.history.length, 1)
    assert.equal(s.history[0].id, 'R-01')
    assert.deepEqual(
      counts(s.history[0]).map((c) => c.count),
      [1, 1, 1, 1],
    )
    assert.equal(transition(s, recheck), s)
    sessions[t.id] = finish(advance(s, { type: 'apply' }, update, { type: 'run' }))
    assert.equal(sessions[t.id].history[1].visual, 'applied')
    assert.deepEqual(s, baseline[t.id])
    sessions[t.id] = transition(sessions[t.id], { type: 'reset' })
    assert.deepEqual(sessions, baseline)
  }
})

test('재생성하거나 주석만 편집해도 다시 검토해야 하며 다른 티켓은 승인할 수 없다', () => {
  const draft = transition(fresh(), { type: 'generate' })
  assert.equal(draft.approved, null)
  assert.equal(transition(draft, { type: 'run' }), draft)
  const reviewed = transition(draft, { type: 'approve' })
  assert.ok(canRun(reviewed))
  const edited = transition(reviewed, { type: 'edit', raw: reviewed.draft + '# 메모' })
  assert.equal(edited.approved, null)
  assert.equal(canRun(edited), false)
  assert.equal(transition(edited, { type: 'run' }), edited)
  assert.ok(canRun(transition(edited, { type: 'approve' })))
  const wrong = transition(edited, { type: 'edit', raw: generate(tickets[1]) })
  assert.equal(transition(wrong, { type: 'approve' }), wrong)
  assert.equal(canRun({ ...wrong, approved: wrong.draft }), false)
})

test('연결 해제와 버전 변경은 복귀 상태를 해제하며 오프라인에서 기기 동작을 막는다', () => {
  const ready = transition(fresh(), { type: 'recover' })
  assert.equal(ready.recovered, true)
  const offline = transition(ready, { type: 'toggle' })
  assert.equal(offline.recovered, false)
  assert.equal(canRun(offline), false)
  assert.equal(advance(offline, update, { type: 'recover' }, { type: 'run' }), offline)
  const online = transition(offline, { type: 'toggle' })
  assert.ok(canRun(online))
  assert.equal(online.recovered, false)
  const installed = transition(ready, update)
  assert.equal(installed.version, update.version)
  assert.equal(installed.recovered, false)
  const retry = finish(transition(installed, { type: 'run' }))
  assert.deepEqual(
    retry.history[1].steps.map((x) => x.status),
    ['pass', 'pass', 'blocked', 'skipped'],
  )
})

test('실행 중에는 진행만 가능하며 완료 전 결과를 보고서에 반영하지 않는다', () => {
  const s = fresh()
  const pending = transition(s, { type: 'run' })
  assert.equal(canRun(pending), false)
  const locked: Action[] = [
    { type: 'reset' },
    { type: 'apply' },
    recheck,
    { type: 'toggle' },
    update,
    { type: 'recover' },
    { type: 'edit', raw: '' },
    { type: 'generate' },
    { type: 'approve' },
    { type: 'run' },
  ]
  for (const action of locked) assert.equal(transition(pending, action), pending)
  assert.equal(report(transition(pending, { type: 'tick' })), report(s))
  const done = finish(pending)
  assert.equal(done.history[1].id, 'R-02')
  assert.deepEqual(done.history[1].steps, done.history[0].steps)
  assert.ok(canRun(done))
})

test('보고서는 이전 실패와 수정 후 결과의 출처를 보존하고 검토 주석과 미승인 초안을 제외한다', () => {
  const s = fresh()
  const original = structuredClone(s.history[0])
  const raw = s.draft + '# local-review-note\n'
  const done = finish(
    advance(
      s,
      { type: 'edit', raw },
      { type: 'approve' },
      { type: 'apply' },
      recheck,
      update,
      { type: 'recover' },
      { type: 'run' },
    ),
  )
  assert.deepEqual(done.history[0], original)
  assert.equal(done.history[1].yaml, raw)
  assert.equal(done.history[1].visual, 'verified')
  const md = report(advance(done, { type: 'toggle' }, { type: 'edit', raw: 'draft-only' }))
  assert.doesNotMatch(md, /local-review-note|draft-only/)
  assert.ok(md.includes('가상') && md.includes('모의 데이터'))
  for (const value of [s.ticket.id, s.ticket.policy, s.ticket.spec, s.ticket.source, s.draft])
    assert.ok(md.includes(value))
  const [, first, second] = md.split('### ')
  assert.match(first, /^R-01.*초기 예시/)
  assert.match(first, /2\.4\.0.*복귀 전.*장바구니 디자인 불일치.*주문서 문구 근거 부족/)
  assert.match(first, /QA-02 실패/)
  assert.match(first, /QA-03 차단/)
  assert.match(first, /QA-04 미실행/)
  assert.match(second, /^R-02/)
  assert.match(second, /2\.4\.1.*복귀 완료.*장바구니 디자인 일치.*주문서 문구 일치/)
  assert.match(second, /성공 4 · 실패 0 · 차단 0 · 미실행 0/)
  for (const [index, section] of [first, second].entries()) {
    const run = done.history[index]
    assert.ok(section.includes(summary(run)))
    for (const step of run.steps) {
      for (const value of [step.expected, step.actual, step.evidence, ...step.logs])
        assert.ok(section.includes(value))
    }
  }
})

test('주문서 표시는 같은 실행의 진입 증거와 실제 관측 문구가 모두 필요하다', () => {
  const done = finish(advance(fresh(), { type: 'recover' }, { type: 'run' }))
  assert.equal(orderVisual(done.history[0]), '근거 부족')
  const run = done.history[1]
  assert.equal(orderVisual(run), '일치')
  assert.equal(orderVisual({ ...run, steps: run.steps.slice(0, 3) }), '근거 부족')
  run.steps[3].actual = '다른 문구'
  assert.equal(orderVisual(run), '불일치')
  run.steps[3].actual = run.steps[3].expected
  run.steps[3].status = 'fail'
  assert.equal(orderVisual(run), '불일치')
  run.steps[2].status = 'blocked'
  assert.equal(orderVisual(run), '근거 부족')
})

test('장바구니 재검증은 문구와 계산된 색상을 모두 대조하고 실패를 이력에 남긴다', () => {
  const applied = transition(fresh(), { type: 'apply' })
  for (const change of [{ text: '' }, { text: '다른 문구' }, { color: 'rgb(104, 110, 121)' }]) {
    const fail = transition(applied, { ...recheck, ...change })
    assert.equal(fail.visual, 'failed')
    const done = finish(transition(fail, { type: 'run' }))
    const retry = transition(done, recheck)
    assert.equal(retry.visual, 'verified')
    assert.equal(retry.history[1].visual, 'failed')
    assert.match(report(retry), /장바구니 디자인 재검증 실패 · 주문서 문구 근거 부족/)
  }
})
