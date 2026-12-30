import { simulate, validate, won, type Ticket } from './engine'
import { orderVisual, report, transition, type Session } from './session'

export type Journey = {
  step: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
  qa: Session
  drafted: boolean
  cleaned: boolean
}

export function intake(template: Ticket): Journey {
  const ticket = { ...template, id: template.id.replace('COM-', 'LAB-') }
  return {
    step: 1,
    drafted: false,
    cleaned: false,
    qa: {
      ticket,
      version: '2.4.0',
      visual: 'issue',
      connected: false,
      recovered: false,
      draft: '',
      approved: null,
      history: [],
    },
  }
}
export type Decision =
  | {
      type:
        | 'register'
        | 'acceptPolicy'
        | 'freezeScreens'
        | 'implement'
        | 'draft'
        | 'approve'
        | 'connect'
        | 'run'
        | 'tick'
        | 'fix'
        | 'recover'
        | 'clean'
        | 'finish'
    }
  | { type: 'edit'; raw: string }
  | { type: 'check'; text: string; color: string }

export function pending(state: Journey) {
  const { qa, cleaned } = state
  const run = qa.history.at(-1)
  if (!run || qa.active) return ['완료된 실행 필요']
  const gaps: string[] = []
  // Recompute the deterministic observations from each reviewed fixture.
  if (
    qa.history.some(
      (r, i) =>
        r.id !== 'R-' + String(i + 1).padStart(2, '0') ||
        r.yaml !== qa.approved ||
        validate(qa.ticket, r.yaml) ||
        JSON.stringify(r.steps) !== JSON.stringify(simulate(qa.ticket, r.yaml, r.version, r.recovered)),
    )
  )
    gaps.push('회차별 원본과 모의 관찰 불일치')
  if (run.version !== qa.version || run.recovered !== qa.recovered || run.visual !== qa.visual)
    gaps.push('변경된 환경에서 전체 재실행 필요')
  if (qa.draft !== qa.approved || run.yaml !== qa.approved || validate(qa.ticket, run.yaml))
    gaps.push('검토본과 실행본 불일치')
  if (run.steps.length !== 4 || run.steps.some((st, i) => st.id !== 'QA-0' + (i + 1) || st.status !== 'pass'))
    gaps.push('미충족 기능 조건')
  if (run.visual !== 'verified' || orderVisual(run) !== '일치') gaps.push('화면 확인 필요')
  if (!cleaned) gaps.push('테스트 데이터 정리 대기')
  return gaps
}

export function proceed(state: Journey, event: Decision): Journey {
  const { qa, step } = state
  if (qa.active) {
    if (event.type !== 'tick') return state
    const next = transition(qa, { type: event.type })
    return { ...state, step: next.active ? step : 7, qa: next }
  }
  switch (event.type) {
    case 'register':
      if (step === 1) return { ...state, step: 2 }
      break
    case 'acceptPolicy':
      if (step === 2) return { ...state, step: 3 }
      break
    case 'freezeScreens':
      if (step === 3) return { ...state, step: 4 }
      break
    case 'implement':
      if (step === 4) return { ...state, step: 5 }
      break
    case 'draft':
      if (step === 5) return { ...state, drafted: true, qa: transition(qa, { type: 'generate' }) }
      break
    case 'edit':
      if (step === 5 && state.drafted) return { ...state, qa: transition(qa, event) }
      break
    case 'approve':
      if (step === 5 && state.drafted && !validate(qa.ticket, qa.draft))
        return { ...state, step: 6, qa: transition(qa, { type: event.type }) }
      break
    case 'connect':
      if (step === 6 && !qa.connected) return { ...state, qa: transition(qa, { type: 'toggle' }) }
      break
    case 'run':
      if ((step === 6 || step === 7) && !state.cleaned && qa.connected && qa.approved === qa.draft) {
        const next = transition(qa, { type: event.type })
        if (next.active) return { ...state, qa: next }
      }
      break
    case 'fix':
      if (step === 7 && qa.version === '2.4.0')
        return {
          ...state,
          qa: transition(transition(qa, { type: 'install', version: '2.4.1' }), { type: 'apply' }),
        }
      break
    case 'check':
      if (step === 7 && qa.version === '2.4.1')
        return { ...state, qa: transition(qa, { ...event, type: 'recheck' }) }
      break
    case 'recover':
      if (step === 7 && !state.cleaned) return { ...state, qa: transition(qa, { type: event.type }) }
      break
    case 'clean':
      if (step === 7 && !pending({ ...state, cleaned: true }).length) return { ...state, cleaned: true }
      break
    case 'finish':
      if (step === 7 && !pending(state).length) return { ...state, step: 8 }
      break
  }
  return state
}

export function documents(state: Journey) {
  if (state.step !== 8 || pending(state).length) throw new Error('최종 인계 대기')
  const { qa } = state
  const t = qa.ticket
  const run = qa.history.at(-1)!
  const head = '> 브라우저에서 생성한 가상 자료 · 기기 연결이나 외부 발행 없음\n\n'
  const trace = [
    t.id,
    t.policy + ' v2',
    t.spec,
    '앱 ' + run.version,
    '기능 F-' + run.id,
    '디자인 D-' + run.id,
  ].join(' → ')
  const policy = [
    '# ' + t.policy + ' v2 · ' + t.title,
    trace,
    t.source + ' · ' + t.reason,
    'v1 ' + won(t.before) + ' 이상 → v2 ' + won(t.after) + ' 이상',
    '- AC-1 · 기준 미만이면 ' + t.no + ' → QA-01',
    '- AC-2 · 기준과 같으면 ' + t.yes + ' → QA-02',
    '- AC-3 · 주문서 진입 확인 → QA-03',
    '- AC-4 · 기준 초과 시 주문서에 ' + t.yes + ' → QA-04',
    '운영 결제와 외부 API 변경은 범위에서 제외했습니다.',
  ].join('\n\n')
  const design = [
    '# ' + t.spec + ' · 적용 결과 표시',
    trace,
    '장바구니 · ' +
      won(t.after + 1) +
      '에서 ‘' +
      t.yes +
      '’ 표시 · 강조색 #C84309 · 브라우저 문구와 계산된 색상 일치',
    '주문서 · QA-03 진입 → QA-04 ‘' + run.steps[3].actual + '’ · 문구만 확인',
    '공통 규격 · 한 줄 굵은 글씨, 14px (좁은 화면 13px). 치수와 실기기 픽셀 비교는 미검증입니다.',
    '첫 후보의 보조색 오류를 수정했습니다. 기능과 디자인은 같은 모의 빌드에서 확인했습니다.',
  ].join('\n\n')
  const evidence = [
    trace,
    '실행 구분은 같은 모의 회차의 기능·디자인 기록을 구별하는 예시입니다.',
    ...qa.history.map(
      (r) =>
        'F-' +
        r.id +
        ' / D-' +
        r.id +
        ' · ' +
        r.version +
        ' · ' +
        (r === run ? '가상 데이터 정리 확인' : '이력 보존 · 정리 확인 제외'),
    ),
    '선택 범위 밖 · 실기기, 실제 API, 결제, VoiceOver 미검증',
    report(qa, false),
  ].join('\n\n')
  return [policy, design, evidence].map((d) => head + d)
}
