import { createRoot } from 'react-dom/client'
import { useEffect, useReducer, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  CircleHelp,
  Layers3,
  Menu,
  Network,
  Play,
  Smartphone,
  RotateCcw,
  X,
} from 'lucide-react'
import { initialSessions, transition, type Action, type Session } from './session'
import { href, Modal, nav, parseHash, Picker, stages, type Page } from './shared'
import { Mark, StackArt } from './StackArt'
import { Policy, Design, Build } from './Portals'
import { Farm, Report } from './Farm'
import { Agent, Architecture, CaseStudy } from './Story'
import './styles.css'
import './details.css'
import './ios.css'
import './guided.css'
import './platform.css'
import { IOSCase } from './IOSCase'
import { Guided } from './Guided'
import { intake, proceed, type Journey, type Decision } from './journey'
import { tickets } from './engine'

function Home({ s }: { s: Session }) {
  const t = s.ticket
  return (
    <>
      <section className="hero">
        <div className="wrap hero-inner">
          <div className="hero-text">
            <div className="overline">iOS Developer &nbsp; / &nbsp; Product Engineer</div>
            <h1>
              AI Engineering
              <br />
              Productivity Platform<span>.</span>
            </h1>
            <p>
              iOS 앱을 개발하며 정책·디자인 포털과 Device Farm을 혼자 만들었습니다.
              <br className="wide" /> 직접 만든 AI 스킬로 요구사항부터 QA 근거까지 연결했습니다.
            </p>
            <div className="actions">
              <a href={href(t, 'sprint')} className="btn primary">
                <Play size={16} fill="currentColor" />
                신규 일감 체험하기
              </a>
              <a href={href(t, 'ios')} className="btn">
                <Smartphone size={17} />
                SwiftUI 채팅 사례
              </a>
            </div>
          </div>
          <StackArt />
        </div>
      </section>
      <section className="workflow">
        <div className="wrap">
          <div className="between flow-heading">
            <h2>단계별 둘러보기</h2>
            <div className="selection">
              <span>가상 티켓</span>
              <Picker page="home" t={t} />
            </div>
          </div>
          <div className="cards">
            {stages.map(({ Icon, page, tone, title, sub }, i) => (
              <a key={page} href={href(t, page)} className={'stage ' + tone}>
                <div className="between">
                  <div className="tile">
                    <Icon strokeWidth={1.85} size={24} />
                  </div>
                  <span className="mono">0{i + 1}</span>
                </div>
                <div className="stage-text">
                  <h3>{title}</h3>
                  <p>{sub}</p>
                </div>
                {i < 4 && (
                  <span className="connector">
                    <ChevronRight size={17} />
                  </span>
                )}
                <ArrowUpRight size={17} className="stage-open" />
              </a>
            ))}
          </div>
          <div className="between under-flow">
            <div className="flow-note">
              <Layers3 size={16} />
              <span>검토된 예시로 시작합니다. 신규 일감은 별도 이력으로 진행됩니다.</span>
            </div>
            <div className="actions">
              <a className="link" href={href(t, 'policy')}>
                데모 시작하기 <ArrowRight size={16} />
              </a>
              <a className="link" href={href(t, 'architecture')}>
                <Network size={16} />
                아키텍처 보기
              </a>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap stories">
        <div className="overline">Selected Case Studies</div>
        <div className="pair-stories">
          <a href={href(t, 'ios')}>
            <span>01 &nbsp; / &nbsp; iOS Engineering</span>
            <h2>채팅창을 가리는 키보드</h2>
            <p>팀에 SwiftUI를 제안한 이유와 iOS 15의 스크롤 제약을 Spacer로 풀어낸 과정을 따라가세요.</p>
            <b>
              키보드 비교하기 <ArrowRight size={16} />
            </b>
          </a>
          <a href={href(t, 'agent')}>
            <span>02 &nbsp; / &nbsp; AI Workflow</span>
            <h2>실패한 QA도 남기는 자동화</h2>
            <p>정책의 한 문장이 어떻게 검증 조건이 되고, 어떤 근거가 있어야 재검사가 끝나는지 살펴보세요.</p>
            <b>
              직접 만든 AI 스킬 보기 <ArrowRight size={16} />
            </b>
          </a>
        </div>
      </section>
      <section className="wrap context">
        <div>
          <div className="overline">Project Background</div>
          <h2>
            같은 변경을 각 팀이
            <br />
            다르게 이해하고 있었습니다.
          </h2>
          <a className="link" href={href(t, 'case')}>
            케이스 스터디 읽기 <ArrowRight size={17} />
          </a>
        </div>
        <div className="context-copy">
          <h3>문제</h3>
          <p>
            기획자는 변경 근거를 문서에서 찾고, 디자이너는 여러 버전의 시안을 대조했습니다. 개발자와 QA
            담당자는 어떤 기준으로 무엇을 다시 검사해야 하는지 매번 확인해야 했습니다.
          </p>
          <h3>설계 목표</h3>
          <p>
            정책과 화면에 고유 ID를 부여해 서로 참조하고, 사람이 검토한 시나리오로 같은 검사를 반복할 수
            있도록 했습니다. 검증이 막힌 이유도 결과와 함께 남깁니다.
          </p>
          <h3>담당 범위</h3>
          <p>
            세 도구를 직접 제안하고 혼자 기획·설계·개발했습니다. 정책의 변경 근거와 시안, 실행 기록을 이어
            주는 AI 스킬도 설계하고 만들었습니다.
          </p>
        </div>
      </section>
    </>
  )
}

