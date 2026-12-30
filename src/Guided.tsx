import { useEffect, useRef, useState, type Dispatch } from 'react'
import { ArrowRight, Check, Download, GitPullRequest, Smartphone, ClipboardList } from 'lucide-react'
import { validate, won, type Ticket } from './engine'
import { basketReview } from './contract'
import { documents, pending, type Decision, type Journey } from './journey'
import { report, summary, visualNames } from './session'
import { download, href, StatusLabel } from './shared'
import { Results } from './Farm'
import { Specimen } from './Specimen'

const steps = [
  ['일감 접수', 'run-sprint', '선택한 가상 기획서와 확인할 범위를 검토합니다.'],
  [
    '정책 비교',
    'policy-documentation · policy-portal',
    'AI가 찾은 차이를 검토하고, 경계값의 의미를 결정합니다.',
  ],
  ['화면 범위', 'start-work-item', '구현에 앞서 시안과 수용 조건을 연결합니다.'],
  [
    '개발 계획',
    'start-work-item · OpenAPI 계약 확인',
    '가격 정책을 공유하는 두 화면의 변경 범위를 확인합니다.',
  ],
  ['시나리오 검토', 'qa-scenario', '검사할 값과 선행 조건이 정책에 맞는지 검토합니다.'],
  ['기기 테스트', 'Device Farm · 모의 실행', '검토한 YAML로 첫 후보를 실행합니다.'],
  ['수정과 재검증', 'design-qa · qa-scenario', '첫 실패를 보존하고 수정한 빌드에서 다시 확인합니다.'],
  [
    '최종 문서',
    'design-spec · design-portal · policy-portal',
    '승인한 정책과 최종 관찰로 인계 문서를 생성했습니다.',
  ],
]

