import { isAlias, isNode, parseDocument, stringify, visit } from 'yaml'

export type Ticket = {
  id: string
  title: string
  policy: string
  spec: string
  rule: string
  before: number
  after: number
  yes: string
  no: string
  reason: string
  source: string
}

export const tickets: Ticket[] = [
  {
    id: 'COM-128',
    title: '무료배송 기준 변경',
    policy: 'POL-021',
    spec: 'UI-041',
    rule: '무료배송',
    before: 50000,
    after: 30000,
    yes: '무료배송 적용',
    no: '배송비 3,000원',
    reason: '단품 구매 고객도 무료배송 혜택을 받을 수 있도록 기준을 낮춥니다.',
    source: '배송 운영안 §2',
  },
  {
    id: 'COM-135',
    title: '할인 쿠폰 적용 기준 변경',
    policy: 'POL-036',
    spec: 'UI-052',
    rule: '할인 쿠폰 적용',
    before: 40000,
    after: 20000,
    yes: '쿠폰 적용 가능',
    no: '쿠폰 적용 불가',
    reason: '신규 회원이 첫 구매에서 할인 쿠폰을 쓰기 쉽도록 최소 주문액을 낮춥니다.',
    source: '신규 회원 쿠폰 기획안 §3',
  },
  {
    id: 'COM-142',
    title: '포인트 사용 기준 변경',
    policy: 'POL-044',
    spec: 'UI-063',
    rule: '포인트 사용',
    before: 25000,
    after: 10000,
    yes: '포인트 사용 가능',
    no: '포인트 사용 불가',
    reason: '소액 주문에서도 적립한 포인트를 사용할 수 있도록 조건을 바꿉니다.',
    source: '포인트 운영안 §4',
  },
]

export type Version = '2.4.0' | '2.4.1'
export type Status = 'pass' | 'fail' | 'blocked' | 'skipped'
export type Step = {
  id: string
  name: string
  status: Status
  expected: string
  actual: string
  evidence: string
  logs: string[]
  amount: number
  screen: 'cart' | 'order'
}

export function won(n: number): string {
  return n.toLocaleString('ko-KR') + '원'
}

type Check = Pick<Step, 'id' | 'screen' | 'amount' | 'expected'> & { requires?: string }

function scenario(t: Ticket) {
  const cases: Check[] = [
    { id: 'QA-01', screen: 'cart', amount: t.after - 1, expected: t.no },
    { id: 'QA-02', screen: 'cart', amount: t.after, expected: t.yes },
    { id: 'QA-03', screen: 'order', amount: t.after + 1, expected: '주문서' },
    { id: 'QA-04', screen: 'order', amount: t.after + 1, expected: t.yes, requires: 'QA-03' },
  ]
  return { ticket: t.id, policy: t.policy, spec: t.spec, cases }
}

// AI 초안 생성 과정을 고정된 규칙으로 모사한다. 네트워크나 모델 호출은 없다.
export function generate(t: Ticket): string {
  const { cases, ...links } = scenario(t)
  const rows = cases.map((c) => '  - ' + stringify(c, { collectionStyle: 'flow', lineWidth: 0 }))
  return stringify(links) + 'cases:\n' + rows.join('')
}

// 키 순서와 주석은 무시해도 배열 순서와 값의 자료형은 바뀌면 안 된다.
function matches(input: unknown, allowed: unknown): boolean {
  if (input === allowed) return true
  if (!input || !allowed || typeof input !== 'object' || typeof allowed !== 'object') return false
  if (Array.isArray(input) !== Array.isArray(allowed)) return false
  return (
    Object.keys(input).length === Object.keys(allowed).length &&
    Object.entries(allowed).every(([k, v]) => Object.hasOwn(input, k) && matches(Reflect.get(input, k), v))
  )
}

function read(t: Ticket, raw: string): Check[] | string {
  if (raw.length > 4096) return 'YAML은 4,096자 이내로 작성해 주세요.'
  try {
    const doc = parseDocument(raw, { strict: true, uniqueKeys: true, stringKeys: true })
    if (doc.errors.length || doc.warnings.length) return 'YAML 문법과 중복 키를 확인해 주세요.'
    visit(doc, (_, node) => {
      if (isAlias(node) || (isNode(node) && (node.anchor || node.tag))) throw new Error()
    })
    const plan = doc.toJS({ maxAliasCount: 0 })
    if (!matches(plan, scenario(t))) return '티켓과 정책, 명세, 네 가지 검증 조건이 원본과 일치해야 합니다.'
    return plan.cases
  } catch {
    return '단일 YAML 문서만 허용합니다. 참조, 앵커, 태그는 제거해 주세요.'
  }
}

export function validate(t: Ticket, raw: string): string | null {
  const result = read(t, raw)
  return typeof result === 'string' ? result : null
}

export function simulate(t: Ticket, raw: string, version: Version, recovered: boolean): Step[] {
  const checks = read(t, raw)
  if (typeof checks === 'string') throw new Error(checks)
  const results: Step[] = []
  for (const { id, amount, screen, expected, requires } of checks) {
    const base = { id, amount, screen, expected }
    const setup = '앱 ' + version + ' · 상품 금액 ' + won(amount)
    if (requires && !results.some((step) => step.id === requires && step.status === 'pass')) {
      results.push({
        ...base,
        name: '주문서 혜택 확인',
        status: 'skipped',
        actual: '관측 없음',
        evidence: requires + '에서 주문서 진입을 확인하지 못해 실행하지 않았습니다.',
        logs: ['선행 조건 확인 · ' + requires + ' 미통과', '실행 생략 · 화면 캡처 없음'],
      })
      continue
    }
    if (id === 'QA-03') {
      const actual = recovered ? '주문서' : '장바구니'
      results.push({
        ...base,
        name: '주문서 진입 확인',
        screen: recovered ? 'order' : 'cart',
        actual,
        status: recovered ? 'pass' : 'blocked',
        evidence: recovered
          ? '복귀 절차 후 주문서 제목을 확인했습니다.'
          : '시작 화면이 장바구니에 머물러 주문서 검증을 차단했습니다.',
        logs: [
          setup,
          '시작 화면 확인 · ' + actual,
          recovered ? '주문서 진입 확인' : '진입 조건 불일치 · 후속 검증 중단',
        ],
      })
      continue
    }
    const legacy = version === '2.4.0'
    const eligible = legacy ? amount > t.after : amount >= t.after
    const actual = eligible ? t.yes : t.no
    const pass = actual === expected
    results.push({
      ...base,
      name: requires ? '주문서 혜택 확인' : amount === t.after ? '기준 금액 일치' : '기준 금액 미만',
      status: pass ? 'pass' : 'fail',
      actual,
      evidence: pass
        ? won(amount) + '에서 ‘' + expected + '’ 문구를 확인했습니다.'
        : '앱이 ‘이상’을 ‘초과’로 판정해 정확히 ' + won(t.after) + '일 때 혜택이 누락됩니다.',
      logs: [
        setup,
        '앱 조건 · ' + won(amount) + (legacy ? ' > ' : ' ≥ ') + won(t.after),
        '관측 · ' + actual,
        pass ? '기대값 일치' : '기대값 불일치 · ' + expected,
      ],
    })
  }
  return results
}
