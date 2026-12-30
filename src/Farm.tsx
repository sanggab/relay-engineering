import { useState } from 'react'
import {
  ArrowUpRight,
  Download,
  FileCode2,
  Play,
  RotateCcw,
  ScanLine,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import { validate, won, type Step, type Ticket } from './engine'
import { orderVisual, report, canRun, counts, statusNames, visualNames, type Run } from './session'
import { download, href, Intro, Next, StatusLabel, type ViewProps } from './shared'
import { Specimen } from './Specimen'

function ResultCounts({ run }: { run: Run }) {
  return (
    <div className="counts">
      {counts(run).map(({ status, count }) => (
        <StatusLabel key={status} value={status}>
          {statusNames[status]} {count}
        </StatusLabel>
      ))}
    </div>
  )
}
function Evidence({ step, t, run }: { step: Step; t: Ticket; run: Run }) {
  const screenCheck = step.id === 'QA-03'
  const label = screenCheck ? t.yes : step.actual
  const accent = label === t.yes && (step.screen === 'order' || run.visual !== 'issue')
  return (
    <div className="evidence">
      <div>
        <div className="between">
          <h3>
            {step.id} · {step.name}
          </h3>
          <StatusLabel value={step.status} />
        </div>
        <div className="list">
          <div className="between">
            <span>기대</span>
            <b>{step.expected}</b>
          </div>
          <div className="between">
            <span>관측</span>
            <b>{step.actual}</b>
          </div>
        </div>
        <p className="note">{step.evidence}</p>
        <h4>실행 로그</h4>
        <pre className="code logs">
          {step.logs.map((line, i) => (
            <span key={line}>
              <i>0{i + 1}</i> {line}
              {'\n'}
            </span>
          ))}
        </pre>
      </div>
      <figure>
        <figcaption>
          모의 스크린샷{' '}
          <span>
            {run.id} · {step.id}
          </span>
        </figcaption>
        {step.status === 'skipped' ? (
          <div className="no-screen">
            <ScanLine />
            <b>캡처 없음</b>실행을 시작하지 않았습니다.
          </div>
        ) : (
          <Specimen screen={step.screen} label={label} amount={step.amount} accent={accent} />
        )}
      </figure>
    </div>
  )
}
export function Results({ run, t, guided = false }: { run: Run; t: Ticket; guided?: boolean }) {
  const [index, setIndex] = useState(1)
  return (
    <>
      <div className="between results-title">
        <p>
          앱 {run.version} · 주문서 복귀 {run.recovered ? '완료' : '전'} ·{' '}
          {!guided && run.id === 'R-01' ? '초기 예시' : '모의 실행'}
          <br />
          장바구니 디자인 {visualNames[run.visual]} · 주문서 문구 {orderVisual(run)}
        </p>
        <ResultCounts run={run} />
      </div>
      <div className="result-layout">
        <div className="case-buttons">
          {run.steps.map((step, i) => (
            <button key={step.id} aria-pressed={index === i} onClick={() => setIndex(i)}>
              <span>
                <small>
                  {step.id} · {won(step.amount)}
                </small>
                <b>{step.name}</b>
              </span>
              <StatusLabel value={step.status} />
            </button>
          ))}
        </div>
        <Evidence step={run.steps[index]} t={t} run={run} />
      </div>
      <div className="actions">
        <button className="link" onClick={() => download(run.yaml, t.id + '-' + run.id + '.yaml')}>
          <Download size={16} />
          실행한 YAML 저장
        </button>
        {!guided && (
          <a className="link" href={href(t, 'policy')}>
            {t.policy} 정책 확인 <ArrowUpRight size={16} />
          </a>
        )}
      </div>
    </>
  )
}
function Plan({ s, dispatch }: ViewProps) {
  const [open, setOpen] = useState(!s.approved)
  const error = validate(s.ticket, s.draft)
  const busy = !!s.active
  return (
    <section className="panel">
      <div className="between">
        <h2>테스트 시나리오</h2>
        {s.approved ? (
          <StatusLabel value="pass">검토 완료</StatusLabel>
        ) : (
          <StatusLabel value={error ? 'fail' : 'blocked'}>{error ? '검증 오류' : '승인 대기'}</StatusLabel>
        )}
      </div>
      <p>
        {s.ticket.policy} · {s.ticket.spec} · 경계값과 주문서 진입 조건
      </p>
      <div className="actions">
        <button
          className="btn"
          disabled={busy}
          onClick={() => {
            dispatch({ type: 'generate' })
            setOpen(true)
          }}
        >
          <Sparkles size={17} />
          AI 초안 생성
        </button>
        <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          <FileCode2 size={17} />
          {open ? 'YAML 접기' : 'YAML 검토'}
        </button>
      </div>
      {open && (
        <div className="editor">
          <label htmlFor="yaml">시나리오 YAML</label>
          <textarea
            id="yaml"
            className="code"
            spellCheck={false}
            maxLength={4096}
            disabled={busy}
            value={s.draft}
            onChange={(e) => dispatch({ type: 'edit', raw: e.target.value })}
          />
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : (
            <p className="caption">
              티켓, 화면, 금액, 기대값과 선행 조건을 확인해 주세요. 주석과 서식만 수정할 수 있습니다.
            </p>
          )}
          <div className="actions">
            <button
              className="btn primary"
              disabled={!!s.approved || !!error || busy}
              onClick={() => {
                dispatch({ type: 'approve' })
                setOpen(false)
              }}
            >
              검토 후 승인
            </button>
            <button className="btn" disabled={busy} onClick={() => dispatch({ type: 'generate' })}>
              초안 복원
            </button>
          </div>
        </div>
      )}
      <p className="note">
        처음에는 검토된 예시가 준비되어 있습니다. 새 초안은 현재 티켓으로 생성되며, 직접 승인해야 실행할 수
        있습니다.
      </p>
      <a className="link" href={href(s.ticket, 'agent')}>
        AI 검증 방식 보기 <ArrowUpRight size={16} />
      </a>
    </section>
  )
}
export function Farm({ s, dispatch }: ViewProps) {
  const [id, select] = useState('')
  const t = s.ticket
  const run = s.history.find((r) => r.id === id) ?? s.history.at(-1)!
  const busy = !!s.active
  const latest = s.history.at(-1)!
  const current = s.active?.run.steps[s.active.completed]
  const progress =
    current?.status === 'skipped'
      ? '선행 조건 미충족 · 미실행 기록 중'
      : current?.status === 'blocked'
        ? '진입 조건 확인 중'
        : current?.name + ' 검사 중'
  const other = s.version === '2.4.0' ? '2.4.1' : '2.4.0'
  const explain = !s.connected
    ? '먼저 가상 기기를 연결하세요.'
    : !s.approved
      ? '초안을 검토하고 승인하세요.'
      : s.version === '2.4.0'
        ? '경계값 오류는 2.4.1에서 수정됩니다.'
        : !s.recovered
          ? '주문서로 복귀하면 후속 검사까지 실행할 수 있습니다.'
          : '수정 빌드와 주문서가 준비되었습니다.'
  return (
    <>
      <Intro over="Device Farm  /  Simulation" title="실기기 QA 시뮬레이션">
        가상 기기와 규칙 기반 AI 초안을 사용하는 데모입니다. 실기기 연결이나 실제 앱 설치, 외부 AI 호출은
        없습니다.
      </Intro>
      <div className="split equal">
        <section className="panel">
          <div className="between">
            <h2>기기 및 앱 관리</h2>
            <StatusLabel value={s.connected ? 'pass' : 'skipped'}>
              {s.connected ? '연결됨' : '연결 해제'}
            </StatusLabel>
          </div>
          <div className="list">
            <div className="between">
              <div className="device">
                <Smartphone size={23} />
                <div>
                  <b>가상 iPhone 15</b>
                  <small>iOS 18.2</small>
                </div>
              </div>
              <button className="btn small" disabled={busy} onClick={() => dispatch({ type: 'toggle' })}>
                {s.connected ? '연결 해제' : '기기 연결'}
              </button>
            </div>
            <div className="between">
              <div>
                <b>쇼핑 앱 · {s.version}</b>
                <small>{other === '2.4.1' ? '경계값 수정 전' : '경계값 수정 빌드'}</small>
              </div>
              <button
                className="btn small"
                disabled={!s.connected || busy}
                onClick={() => dispatch({ type: 'install', version: other })}
              >
                {other} 설치
              </button>
            </div>
            <div className="between">
              <div>
                <b>주문서 시작 화면</b>
                <small>{s.recovered ? '복귀 완료' : '진입 조건 불일치'}</small>
              </div>
              <button
                className="btn small"
                disabled={!s.connected || busy || s.recovered}
                onClick={() => dispatch({ type: 'recover' })}
              >
                <RotateCcw size={14} />
                {s.recovered ? '복귀 완료' : '복귀 실행'}
              </button>
            </div>
          </div>
          <details>
            <summary>복귀 절차와 재검증 기준</summary>
            <p>
              장바구니 초기화 → 상품 다시 담기 → 주문서 열기 → 화면 제목 확인. 앱 재설치나 연결 해제 시 다시
              복귀해야 합니다. 복귀만으로 기존 판정이 바뀌지 않습니다.
            </p>
          </details>
        </section>
        <Plan s={s} dispatch={dispatch} />
      </div>
      <div className="between run-bar">
        <div role="status" aria-live="polite">
          {s.active && current ? (
            <>
              <b>
                {s.active.run.id} · {current.id} · {progress}
              </b>
              <progress
                max={s.active.run.steps.length}
                value={s.active.completed}
                aria-label="판정 기록 진행률"
              />
            </>
          ) : (
            <>
              <b>
                {latest.id} {latest.id === 'R-01' ? '초기 예시' : '실행 완료'} · 총 {latest.steps.length}개
                판정 기록
              </b>
              <small>{explain}</small>
            </>
          )}
        </div>
        <button
          className="btn primary"
          disabled={!canRun(s)}
          onClick={() => {
            select('')
            dispatch({ type: 'run' })
          }}
        >
          <Play size={15} fill="currentColor" />
          {busy ? '처리 중' : '테스트 실행'}
        </button>
      </div>
      <section className="panel results">
        <div className="between">
          <h2>실행 결과와 근거</h2>
          <select
            className="select"
            aria-label="실행 이력 선택"
            value={run.id}
            onChange={(e) => select(e.target.value)}
            disabled={busy}
          >
            {[...s.history].reverse().map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} · {r.version}
                {r === latest ? ' (최근)' : ''}
              </option>
            ))}
          </select>
        </div>
        <Results run={run} t={t} key={run.id} />
      </section>
      <div className="between onward">
        <span>새 실행을 추가해도 이전 근거는 보존됩니다.</span>
        <Next t={t} page="report">
          결과 문서화
        </Next>
      </div>
    </>
  )
}

