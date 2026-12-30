import { type Dispatch, type ReactNode, useEffect, useRef } from 'react'
import {
  BookOpenCheck,
  FileText,
  CodeXml,
  PenTool,
  Smartphone,
  ChevronDown,
  ArrowRight,
  Ticket as TicketIcon,
  X,
  CircleCheck,
  CircleX,
  Ban,
  CircleDashed,
} from 'lucide-react'
import { type Session, type Action, statusNames } from './session'
import { tickets, type Status, type Ticket } from './engine'

export const stages = [
  { page: 'policy', title: '정책 정의', sub: 'Policy Portal', Icon: FileText, tone: 'tangerine' },
  { page: 'design', title: '디자인 명세', sub: 'Design Portal', Icon: PenTool, tone: 'purple' },
  { page: 'build', title: '개발 반영', sub: 'Development', Icon: CodeXml, tone: 'blue' },
  { page: 'farm', title: '실기기 QA', sub: 'Device Farm', Icon: Smartphone, tone: 'green' },
  { page: 'report', title: '결과 문서화', sub: 'QA Report', Icon: BookOpenCheck, tone: 'ochre' },
] as const
export const nav = [
  ['home', 'Overview'],
  ['policy', 'Policy Portal'],
  ['design', 'Design Portal'],
  ['farm', 'Device Farm'],
  ['ios', 'iOS Case'],
  ['agent', 'AI Workflow'],
  ['case', 'Case Study'],
] as const
export type Page = (typeof nav)[number][0] | (typeof stages)[number]['page'] | 'architecture' | 'sprint'
export function href(t: Ticket, page: Page) {
  return '#/' + t.id + '/' + page
}
export type ViewProps = { s: Session; dispatch: Dispatch<Action> }
export function parseHash(hash: string) {
  const [, id, key] = hash.split('/')
  const t = tickets.find((t) => t.id === id) ?? tickets[0]
  const page: Page =
    [
      ...nav.map((n) => n[0]),
      ...stages.map((st) => st.page),
      'architecture' as const,
      'sprint' as const,
    ].find((v) => key === v) ?? 'home'
  return { t, page }
}
export function Picker({ t, page }: { t: Ticket; page: Page }) {
  return (
    <label className="picker">
      <TicketIcon size={18} />
      <span className="mono">{t.id}</span>
      <i />
      {t.title}
      <ChevronDown size={16} />
      <select
        aria-label="가상 업무 티켓 선택"
        value={t.id}
        onChange={(e) => {
          const ticket = tickets.find((item) => item.id === e.target.value)!
          window.location.hash = href(ticket, page)
        }}
      >
        {tickets.map((item) => (
          <option value={item.id} key={item.id}>
            {item.id} · {item.title}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="닫기" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function StatusLabel({ value, children }: { value: Status; children?: ReactNode }) {
  const Icon = { pass: CircleCheck, fail: CircleX, blocked: Ban, skipped: CircleDashed }[value]
  return (
    <span className={'badge ' + value}>
      <Icon size={14} />
      {children ?? statusNames[value]}
    </span>
  )
}
export function Next({ t, page, children }: { t: Ticket; page: Page; children: ReactNode }) {
  return (
    <a className="btn primary" href={href(t, page)}>
      {children}
      <ArrowRight size={17} />
    </a>
  )
}
export function Intro({ over, title, children }: { over: string; title: string; children: ReactNode }) {
  return (
    <div className="intro">
      <span className="overline">{over}</span>
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  )
}
export function download(content: string, name: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