type Props = { state: Journey; send: Dispatch<Decision>; template: Ticket }
function Repair({ state, send }: Props) {
  const { qa, cleaned } = state
  const ref = useRef<HTMLElement>(null)
  const [selected, choose] = useState('')
  const t = qa.ticket
  const run = qa.history.find((r) => r.id === selected) ?? qa.history.at(-1)!
  const latest = qa.history.at(-1)!
  const ready = !pending({ ...state, cleaned: true }).length
  const changed = qa.version === '2.4.1'
  const check = () => {
    const field = ref.current?.querySelector<HTMLElement>('[data-benefit]')
    send({
      type: 'check',
      text: field?.innerText.trim() ?? '',
      color: field ? getComputedStyle(field).color : '',
    })
  }
  return (
    <>
      <div className="latest-recap">
        <b>
          최근 실행 {latest.id} · 앱 {latest.version}
        </b>
        <span>{summary(latest)}</span>
      </div>
      <div className="repair">
        <div>
          <h3>현재 후보 · {qa.version}</h3>
          <p>
            {ready ? (
              '현재 후보에서 기능과 화면을 모두 확인했습니다. 모의 데이터 정리까지 확인하면 최종 문서를 만들 수 있습니다.'
            ) : changed ? (
              '금액 비교식과 강조색을 고쳤습니다. 화면 재검증과 주문서 복귀를 확인한 뒤 같은 조건을 새 회차에서 검사합니다.'
            ) : (
              <>
                기준과 같은 금액에서 혜택을 놓쳤습니다. 비교 연산자를 <code>&gt;=</code>로 바꾸고 장바구니의
                강조색도 고칩니다. 주문서 진입은 별도로 복구합니다.
              </>
            )}
          </p>
          <div className="list">
            <div className="between">
              <span>가상 앱 · 조건과 색상</span>
              {changed ? (
                <StatusLabel value="pass">수정본 설치</StatusLabel>
              ) : (
                <button className="btn small" onClick={() => send({ type: 'fix' })}>
                  수정 승인 · 2.4.1 설치
                </button>
              )}
            </div>
            <div className="between">
              <span>디자인 · {visualNames[qa.visual]}</span>
              {qa.visual === 'verified' ? (
                <StatusLabel value="pass">문구와 색상 일치</StatusLabel>
              ) : (
                <button className="btn small" disabled={!changed} onClick={check}>
                  화면 재검증
                </button>
              )}
            </div>
            <div className="between">
              <span>주문서 진입 조건</span>
              {qa.recovered ? (
                <StatusLabel value="pass">복귀 완료</StatusLabel>
              ) : (
                <button className="btn small" disabled={!changed} onClick={() => send({ type: 'recover' })}>
                  주문서 복귀
                </button>
              )}
            </div>
          </div>
          <p className="caption">
            주문서에 들어가지 못한 검사는 차단, 그 뒤의 문구 확인은 미실행입니다. 결제와 실제 API는 범위
            밖으로 미검증 상태입니다.
          </p>
        </div>
        <figure ref={ref}>
          <figcaption>
            장바구니 · 현재 후보<span>브라우저 모형</span>
          </figcaption>
          <Specimen label={t.yes} amount={t.after + 1} accent={changed} />
        </figure>
      </div>
      <div role="status" className="note">
        {cleaned ? '선택한 조건과 모의 데이터 정리를 확인했습니다.' : pending(state).join(' · ')}
      </div>
      <div className="actions">
        {cleaned ? (
          <button className="btn primary" onClick={() => send({ type: 'finish' })}>
            인계 확인 · 문서 생성 <ArrowRight size={16} />
          </button>
        ) : ready ? (
          <button className="btn primary" onClick={() => send({ type: 'clean' })}>
            모의 데이터 정리 확인
          </button>
        ) : (
          <button
            className="btn primary"
            disabled={!changed}
            onClick={() => {
              choose('')
              send({ type: 'run' })
            }}
          >
            같은 YAML로 전체 재실행
          </button>
        )}
        <button className="link" onClick={() => download(report(qa, false), t.id + '-observations.md')}>
          <Download size={16} />
          현재 QA 기록 저장
        </button>
      </div>
      <div className="between run-pick">
        <h3>회차별 판정 근거</h3>
        <select
          className="select"
          aria-label="모의 실행 이력"
          value={run.id}
          onChange={(e) => choose(e.target.value)}
        >
          {qa.history.map((r) => (
            <option key={r.id} value={r.id}>
              {r.id} · {r.version}
            </option>
          ))}
        </select>
      </div>
      <Results key={run.id} run={run} t={t} guided />
    </>
  )
}
function Handoff({ state, template }: Props) {
  const [tab, show] = useState(0)
  const records = documents(state)
  const id = state.qa.ticket.id
  return (
    <>
      <div className="between">
        <div className="segment">
          {['정책', '디자인 명세', 'QA 결과'].map((name, i) => (
            <button key={name} aria-pressed={tab === i} onClick={() => show(i)}>
              {name}
            </button>
          ))}
        </div>
        <StatusLabel value="pass">데모 범위 확인</StatusLabel>
      </div>
      <pre className="code handoff" tabIndex={0}>
        {records[tab]}
      </pre>
      <div className="actions">
        <button
          className="btn primary"
          onClick={() => download(records.join('\n\n---\n\n'), id + '-handoff.md')}
        >
          <Download size={17} />
          통합 문서 저장
        </button>
        <a className="link" href={href(template, 'agent')}>
          실무 스킬의 검증 규칙 <ArrowRight size={16} />
        </a>
      </div>
      <p>
        브라우저가 만든 모의 문서입니다. 실제 포털 등록, 독립 검수, 기기 테스트와 공개 배포는 실행하지
        않았습니다.
      </p>
    </>
  )
}
export function Guided(props: Props) {
  const { state, send, template } = props
  const { step, qa } = state
  const t = qa.ticket
  const [name, tool, description] = steps[step - 1]
  const api = basketReview('GET', '/basket')!
  const error = validate(t, qa.draft)
  const focus = useRef<HTMLHeadingElement>(null)
  const previous = useRef(step)
  useEffect(() => {
    if (previous.current === step) return
    previous.current = step
    focus.current?.focus({ preventScroll: true })
    if (focus.current && (focus.current.getBoundingClientRect().top < 0 || window.innerWidth < 761))
      focus.current.scrollIntoView({ block: 'start' })
  }, [step])
  const advance = (type: Exclude<Decision['type'], 'check' | 'edit'>, label: string) => (
    <button className="btn primary" onClick={() => send({ type })}>
      {label}
      <ArrowRight size={16} />
    </button>
  )
  return (
    <article className="guided">
      <div className="intro">
        <div className="overline">Guided sprint &nbsp; / &nbsp; Simulation</div>
        <h1>{t.title}</h1>
        <p>
          가상 일감 {t.id} · {template.id}의 요청을 새로 접수합니다. 기존 예시의 승인과 실행 이력은 가져오지
          않습니다.
        </p>
      </div>
      <div className="bench">
        <ol aria-label="일감 진행 단계">
          {steps.map(([title], i) => (
            <li
              key={title}
              aria-current={step === i + 1 ? 'step' : undefined}
              className={step > i + 1 ? 'done' : ''}
            >
              <span>{step > i + 1 ? <Check size={14} /> : i + 1}</span>
              {title}
            </li>
          ))}
        </ol>
        <section className="panel">
          <div className="lab-heading">
            <small>{tool}</small>
            <h2 ref={focus} tabIndex={-1}>
              {step}. {name}
            </h2>
            <p>{description}</p>
          </div>
          {qa.active ? (
            <div className="run-bar" role="status">
              <b>
                {qa.active.run.id} · {qa.active.run.steps[qa.active.completed].name}
              </b>
              <div>
                <progress aria-label="모의 검사 진행률" max={4} value={qa.active.completed} />
              </div>
              <p>
                가상 기기 · 앱 {qa.version} · {qa.active.completed} / 4
              </p>
            </div>
          ) : (
            <>
              {step === 1 && (
                <>
                  <div className="brief">
                    <div>
                      <ClipboardList size={26} />
                      <small>{t.source} · 가상 기획서</small>
                      <h3>
                        {t.rule} 기준을 {won(t.after)} 이상으로 바꿔 주세요.
                      </h3>
                      <p>{t.reason}</p>
                    </div>
                    <div>
                      <GitPullRequest size={26} />
                      <small>요청 범위</small>
                      <h3>기획 검토부터 QA 기록까지</h3>
                      <p>정책과 화면, 구현 영향을 분석합니다. 저장·구현·실행은 각 단계에서 결정합니다.</p>
                    </div>
                  </div>
                  {advance('register', '일감 등록 · 분석 시작')}
                </>
              )}
              {step === 2 && (
                <>
                  <h3>{t.policy} · 적용 금액 비교</h3>
                  <div className="compare">
                    <div>
                      <span>현재 정책</span>
                      <strong>{won(t.before)} 이상</strong>
                    </div>
                    <ArrowRight />
                    <div>
                      <span>새 요구</span>
                      <strong>{won(t.after)} 이상</strong>
                    </div>
                  </div>
                  <p>
                    ‘이상’에는 기준 금액도 포함됩니다. {won(t.after - 1)}에서는 ‘{t.no}’, {won(t.after)}에서는
                    ‘{t.yes}’이 맞습니다.
                  </p>
                  <p className="note">
                    확정하면 이 탭에서 v2 정책을 다음 단계의 기준으로 사용합니다. 이 단계에서는 구현을
                    시작하지 않습니다.
                  </p>
                  <div className="actions">{advance('acceptPolicy', '조건 확정 · 정책 저장 승인')}</div>
                </>
              )}
              {step === 3 && (
                <>
                  <h3>
                    {t.policy} v2 → {t.spec} · 적용 결과
                  </h3>
                  <p>같은 금액에서 장바구니와 주문서의 문구를 맞춥니다. 강조색은 장바구니에서 검사합니다.</p>
                  <div className="screens">
                    {(['cart', 'order'] as const).map((screen) => (
                      <Specimen key={screen} screen={screen} amount={t.after + 1} accent label={t.yes} />
                    ))}
                  </div>
                  <p className="caption">
                    기대 화면 · 적용 시 #C84309 · 두 화면의 변경 범위를 먼저 정하고 최종 구현 명세는 검증 뒤에
                    작성합니다.
                  </p>
                  <div className="actions">{advance('freezeScreens', '두 화면과 검증 조건 고정')}</div>
                </>
              )}
              {step === 4 && (
                <>
                  <h3>금액 판정은 공통 로직에서, 문구는 화면에서</h3>
                  <p>
                    기준 금액을 {won(t.after)}으로 바꿔 두 화면에 전달합니다. 아래는 실수를 포함한 첫
                    후보입니다. 기준과 같은 값도 혜택을 받는지 검사합니다.
                  </p>
                  <pre className="code">
                    {'// Swift 예시 · 후보 2.4.0\nlet minimum = ' +
                      t.after +
                      '\nlet eligible = total > minimum'}
                  </pre>
                  <p>
                    가상 OpenAPI에서 선택한 <code>{api.operation}</code>의 <code>{api.field}</code> 필드만
                    사용합니다. 이 필드는 {api.minimum} 이상의 정수입니다. 전송 형식과 결제는 변경하지
                    않습니다. 웹에서는 TypeScript로 비교식을 실행합니다.
                  </p>
                  <div className="actions">{advance('implement', '계획 승인 · 가상 후보 준비')}</div>
                </>
              )}
              {step === 5 && (
                <>
                  <h3>기준 전후의 금액과 주문서 진입</h3>
                  <p>정책과 화면 ID를 가져와 조건별 검사를 만듭니다. 기기 실행 권한은 별도입니다.</p>
                  {state.drafted && (
                    <div className="editor">
                      <label htmlFor="proposed">검토할 YAML</label>
                      <textarea
                        className="code"
                        id="proposed"
                        maxLength={4096}
                        value={qa.draft}
                        onChange={(e) => send({ type: 'edit', raw: e.target.value })}
                        spellCheck={false}
                      />
                      {error ? (
                        <p role="alert" className="error">
                          {error}
                        </p>
                      ) : (
                        <p className="caption">
                          코드 검사 통과 · 금액이나 ID를 바꿔 승인 차단을 확인할 수 있습니다. 주석과 서식은
                          허용합니다.
                        </p>
                      )}
                    </div>
                  )}
                  <div className="actions">
                    {state.drafted && (
                      <button
                        className="btn primary"
                        disabled={!!error}
                        onClick={() => send({ type: 'approve' })}
                      >
                        YAML 검토 승인
                      </button>
                    )}
                    <button
                      className={state.drafted ? 'btn' : 'btn primary'}
                      onClick={() => send({ type: 'draft' })}
                    >
                      {state.drafted ? '초안 복구' : 'AI 초안 생성'}
                    </button>
                  </div>
                </>
              )}
              {step === 6 && (
                <>
                  <div className="between">
                    <h3 className="device">
                      <Smartphone size={20} /> 가상 iPhone 15 · iOS 18.2
                    </h3>
                    <StatusLabel value={qa.connected ? 'pass' : 'skipped'}>
                      {qa.connected ? '연결됨' : '연결 전'}
                    </StatusLabel>
                  </div>
                  <p>
                    앱 2.4.0 · 가상 장바구니와 주문서만 조작합니다. 주문서에 진입할 수 없으면 후속 검사를
                    멈춥니다.
                  </p>
                  <p className="note">
                    AI가 제안한 조건을 고정하고 실행기가 기대값과 관찰 결과를 대조합니다. 외부 모델과 기기는
                    연결하지 않습니다.
                  </p>
                  <div className="actions">
                    {qa.connected
                      ? advance('run', '모의 실행 승인 · 테스트 시작')
                      : advance('connect', '가상 기기 연결')}
                  </div>
                </>
              )}
              {step === 7 && <Repair {...props} />}
              {step === 8 && <Handoff {...props} />}
            </>
          )}
        </section>
      </div>
      <div className="between onward">
        <span>가상 데이터 · 새로고침하면 진행 상황이 초기화됩니다.</span>
        <a className="link" href={href(template, 'agent')}>
          실무에서 어떻게 연결했나요? <ArrowRight size={16} />
        </a>
      </div>
    </article>
  )
}