function reduce(all: Record<string, Session>, msg: { id: string; action: Action }) {
  return { ...all, [msg.id]: transition(all[msg.id], msg.action) }
}

type LabMessage = { id: string; event: Decision | { type: 'reset' } }
function labReducer(all: Record<string, Journey>, { id, event }: LabMessage) {
  const previous = all[id]
  if (event.type === 'reset' && previous.qa.active) return all
  const next = event.type === 'reset' ? intake(tickets.find((t) => t.id === id)!) : proceed(previous, event)
  return { ...all, [id]: next }
}

function App() {
  const [{ t, page }, route] = useState(() => parseHash(location.hash))
  const [all, send] = useReducer(reduce, undefined, initialSessions)
  const [labs, act] = useReducer(labReducer, undefined, () =>
    Object.fromEntries(tickets.map((t) => [t.id, intake(t)])),
  )
  const lab = labs[t.id]
  const guided = page === 'sprint'
  const labIds = Object.keys(labs)
    .filter((key) => labs[key].qa.active)
    .join(',')
  useEffect(() => {
    if (!labIds) return
    const timer = window.setInterval(
      () => labIds.split(',').forEach((id) => act({ id, event: { type: 'tick' } })),
      430,
    )
    return () => clearInterval(timer)
  }, [labIds])
  const [menu, setMenu] = useState(false)
  const [epoch, resetView] = useState(0)
  const [modal, setModal] = useState<'demo' | 'reset' | null>(null)
  const s = all[t.id]
  const dispatch = (action: Action) => send({ id: t.id, action })
  const activeIds = Object.values(all)
    .filter((state) => state.active)
    .map((state) => state.ticket.id)
    .join(',')
  useEffect(() => {
    if (!activeIds) return
    const timer = window.setInterval(
      () => activeIds.split(',').forEach((id) => send({ id, action: { type: 'tick' } })),
      550,
    )
    return () => clearInterval(timer)
  }, [activeIds])
  useEffect(() => {
    const change = () => {
      route(parseHash(location.hash))
      setMenu(false)
      setModal(null)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('content')?.focus({ preventScroll: true })
    const name =
      nav.find((n) => n[0] === page)?.[1] ??
      stages.find((a) => a.page === page)?.sub ??
      (page === 'sprint' ? 'Guided Sprint' : 'Architecture')
    document.title =
      page === 'home' ? 'Relay — AI Engineering Productivity Platform' : name + ' · ' + t.id + ' — Relay'
  }, [page, t])
  const inFlow = stages.some((step) => step.page === page)
  const detail: Record<Exclude<Page, 'home' | 'sprint'>, typeof Policy> = {
    ios: IOSCase,
    policy: Policy,
    design: Design,
    build: Build,
    farm: Farm,
    report: Report,
    agent: Agent,
    case: CaseStudy,
    architecture: Architecture,
  }
  const Content = page === 'home' || page === 'sprint' ? null : detail[page]
  return (
    <>
      <header
        onKeyDown={(e) => {
          if (e.key === 'Escape') setMenu(false)
        }}
      >
        <div className="wrap header-inner">
          <a href={href(t, 'home')} className="brand" aria-label="Relay 홈" onClick={() => setMenu(false)}>
            <Mark />
            Relay
          </a>
          <nav aria-label="주 메뉴" id="nav" className={menu ? 'open' : ''}>
            {nav.map(([key, name]) => (
              <a
                key={key}
                onClick={() => setMenu(false)}
                href={href(t, key)}
                aria-current={page === key ? 'page' : undefined}
              >
                {name}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <button
              className="demo"
              onClick={() => {
                setMenu(false)
                setModal('demo')
              }}
            >
              <span />
              데모 모드
              <CircleHelp size={14} />
            </button>
            <button
              className="mobile-menu icon-button"
              aria-expanded={menu}
              aria-controls="nav"
              aria-label="메뉴"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="content" tabIndex={-1}>
        {guided || Content ? (
          <div className="wrap detail">
            <div className="between toolbar">
              <a className="back" href={href(t, 'home')}>
                <ArrowLeft size={17} />
                개요로 돌아가기
              </a>
              {page === 'ios' ? (
                <a className="link" href={href(t, 'agent')}>
                  AI Workflow <ArrowRight size={16} />
                </a>
              ) : (
                <div className="selection">
                  <Picker page={page} t={t} />
                  <button
                    className="icon-button reset"
                    aria-label="현재 티켓 초기화"
                    title="현재 티켓 초기화"
                    disabled={guided ? !!lab.qa.active : !!s.active}
                    onClick={() => setModal('reset')}
                  >
                    <RotateCcw size={17} />
                  </button>
                </div>
              )}
            </div>
            {inFlow && (
              <nav className="steps" aria-label="워크플로우 단계">
                {stages.map(({ Icon, page: key, title }, i) => (
                  <a href={href(t, key)} key={key} aria-current={key === page ? 'step' : undefined}>
                    <Icon size={17} />
                    <span className="mono">0{i + 1}</span>
                    {title}
                  </a>
                ))}
              </nav>
            )}
            {Content ? (
              <Content key={page + t.id + epoch} s={s} dispatch={dispatch} />
            ) : (
              <Guided
                key={t.id + epoch}
                state={lab}
                template={t}
                send={(event) => act({ id: t.id, event })}
              />
            )}
          </div>
        ) : (
          <Home s={s} />
        )}
      </main>
      <footer>
        <div className="wrap between">
          <div>
            <Mark /> Relay <span>Engineering Portfolio</span>
          </div>
          <span>
            1인 기획 · 설계 · 개발 <b>/</b> iOS Developer
          </span>
        </div>
      </footer>
      {modal === 'demo' && (
        <Modal title="데모 모드 안내" close={() => setModal(null)}>
          <p>
            가상 쇼핑몰의 변경 요청을 따라가며 정책, 디자인, 개발, QA와 보고서를 체험합니다. 화면과 수치는
            모두 예시입니다.
          </p>
          <p>
            AI 초안은 고정된 규칙으로 만들고, 기기 연결과 앱 설치는 브라우저 안에서 모사합니다. 외부 모델이나
            실기기에 연결하지 않습니다.
          </p>
          <p>기록은 티켓별로 분리되며 새로고침하면 초기화됩니다. 필요한 결과는 보고서에서 내려받으세요.</p>
          <div className="actions">
            <button className="btn primary" onClick={() => setModal(null)}>
              확인
            </button>
          </div>
        </Modal>
      )}
      {modal === 'reset' && (
        <Modal title="이 티켓을 초기화할까요?" close={() => setModal(null)}>
          <p>
            {guided ? lab.qa.ticket.id : t.id}의 진행 상태와 실행 이력을 처음으로 되돌립니다. 다른 티켓은
            유지됩니다.
          </p>
          <div className="actions">
            <button className="btn" onClick={() => setModal(null)}>
              취소
            </button>
            <button
              className="btn primary"
              onClick={() => {
                if (guided) act({ id: t.id, event: { type: 'reset' } })
                else dispatch({ type: 'reset' })
                resetView((n) => n + 1)
                setModal(null)
              }}
            >
              초기화
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
