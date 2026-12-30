import { useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, CodeXml, History, ScanLine } from 'lucide-react'
import { won } from './engine'
import { orderVisual, visualNames } from './session'
import { Specimen } from './Specimen'
import { href, Intro, Next, StatusLabel, type ViewProps } from './shared'

export function Policy({ s }: ViewProps) {
  const t = s.ticket
  const run = s.history.at(-1)!
  const boundary = run.steps[1]
  return (
    <>
      <Intro over={'Policy Portal  /  ' + t.policy} title={t.title}>
        기획에서 말하는 ‘이상’이 앱에서도 같은 의미인지 확인합니다. 금액과 정책 근거는 가상의 예시입니다.
      </Intro>
      <div className="split">
        <section className="panel">
          <div className="between">
            <h2>무엇이 바뀌었나요?</h2>
            <StatusLabel value="pass">정책 확정</StatusLabel>
          </div>
          <p>상품 합계가 기준 금액 이상이면 ‘{t.yes}’을 표시합니다.</p>
          <div className="compare">
            <div>
              <span>이전 · v1</span>
              <strong>{won(t.before)} 이상</strong>
            </div>
            <ArrowRight size={20} />
            <div>
              <span>신규 · v2</span>
              <strong>{won(t.after)} 이상</strong>
            </div>
          </div>
          <h3>변경 근거</h3>
          <p>{t.reason}</p>
          <p className="caption">가상 출처 · {t.source}</p>
          <details open>
            <summary>
              <History size={16} />
              변경 이력
            </summary>
            <ul className="history-list">
              <li>
                <b>v2</b> 최소 금액을 {won(t.after)} 이상으로 조정하고, 경계값을 검증 조건에 추가
              </li>
              <li>
                <b>v1</b> {won(t.before)} 이상 구매 시 적용하는 기본 정책 등록
              </li>
            </ul>
          </details>
        </section>
        <section className="panel">
          <h2>수용 조건과 검증 결과</h2>
          <p>
            가상 실행 {run.id} · 앱 {run.version}
          </p>
          <div className="list">
            {run.steps.map((step) => (
              <div className="between" key={step.id}>
                <div>
                  <small>
                    {step.id} · {step.name}
                  </small>
                  <b>
                    {won(step.amount)} · {step.expected}
                  </b>
                </div>
                <StatusLabel value={step.status} />
              </div>
            ))}
          </div>
          <p className="note">{boundary.evidence}</p>
          <a className="link" href={href(t, 'farm')}>
            시나리오와 실행 근거 보기 <ArrowUpRight size={16} />
          </a>
        </section>
      </div>
      <div className="between onward">
        <span>연결된 화면 명세 · {t.spec}</span>
        <Next t={t} page="design">
          디자인 명세 확인
        </Next>
      </div>
    </>
  )
}

export function Design({ s, dispatch }: ViewProps) {
  const t = s.ticket
  const [screen, selectScreen] = useState<'cart' | 'order'>('cart')
  const cart = screen === 'cart'
  const run = s.history.at(-1)!
  const observed = run.steps.find((step) => step.id === 'QA-04')
  const order = orderVisual(run)
  const actual = useRef<HTMLElement>(null)
  const pass = s.visual === 'verified'
  function checkCart() {
    if (s.visual === 'issue') return dispatch({ type: 'apply' })
    const label = actual.current?.querySelector<HTMLElement>('[data-benefit]')
    dispatch({
      type: 'recheck',
      text: label?.innerText.trim() ?? '',
      color: label ? getComputedStyle(label).color : '',
    })
  }
  return (
    <>
      <Intro over={'Design Portal  /  ' + t.spec} title="디자인 명세와 화면 검증">
        같은 조건의 시안과 앱 화면을 비교합니다. 정책 경계값과 분리해 기준보다 1원 높은 금액으로 색상을
        검사합니다.
      </Intro>
      <div className="split design-grid">
        <section className="panel">
          <div className="between">
            <h2>화면별 디자인 QA</h2>
            <div className="segment">
              {(['cart', 'order'] as const).map((key) => (
                <button key={key} aria-pressed={screen === key} onClick={() => selectScreen(key)}>
                  {key === 'cart' ? '장바구니' : '주문서'}
                </button>
              ))}
            </div>
          </div>
          <div className="screens">
            <figure>
              <figcaption>
                기대 화면 <span>디자인 명세</span>
              </figcaption>
              <Specimen amount={t.after + 1} label={t.yes} accent screen={screen} />
            </figure>
            <figure ref={actual}>
              <figcaption>
                실제 화면 <span>가상 {cart ? '렌더링' : run.id}</span>
              </figcaption>
              {cart ? (
                <Specimen amount={t.after + 1} label={t.yes} accent={s.visual !== 'issue'} />
              ) : order === '근거 부족' || !observed ? (
                <div className="no-screen">
                  <ScanLine />
                  <b>캡처 없음</b>주문서 표시를 확인할 수 없습니다.
                </div>
              ) : (
                <Specimen
                  amount={observed.amount}
                  label={observed.actual}
                  accent={observed.actual === t.yes}
                  screen="order"
                />
              )}
            </figure>
          </div>
          <div className="note" aria-live="polite">
            {cart ? (
              s.visual === 'issue' ? (
                '적용 결과의 색상이 다릅니다. 강조색 대신 보조 텍스트 색상이 적용됐습니다.'
              ) : pass ? (
                '재검증 완료. 적용 결과의 색상과 문구가 디자인 명세와 일치합니다.'
              ) : s.visual === 'failed' ? (
                <span className="error" role="alert">
                  재검증 실패 · 장바구니의 문구 또는 강조색이 명세와 다릅니다.
                </span>
              ) : (
                '강조색을 적용했습니다. 같은 화면으로 다시 검사해 주세요.'
              )
            ) : order === '근거 부족' ? (
              '근거가 없어 판정을 보류합니다. Device Farm에서 복귀 후 다시 실행하세요.'
            ) : order === '일치' ? (
              'QA-04에서 관측한 주문서 문구가 명세와 일치합니다.'
            ) : (
              'QA-04에서 관측한 주문서 문구가 명세와 다릅니다.'
            )}
          </div>
          {cart ? (
            <div className="actions">
              {!pass ? (
                <button className="btn primary" disabled={!!s.active} onClick={checkCart}>
                  <ScanLine size={17} />
                  {s.visual === 'issue' ? '색상 수정 적용' : '디자인 재검증'}
                </button>
              ) : (
                <StatusLabel value="pass">수정 후 일치</StatusLabel>
              )}
              <span className="caption">기능 QA 판정은 그대로 유지됩니다.</span>
            </div>
          ) : (
            <a className="link" href={href(t, 'farm')}>
              주문서 검증 근거 보기 <ArrowUpRight size={16} />
            </a>
          )}
        </section>
        <aside className="panel">
          <h2>디자인 시스템</h2>
          <p>혜택 적용 결과 · 1줄 텍스트</p>
          <div className="list">
            <div className="between">
              <span className="swatch">
                <i />
                강조색
              </span>
              <code>#C84309</code>
            </div>
            <div className="between">
              <span className="swatch muted">
                <i />
                보조색
              </span>
              <code>#686E79</code>
            </div>
            <div className="between">
              <span>서체</span>
              <b>
                14px · Bold<small>화면 내부 폭 260px 이하 13px</small>
              </b>
            </div>
            <div className="between">
              <span>행 간격</span>
              <b>12px</b>
            </div>
          </div>
          <h3>검증 상태</h3>
          <div className="list">
            <div className="between">
              <span>장바구니 · 문구와 색상</span>
              <StatusLabel value={pass ? 'pass' : s.visual === 'applied' ? 'blocked' : 'fail'}>
                {visualNames[s.visual]}
              </StatusLabel>
            </div>
            <div className="between">
              <span>주문서 · 문구</span>
              <StatusLabel value={order === '근거 부족' ? 'blocked' : order === '일치' ? 'pass' : 'fail'}>
                {order}
              </StatusLabel>
            </div>
          </div>
          <a className="link" href={href(t, 'policy')}>
            {t.policy} 정책 보기 <ArrowUpRight size={16} />
          </a>
        </aside>
      </div>
      <div className="between onward">
        <span>다음 단계 · 앱의 금액 조건 확인</span>
        <Next t={t} page="build">
          개발 반영 확인
        </Next>
      </div>
    </>
  )
}

