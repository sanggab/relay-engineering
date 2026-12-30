import test from 'node:test'
import assert from 'node:assert/strict'
import { generate, tickets, won } from '../src/engine'
import { documents, intake, pending, proceed, type Decision, type Journey } from '../src/journey'

type Command = Exclude<Decision['type'], 'edit' | 'check'>
const advance = (state: Journey, ...commands: Command[]) =>
  commands.reduce((current, type) => proceed(current, { type }), state)
const review = (template = tickets[0]) =>
  advance(intake(template), 'register', 'acceptPolicy', 'freezeScreens', 'implement', 'draft')
const check = (state: Journey, text = state.qa.ticket.yes, color = 'rgb(200, 67, 9)') =>
  proceed(state, { type: 'check', text, color })
const completeRun = (state: Journey) => {
  const running = advance(state, 'run')
  assert.equal(running.qa.active?.completed, 0)
  const result = advance(running, 'tick', 'tick', 'tick', 'tick')
  assert.equal(result.step, 7)
  assert.equal(result.qa.active, undefined)
  assert.equal(result.qa.history.length, state.qa.history.length + 1)
  return result
}
const firstRun = () => completeRun(advance(review(), 'approve', 'connect'))
const passingRun = (from = firstRun()) => completeRun(check(advance(from, 'fix', 'recover')))

function expectOnHold(state: Journey) {
  assert.ok(pending(state).length)
  assert.equal(advance(state, 'finish'), state)
  assert.throws(() => documents(state), /최종 인계 대기/)
}

test('등록 전에는 QA 초안과 실행 이력이 없고 정책·화면·구현 단계를 건너뛸 수 없다', () => {
  const original = structuredClone(tickets[0])
  let state = intake(tickets[0])
  assert.notEqual(state.qa.ticket, tickets[0])
  assert.equal(state.qa.ticket.id, original.id.replace('COM-', 'LAB-'))
  const path = ['register', 'acceptPolicy', 'freezeScreens', 'implement'] as const
  for (const [index, command] of path.entries()) {
    assert.equal(state.step, index + 1)
    assert.equal(state.qa.draft, '')
    assert.equal(state.qa.approved, null)
    assert.equal(state.qa.connected, false)
    assert.deepEqual(state.qa.history, [])
    assert.equal(state.qa.active, undefined)
    assert.equal(
      advance(
        state,
        ...path.filter((item) => item !== command),
        'draft',
        'approve',
        'connect',
        'run',
        'tick',
        'fix',
        'recover',
        'clean',
      ),
      state,
    )
    assert.equal(proceed(state, { type: 'edit', raw: generate(state.qa.ticket) }), state)
    expectOnHold(state)
    state = advance(state, command)
  }
  assert.equal(state.step, 5)
  assert.equal(advance(state, 'approve', 'connect', 'run'), state)
  assert.deepEqual(tickets[0], original)
})

test('다른 일감·변경된 기댓값·잘못된 YAML을 거부하고 승인과 연결을 별도로 확인한다', () => {
  const draft = review()
  const { ticket, draft: raw } = draft.qa
  assert.equal(raw, generate(ticket))
  assert.equal(draft.qa.approved, null)
  assert.equal(advance(draft, 'run', 'connect'), draft)
  for (const invalid of [
    generate(tickets[0]),
    review(tickets[1]).qa.draft,
    raw.replace(ticket.yes, ticket.no),
    raw.replace(ticket.spec, 'UI-000'),
    '[',
  ]) {
    const edited = proceed(draft, { type: 'edit', raw: invalid })
    assert.equal(edited.qa.approved, null)
    assert.equal(advance(edited, 'approve', 'connect', 'run'), edited)
    assert.equal(edited.step, 5)
    assert.equal(advance(edited, 'draft').qa.draft, raw)
  }
  const approved = advance(draft, 'approve')
  assert.equal(approved.step, 6)
  assert.equal(approved.qa.approved, raw)
  assert.equal(advance(approved, 'run', 'recover', 'fix'), approved)
  const ready = advance(approved, 'connect')
  assert.equal(ready.qa.connected, true)
  assert.equal(ready.qa.history.length, 0)
  assert.equal(proceed(ready, { type: 'edit', raw: '' }), ready)
  const changed = { ...ready, qa: { ...ready.qa, draft: raw + '# 변경\n' } }
  assert.equal(advance(changed, 'run'), changed)
  expectOnHold(ready)
})