export function Report({ s }: ViewProps) {
  const t = s.ticket
  const run = s.history.at(-1)!
  const openIssues = run.steps.filter((step) => step.status !== 'pass')
  return (
    <>
      <Intro over={'QA Report  /  ' + t.id} title={t.title + ' 검증 보고서'}>
        가상 시나리오의 완료된 실행만 기록합니다. 아래 결과는 실제 제품 성과나 실기기 검증 수치와 무관합니다.
      </Intro>
      {s.active && (
        <p role="status" className="note">
          테스트를 실행 중입니다. 완료하면 보고서가 자동으로 갱신됩니다.
        </p>
      )}
      <div className="split">
        <section className="panel">
          <div className="between">
            <h2>최근 실행 · {run.id}</h2>
            <span className="caption">가상 앱 {run.version}</span>
          </div>
          <div className="list">
            <a className="between" href={href(t, 'policy')}>
              <span>
                {t.policy} · {t.rule}
              </span>
              <b>{won(t.after)} 이상 ↗</b>
            </a>
            <a className="between" href={href(t, 'design')}>
              <span>{t.spec} · 현재 장바구니 디자인</span>
              <b>{visualNames[s.visual]} ↗</b>
            </a>
            <div className="between">
              <span>{run.id} · 주문서 문구</span>
              <b>{orderVisual(run)}</b>
            </div>
            <div className="between">
              <span>기능 QA</span>
              <ResultCounts run={run} />
            </div>
          </div>
          <h3>남은 검증</h3>
          {s.visual !== 'verified' && <p>화면의 강조색을 수정하고 디자인 재검증까지 완료하세요.</p>}
          {openIssues.map((st) => (
            <p key={st.id}>
              <b>{st.id}</b> · {st.evidence}
            </p>
          ))}
          {!openIssues.length && <p>이 가상 실행의 기능 검증 조건이 모두 충족되었습니다.</p>}
          <div className="actions">
            <button
              className="btn primary"
              disabled={!!s.active}
              onClick={() => download(report(s), t.id + '-report.md')}
            >
              <Download size={16} />
              Markdown 저장
            </button>
            <a href={href(t, 'farm')} className="link">
              QA로 돌아가기 <ArrowUpRight size={16} />
            </a>
          </div>
        </section>
        <section className="panel">
          <h2>실행별 기록</h2>
          <p>각 실행을 펼쳐 당시의 판정과 근거를 비교하세요.</p>
          {[...s.history].reverse().map((r) => (
            <details key={r.id} open={r === run}>
              <summary>
                {r.id} · 앱 {r.version} · 복귀 {r.recovered ? '완료' : '전'}
              </summary>
              <ResultCounts run={r} />
              <p className="caption">
                장바구니 디자인 {visualNames[r.visual]} · 주문서 문구 {orderVisual(r)}
              </p>
              {r.steps.map((st) => (
                <p key={st.id}>
                  <b>{st.id}</b> · {st.evidence}
                </p>
              ))}
            </details>
          ))}
        </section>
      </div>
      <div className="between onward">
        <span>데모 완료 · 도구를 만든 과정 알아보기</span>
        <Next t={t} page="case">
          케이스 스터디 읽기
        </Next>
      </div>
    </>
  )
}