export function Build({ s, dispatch }: ViewProps) {
  const t = s.ticket
  const [amount, setAmount] = useState(t.after)
  const expected = amount >= t.after ? t.yes : t.no
  const fixed = s.version === '2.4.1'
  return (
    <>
      <Intro over="Development  /  iOS" title="1원 차이로 드러난 조건 오류">
        ‘{won(t.after)} 이상’을 ‘초과’로 구현하면 기준과 같은 금액에서만 혜택이 빠집니다. 입력값을 바꿔 두
        빌드를 비교해 보세요.
      </Intro>
      <div className="split">
        <section className="panel">
          <h2>경계값 시뮬레이션</h2>
          <p>{t.policy} · 상품 합계</p>
          <div className="segment amounts">
            {[t.after - 1, t.after, t.after + 1].map((n) => (
              <button key={n} aria-pressed={amount === n} onClick={() => setAmount(n)}>
                {won(n)}
              </button>
            ))}
          </div>
          <div className="list" aria-live="polite">
            <div className="between">
              <span>정책 기대값</span>
              <b>{expected}</b>
            </div>
            <div className="between">
              <span>2.4.0 · 기존</span>
              <b>{amount > t.after ? t.yes : t.no}</b>
              <StatusLabel value={amount === t.after ? 'fail' : 'pass'} />
            </div>
            <div className="between">
              <span>2.4.1 · 수정</span>
              <b>{expected}</b>
              <StatusLabel value="pass" />
            </div>
          </div>
          <p className="note">
            이 비교는 로직의 예상 결과입니다. 새 실행 기록은 Device Farm에서 검토한 시나리오를 실행해야
            생성됩니다.
          </p>
        </section>
        <section className="panel">
          <div className="between">
            <h2>비교 연산자 수정</h2>
            <CodeXml size={22} />
          </div>
          <p>Swift 예제 · {t.spec}에 전달할 혜택 상태</p>
          <pre className="code">
            <code>
              {'let minimum = ' + t.after + '\n\n'}
              <span className="minus">- let eligible = total &gt; minimum</span>
              {'\n'}
              <span className="plus">+ let eligible = total &gt;= minimum</span>
            </code>
          </pre>
          <p>
            현재 가상 기기 · {s.connected ? '연결됨' : '연결 해제'} · 앱 {s.version}
          </p>
          <div className="actions">
            {fixed ? (
              <StatusLabel value="pass">수정 빌드 설치됨</StatusLabel>
            ) : (
              <button
                className="btn"
                disabled={!s.connected || !!s.active}
                onClick={() => dispatch({ type: 'install', version: '2.4.1' })}
              >
                <Check size={16} />
                수정 빌드 설치
              </button>
            )}
            <a href={href(t, 'design')} className="link">
              화면 명세 <ArrowUpRight size={16} />
            </a>
          </div>
        </section>
      </div>
      <div className="between onward">
        <span>기기 연결과 복귀 상태는 Device Farm에서 관리합니다.</span>
        <Next t={t} page="farm">
          Device Farm 열기
        </Next>
      </div>
    </>
  )
}