test('진행 중인 회차를 잠그고 네 조건을 모두 처리해야 실패·차단·미실행 근거가 남는다', () => {
  let state = advance(review(), 'approve', 'connect', 'run')
  for (let n = 0; n < 4; n++) {
    assert.equal(state.step, 6)
    assert.equal(state.qa.active?.completed, n)
    assert.deepEqual(state.qa.history, [])
    assert.equal(advance(state, 'run', 'fix', 'recover', 'approve', 'clean'), state)
    assert.equal(check(state), state)
    expectOnHold(state)
    state = advance(state, 'tick')
  }
  assert.equal(state.step, 7)
  const [initial] = state.qa.history
  assert.equal(initial.id, 'R-01')
  assert.equal(initial.yaml, state.qa.approved)
  assert.deepEqual(
    initial.steps.map((s) => s.status),
    ['pass', 'fail', 'blocked', 'skipped'],
  )
  const [, boundary, entry, dependent] = initial.steps
  assert.equal(boundary.expected, state.qa.ticket.yes)
  assert.equal(boundary.actual, state.qa.ticket.no)
  assert.equal(entry.screen, 'cart')
  assert.equal(dependent.actual, '관측 없음')
  assert.ok(dependent.evidence.includes(entry.id))
  assert.equal(advance(state, 'clean'), state)
  expectOnHold(state)
})

test('복귀만으로 경계값 실패가 해소되지 않으며 새 빌드 설치 후 복귀를 다시 확인한다', () => {
  const initial = firstRun()
  const before = structuredClone(initial)
  const recovered = completeRun(advance(initial, 'recover'))
  assert.deepEqual(
    recovered.qa.history[1].steps.map((s) => s.status),
    ['pass', 'fail', 'pass', 'pass'],
  )
  expectOnHold(recovered)
  const fixed = advance(recovered, 'fix')
  assert.equal(fixed.qa.recovered, false)
  assert.ok(pending(fixed).some((message) => message.includes('재실행')))
  const missingEntry = completeRun(check(fixed))
  assert.deepEqual(
    missingEntry.qa.history[2].steps.map((s) => s.status),
    ['pass', 'pass', 'blocked', 'skipped'],
  )
  assert.equal(advance(missingEntry, 'clean'), missingEntry)
  expectOnHold(missingEntry)
  const retried = completeRun(advance(missingEntry, 'recover'))
  assert.deepEqual(retried.qa.history.slice(0, 3), missingEntry.qa.history)
  assert.deepEqual(initial, before)
  assert.ok(retried.qa.history[3].steps.every((s) => s.status === 'pass'))
})

test('기능이 모두 통과해도 문구나 색상이 틀리면 명세 인계를 보류하고 수정 후 새 회차를 요구한다', () => {
  const fixed = advance(firstRun(), 'fix', 'recover')
  assert.equal(fixed.qa.visual, 'applied')
  for (const failed of [check(fixed, '다른 문구'), check(fixed, fixed.qa.ticket.yes, 'rgb(0, 0, 0)')]) {
    const incomplete = completeRun(failed)
    assert.ok(incomplete.qa.history[1].steps.every((s) => s.status === 'pass'))
    assert.equal(incomplete.qa.history[1].visual, 'failed')
    assert.equal(advance(incomplete, 'clean'), incomplete)
    expectOnHold(incomplete)
    const corrected = check(incomplete)
    assert.equal(corrected.qa.visual, 'verified')
    assert.ok(pending(corrected).some((message) => message.includes('재실행')))
    expectOnHold(corrected)
    const running = advance(corrected, 'run', 'tick')
    assert.equal(running.qa.history.length, 2)
    assert.equal(advance(running, 'clean'), running)
    expectOnHold(running)
    const done = advance(running, 'tick', 'tick', 'tick')
    assert.deepEqual(
      done.qa.history.map((r) => r.visual),
      ['issue', 'failed', 'verified'],
    )
    assert.equal(advance(done, 'clean', 'finish').step, 8)
  }
})

