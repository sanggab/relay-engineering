import {
  generate,
  simulate,
  tickets,
  validate,
  won,
  type Ticket,
  type Version,
  type Step,
  type Status,
} from './engine'

export const statusNames: Record<Status, string> = {
  pass: '성공',
  fail: '실패',
  blocked: '차단',
  skipped: '미실행',
}
export type Visual = 'issue' | 'applied' | 'failed' | 'verified'
export const visualNames: Record<Visual, string> = {
  issue: '불일치',
  applied: '재검증 대기',
  failed: '재검증 실패',
  verified: '일치',
}
export type Run = {
  id: string
  yaml: string
  version: Version
  recovered: boolean
  visual: Visual
  steps: Step[]
}
export type Session = {
  ticket: Ticket
  visual: Visual
  connected: boolean
  version: Version
  recovered: boolean
  draft: string
  approved: string | null
  history: Run[]
  active?: { run: Run; completed: number }
}
export function startSession(ticket: Ticket): Session {
  const yaml = generate(ticket)
  const initial: Run = {
    id: 'R-01',
    yaml,
    version: '2.4.0',
    recovered: false,
    visual: 'issue',
    steps: simulate(ticket, yaml, '2.4.0', false),
  }
  return {
    ticket,
    visual: 'issue',
    connected: true,
    version: '2.4.0',
    recovered: false,
    draft: yaml,
    approved: yaml,
    history: [initial],
  }
}

export function orderVisual(run: Run): string {
  const entry = run.steps.find((step) => step.id === 'QA-03')
  const check = run.steps.find((step) => step.id === 'QA-04')
  if (
    entry?.status !== 'pass' ||
    entry.screen !== 'order' ||
    !check ||
    check.screen !== 'order' ||
    check.status === 'blocked' ||
    check.status === 'skipped' ||
    !check.actual.trim() ||
    check.actual === '관측 없음'
  )
    return '근거 부족'
  return check.status === 'pass' && check.actual === check.expected ? '일치' : '불일치'
}

export type Action =
  | { type: 'reset' | 'apply' | 'toggle' | 'recover' | 'generate' | 'approve' | 'run' | 'tick' }
  | { type: 'recheck'; text: string; color: string }
  | { type: 'edit'; raw: string }
  | { type: 'install'; version: Version }

export function canRun(s: Session) {
  return !s.active && s.connected && s.approved === s.draft && validate(s.ticket, s.draft) === null
}
export function transition(s: Session, action: Action): Session {
  // The in-flight snapshot is immutable even when the user visits another page.
  if (s.active) {
    if (action.type !== 'tick') return s
    const { completed, run } = s.active
    if (completed + 1 >= run.steps.length) return { ...s, active: undefined, history: [...s.history, run] }
    return { ...s, active: { run, completed: completed + 1 } }
  }
  switch (action.type) {
    case 'reset':
      return startSession(s.ticket)
    case 'apply':
      return s.visual === 'issue' ? { ...s, visual: 'applied' } : s
    case 'recheck': {
      if (s.visual !== 'applied' && s.visual !== 'failed') return s
      if (action.text !== s.ticket.yes || action.color !== 'rgb(200, 67, 9)') {
        return { ...s, visual: 'failed' }
      }
      return { ...s, visual: 'verified' }
    }
    case 'toggle':
      return { ...s, connected: !s.connected, recovered: false }
    case 'recover':
      return s.connected ? { ...s, recovered: true } : s
    case 'install':
      return s.connected && s.version !== action.version
        ? { ...s, version: action.version, recovered: false }
        : s
    case 'generate':
      return { ...s, draft: generate(s.ticket), approved: null }
    case 'edit':
      return { ...s, draft: action.raw, approved: null }
    case 'approve':
      return validate(s.ticket, s.draft) ? s : { ...s, approved: s.draft }
    case 'run': {
      if (!canRun(s)) return s
      const run: Run = {
        id: 'R-' + String(s.history.length + 1).padStart(2, '0'),
        yaml: s.draft,
        version: s.version,
        recovered: s.recovered,
        visual: s.visual,
        steps: simulate(s.ticket, s.draft, s.version, s.recovered),
      }
      return { ...s, active: { run, completed: 0 } }
    }
    default:
      return s
  }
}

export function initialSessions() {
  return Object.fromEntries(tickets.map((t) => [t.id, startSession(t)])) as Record<string, Session>
}
export function counts(run: Run) {
  return (Object.keys(statusNames) as Status[]).map((status) => ({
    status,
    count: run.steps.filter((step) => step.status === status).length,
  }))
}
export function summary(run: Run) {
  return counts(run)
    .map(({ status, count }) => statusNames[status] + ' ' + count)
    .join(' · ')
}
export function report(s: Session, seeded = true): string {
  const t = s.ticket
  const lines = [
    '# ' + t.id + ' · ' + t.title,
    '',
    '> 가상 쇼핑몰 데모 기록입니다. 기기, 화면, 판정과 수치는 모두 모의 데이터입니다.',
    '',
    '## 정책과 명세',
    '',
    '- ' + t.policy + ' · ' + t.rule + ' 기준 ' + won(t.before) + ' 이상 → ' + won(t.after) + ' 이상',
    '- 근거 · ' + t.source + ' (가상) — ' + t.reason,
    '- ' + t.spec + ' · 기준 충족 시 ‘' + t.yes + '’ 표시',
    '- 현재 장바구니 디자인 · ' +
      (s.visual === 'issue' ? '색상 불일치' : '불일치 → 토큰 수정 → ' + visualNames[s.visual]),
    '- 최근 주문서 문구 · ' + orderVisual(s.history.at(-1)!),
    '',
    '## 실행 이력',
    '',
    '각 실행은 검토된 시나리오를 사용했습니다. 판정은 실행 당시의 앱과 시작 화면 조건에 종속됩니다.',
    '',
  ]
  for (const run of s.history) {
    lines.push(
      '### ' + run.id + (seeded && run.id === 'R-01' ? ' · 초기 예시' : ''),
      '',
      '가상 iPhone 15 · iOS 18.2 · 앱 ' +
        run.version +
        ' · 주문서 복귀 ' +
        (run.recovered ? '완료' : '전') +
        ' · 장바구니 디자인 ' +
        visualNames[run.visual] +
        ' · 주문서 문구 ' +
        orderVisual(run),
      '',
      summary(run),
      '',
    )
    for (const st of run.steps) {
      lines.push(
        '- **' + st.id + ' ' + statusNames[st.status] + '** · ' + st.name + ' · ' + won(st.amount),
        '  - 기대 ' + st.expected + ' / 관측 ' + st.actual,
        '  - ' + st.evidence,
        '  - 로그 · ' + st.logs.join(' → '),
      )
    }
    lines.push('')
  }
  lines.push(
    '## 재현 방법',
    '',
    '가상 앱 버전을 선택합니다. 복귀를 수행한 실행은 장바구니 초기화 후 주문서를 다시 연 조건입니다.',
    '아래 시나리오로 처음부터 재실행합니다. 검증에 영향을 주지 않는 메모와 서식은 제외했습니다.',
    '',
    '```yaml',
    generate(t).trimEnd(),
    '```',
    '',
  )
  return lines.join('\n')
}