test('마지막 실행에 누락·중복·근거 불일치가 있으면 정리 표시가 있어도 문서를 만들지 않는다', () => {
  const final = advance(passingRun(), 'clean', 'finish')
  assert.equal(final.step, 8)
  const changes: ((s: Journey) => void)[] = [
    (s) => {
      s.qa.approved = generate(tickets[1])
    },
    (s) => {
      s.qa.history[0].steps[1].logs = []
    },
    (s) => {
      s.qa.history[0].yaml = generate(tickets[1])
    },
    (s) => {
      s.qa.history[1].steps[1].actual = '다른 결과'
    },
    (s) => {
      s.qa.history[1].id = s.qa.history[0].id
    },
    (s) => {
      s.qa.history[1].yaml = generate(tickets[1])
    },
    (s) => {
      s.qa.history[1].steps.pop()
    },
    (s) => {
      s.qa.history[1].steps[1].id = 'QA-01'
    },
    (s) => {
      s.qa.history[1].steps[3].actual = '관측 없음'
    },
    (s) => {
      s.qa.history[1].steps[2].screen = 'cart'
    },
    (s) => {
      s.qa.history[1].steps[0].status = 'fail'
    },
    (s) => {
      s.qa.recovered = false
    },
    (s) => {
      s.qa.version = '2.4.0'
    },
    (s) => {
      s.cleaned = false
    },
  ]
  for (const change of changes) {
    const inconsistent = structuredClone(final)
    change(inconsistent)
    expectOnHold(inconsistent)
  }
})

test('최종 정리 후에만 정책·디자인·QA 문서를 생성하고 이전 회차와 검토 메모를 구분한다', () => {
  for (const template of tickets) {
    const draft = review(template)
    const raw = draft.qa.draft + '# local-review-note\n'
    const edited = proceed(draft, { type: 'edit', raw })
    const initial = completeRun(advance(edited, 'approve', 'connect'))
    const first = structuredClone(initial.qa.history[0])
    const success = passingRun(initial)
    assert.deepEqual(success.qa.history[0], first)
    assert.equal(success.qa.history[1].yaml, raw)
    assert.deepEqual(pending(success), ['테스트 데이터 정리 대기'])
    expectOnHold(success)
    const cleaned = advance(success, 'clean')
    assert.deepEqual(pending(cleaned), [])
    assert.equal(advance(cleaned, 'run'), cleaned)
    assert.throws(() => documents(cleaned), /최종 인계 대기/)
    const final = advance(cleaned, 'finish')
    assert.equal(final.step, 8)
    assert.equal(advance(final, 'run', 'register', 'fix', 'recover', 'clean'), final)
    const snapshot = structuredClone(final)
    const docs = documents(final)
    assert.equal(docs.length, 3)
    assert.deepEqual(documents(final), docs)
    assert.deepEqual(final, snapshot)
    const { ticket } = final.qa
    for (const doc of docs) {
      for (const key of ['가상', ticket.id, ticket.policy, ticket.spec, '2.4.1', 'F-R-02', 'D-R-02']) {
        assert.ok(doc.includes(key), key)
      }
      assert.ok(!doc.includes(template.id))
      assert.ok(!doc.includes('local-review-note'))
    }
    const [policy, design, evidence] = docs
    assert.ok(policy.includes(won(ticket.before)) && policy.includes(won(ticket.after)))
    for (let i = 1; i <= 4; i++) assert.ok(policy.includes('AC-' + i) && policy.includes('QA-0' + i))
    assert.ok(design.includes(ticket.yes) && design.includes('#C84309'))
    assert.ok(design.includes('미검증'))
    for (const key of [
      'F-R-01',
      'D-R-01',
      '2.4.0',
      'QA-02 실패',
      'QA-03 차단',
      'QA-04 미실행',
      'QA-02 성공',
      'QA-03 성공',
      'QA-04 성공',
      '가상 데이터 정리 확인',
      '실기기',
      '미검증',
    ]) {
      assert.ok(evidence.includes(key), key)
    }
    assert.doesNotMatch(evidence, /초기 예시/)
    for (const run of final.qa.history) {
      for (const step of run.steps) {
        for (const text of [step.expected, step.actual, step.evidence, ...step.logs])
          assert.ok(evidence.includes(text))
      }
    }
  }
})
