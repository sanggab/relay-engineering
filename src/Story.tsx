import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CircleDashed,
  ClipboardCheck,
  GitBranch,
  Layers3,
  ListChecks,
  SquareCode,
  Sparkles,
  Download,
} from 'lucide-react'
import { prepare, sprintDocument } from './sprint'
import { won } from './engine'
import { download, href, Intro, Next, stages, type ViewProps } from './shared'

export function Agent({ s }: ViewProps) {
  const [selected, setSelected] = useState(0)
  const [expanded, show] = useState(false)
  const t = s.ticket
  const skills = prepare(s)
  const skill = skills[selected]
  return (
    <>
      <Intro over="AI Workflow Case Study" title="‘이상’을 ‘초과’로 구현한 오류는 어디서 잡을까?">
        정책 포털, 디자인 포털과 Device Farm을 혼자 기획·설계·개발했습니다. 새 요구가 들어오면 직접 만든
        스킬이 정책의 한 문장을 화면 상태와 테스트 조건에 연결합니다.
      </Intro>
      <div className="skill-lead">
        <div>
          <h2>{won(t.after)}에서만 빠지는 혜택</h2>
          <p>
            가상 쇼핑몰 예시입니다. AI가 기준 전후를 검사하도록 제안합니다. 사람이 정책과 검사 대상을 확정하면
            실행기가 정확히 {won(t.after)}에서 ‘{t.yes}’이 보이는지 확인합니다. 첫 실패를 남긴 채 조건을
            고치고 다시 실행해 보세요.
          </p>
        </div>
        <Next t={t} page="sprint">
          신규 일감 체험하기
        </Next>
      </div>
      <div className="between skill-head">
        <h2>직접 만든 스킬과 자동화 범위</h2>
        <span className="caption">가상 티켓 기반 예시 · 외부 모델 호출 및 게시 없음</span>
      </div>
      <div className="panel skill-panel">
        <div className="skill-list">
          {skills.map(({ name, skill: key }, i) => (
            <button
              key={key}
              aria-pressed={i === selected}
              onClick={() => {
                setSelected(i)
                show(false)
              }}
            >
              <span className="mono">{String(i + 1).padStart(2, '0')}</span>
              {name}
              <ArrowRight size={16} />
            </button>
          ))}
        </div>
        <div className="skill-detail" aria-live="polite">
          <code className="skill-code">{skill.skill}</code>
          <h2>{skill.name}</h2>
          <p>{skill.purpose}</p>
          <dl className="facts">
            <div>
              <dt>입력</dt>
              <dd>{skill.input}</dd>
            </div>
            <div>
              <dt>출력</dt>
              <dd className="sample">{skill.output}</dd>
            </div>
            <div>
              <dt>검증</dt>
              <dd>{skill.review}</dd>
            </div>
          </dl>
          <div className="actions">
            <button className="btn primary" aria-expanded={expanded} onClick={() => show(!expanded)}>
              <Sparkles size={16} />
              {expanded ? '검토서 접기' : '스프린트 검토서 생성'}
            </button>
            <a className="link" href={href(t, skill.page)}>
              연결된 화면 보기 <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
      </div>
      {expanded && (
        <section className="panel skill-export">
          <div className="between">
            <h2>{t.id} · 작업 검토서</h2>
            <button className="btn" onClick={() => download(sprintDocument(s), t.id + '-sprint.md')}>
              <Download size={16} />
              검토서 저장
            </button>
          </div>
          <p>
            독립 예제 스킬 <code>relay-sprint</code>가 현재 티켓의 산출물을 조합합니다. 새 초안은 실행하거나
            승인하지 않습니다.
          </p>
          <pre className="code" tabIndex={0}>
            {sprintDocument(s)}
          </pre>
        </section>
      )}
      <section className="decisions">
        <div className="overline">Quality controls &nbsp; / &nbsp; 실무 설계</div>
        <h2>제안과 실행 사이에 어떤 검사를 넣었나</h2>
        <details open>
          <summary>01 &nbsp; 승인 범위가 달라지면 어디서 멈추나</summary>
          <p>
            기획 분석은 읽기 권한입니다. 정책과 색인 저장, 구현, 빌드·기기 조작, 데이터 변경과 오류 수정은
            범위를 나눠 받습니다. 이미 같은 범위를 승인했다면 다시 묻지 않습니다. 원본과 시안 개정이 바뀌면
            예전 성공을 남기고 새 작업으로 연결합니다.
          </p>
        </details>
        <details>
          <summary>02 &nbsp; 실기기에서 AI의 판단을 어떻게 제한하나</summary>
          <p>
            접근성 정보로 다음 동작을 제안하는 경로와 검토한 YAML을 재생하는 경로를 구분합니다. 제안은 현재
            관찰에 묶고 기기 입력 직전에 대상 앱과 요소가 여전히 일치하는지 실행 코드가 확인합니다. 저장
            결과가 불명확할 때는 재전송을 멈추고 현재 상태를 먼저 읽습니다.
          </p>
        </details>
        <details>
          <summary>03 &nbsp; 검사가 성공해도 문서를 보류하는 이유</summary>
          <p>
            원문 조건이 계획의 어느 케이스와 연결됐는지, 그 케이스에 기대한 관찰이 있는지 따로 봅니다. 기록
            형식이 맞아도 검증이 빠지거나 정리가 남으면 인계를 보류합니다. 기능과 디자인 실행은 고유한 ID로
            분리하고 동일한 최종 빌드에서 대조합니다.
          </p>
        </details>
        <details>
          <summary>04 &nbsp; 어디까지 자동화했나</summary>
          <p>
            스킬이 기준 정책과 시안을 인계하고, 검토된 명세와 QA 기록으로 두 포털의 열람본을 생성합니다.
            양쪽의 발행 ID와 역방향 링크도 다시 확인합니다. Device Farm의 실행 결과는 따로 검토해 넘깁니다. 이
            데모에서만 모의 실행과 최종 문서 생성을 한 화면에 연결했습니다.
          </p>
        </details>
      </section>
      <div className="principles">
        <div>
          <ClipboardCheck />
          <h3>초안을 바꾸면 다시 검토</h3>
          <p>
            초안을 다시 생성하거나 수정하면 승인이 해제됩니다. 검토된 YAML을 재사용하면 같은 검사로 두 빌드를
            비교할 수 있습니다.
          </p>
        </div>
        <div>
          <CircleDashed />
          <h3>차단과 미실행을 분리</h3>
          <p>
            기대와 관측이 다르면 실패입니다. 시작 화면이 다르면 차단하고, 여기에 의존하는 검사는 미실행으로
            구분합니다.
          </p>
        </div>
        <div>
          <GitBranch />
          <h3>복구 결과는 별도 기록</h3>
          <p>
            복귀는 다음 실행을 준비하는 절차입니다. 이전 실행의 실패나 누락된 근거를 나중에 얻은 화면으로
            바꾸지 않습니다.
          </p>
        </div>
      </div>
      <div className="between onward">
        <span>직접 초안을 수정해 승인 조건을 확인하세요.</span>
        <Next t={t} page="farm">
          시나리오 검토하기
        </Next>
      </div>
    </>
  )
}

export function Architecture({ s }: ViewProps) {
  const [developer, setDeveloper] = useState(false)
  const t = s.ticket
  const items = [
    [
      '변경 전후와 의사결정 근거를 남깁니다.',
      t.policy + ' · 최소 금액 ' + won(t.after),
      'Ticket → Policy',
      '티켓 ID에 가상 출처와 전후 금액을 묶습니다. 기준은 양의 정수이고 티켓마다 정책과 화면 ID가 고유합니다.',
    ],
    [
      '같은 조건에서 기대 화면과 앱 화면을 비교합니다.',
      t.spec + ' · 혜택 문구와 색상',
      'Policy → Specimen',
      '화면, 금액, 문구와 색상을 명시적으로 전달합니다. 시각 상태는 불일치 → 적용 → 재검증을 거치며, 앱의 판정과 분리됩니다.',
    ],
    [
      '같은 금액을 두 빌드에 입력해 오류를 찾습니다.',
      '가상 빌드 2.4.0 → 2.4.1',
      'Spec → Version',
      '금액 비교 연산자 > 와 ≥ 의 차이를 모델링합니다. 설치한 버전이 바뀌면 주문서 복귀 상태가 해제됩니다.',
    ],
    [
      '시나리오를 검토하고 실행한 뒤 각 판정의 이유를 봅니다.',
      'QA-01~04 · 모의 화면과 로그',
      'YAML → Step[]',
      '생성 → 엄격한 파싱 → 허용된 케이스와 대조 → 수동 승인 → 모의 실행 순서입니다. 선행 조건이 막히면 의존 케이스를 건너뜁니다.',
    ],
    [
      '이전 실패와 재실행을 함께 보관합니다.',
      '실행 이력 → Markdown',
      'Run[] → Markdown',
      '완료 시점에 빌드, 복귀, 디자인 상태와 검토본을 실행별로 남깁니다. 보고서는 완료된 이력과 정규화한 YAML로 생성합니다.',
    ],
  ]
  return (
    <>
      <Intro over="System Architecture" title="하나의 변경을 끝까지 추적하는 구조">
        기존 세 도구의 업무 원리를 독립 데모 안에 연결한 구조입니다. 모든 처리는 브라우저 안에서 끝납니다.
      </Intro>
      <div className="between arch-head">
        <h2>
          {t.id} · {t.title}
        </h2>
        <div className="segment">
          <button aria-pressed={!developer} onClick={() => setDeveloper(false)}>
            <Layers3 size={16} />
            업무 흐름
          </button>
          <button aria-pressed={developer} onClick={() => setDeveloper(true)}>
            <SquareCode size={16} />
            개발자 상세
          </button>
        </div>
      </div>
      <div className="arch">
        {stages.map(({ Icon, tone, page, title, sub }, i) => (
          <a key={page} className={tone} href={href(t, page)}>
            <div className="tile">
              <Icon size={22} />
            </div>
            <div>
              <small>{sub}</small>
              <h3>{title}</h3>
            </div>
            <b>{items[i][developer ? 2 : 1]}</b>
            <p>{items[i][developer ? 3 : 0]}</p>
            <ArrowUpRight size={18} />
          </a>
        ))}
      </div>
      {developer ? (
        <div className="split equal">
          <section className="panel">
            <h2>상태와 실행 경계</h2>
            <p>
              React와 TypeScript로 화면을 구성하고 티켓 ID를 키로 세션을 분리했습니다. 해시 경로에는 티켓과
              화면만 기록합니다. 실행 중에는 해당 티켓의 수정을 잠그고 다른 화면으로 이동해도 진행 상태를
              유지합니다.
            </p>
          </section>
          <section className="panel">
            <h2>데모의 한계</h2>
            <p>
              생성과 검증은 같은 가상 정책을 참조합니다. 별도 테스트에 기대한 상태 배열을 명시해 결과를
              대조합니다. 화면 비교는 지정한 속성에 한정되며 기기 드라이버, 이미지 분석 모델, 원격 저장소는
              포함하지 않습니다.
            </p>
          </section>
        </div>
      ) : (
        <p className="note">
          각 단계를 선택해 해당 티켓의 화면으로 이동하세요. 작업 내용은 새로고침 전까지 유지됩니다.
        </p>
      )}
      <div className="between onward">
        <span>AI에 맡긴 범위와 검토 기준</span>
        <Next t={t} page="agent">
          AI 워크플로우 보기
        </Next>
      </div>
    </>
  )
}

export function CaseStudy({ s }: ViewProps) {
  const t = s.ticket
  const phases = [
    [
      '문제',
      '같은 변경을 여러 번 설명해야 했습니다.',
      '정책이 바뀌면 개발자는 기획 근거와 새 시안을 다시 찾아야 했습니다. QA 담당자는 화면에 보이는 차이가 구현 오류인지, 아직 결정되지 않은 요구인지 구분하기 어려웠습니다.',
    ],
    [
      '가설',
      '판단에 필요한 근거를 한곳에서 찾을 수 있다면',
      '정책마다 식별자를 두고 화면 상태와 수용 조건을 연결하면 비개발자도 변경 범위를 확인할 수 있다고 봤습니다. 검토한 시나리오를 재사용하면 재검사 때마다 절차를 다시 쓰는 일도 줄일 수 있습니다.',
    ],
    [
      '설계',
      '작성과 판정의 책임을 나눴습니다.',
      'AI는 정책 정리, 화면 명세와 시나리오 초안을 돕습니다. 사람이 모호한 조건을 결정하고, 실행기는 검토된 절차와 관측한 화면을 기준으로 결과를 기록합니다.',
    ],
    [
      '구현',
      '문서에서 실기기까지 작업 범위를 넓혔습니다.',
      '정책을 문서화하고 디자인 명세와 QA 근거를 포털에 연결하는 스킬을 직접 만들었습니다. 작업 순서와 승인 조건은 스프린트 스킬로 묶었습니다. Device Farm에서는 기기 연결과 설치부터 시나리오 실행, 오류 근거 수집과 복귀까지 다뤘습니다.',
    ],
    [
      '측정',
      '실행 기록에서 검증 범위와 한계를 확인했습니다.',
      '정책에 적힌 수용 조건, 검사를 계획한 조건, 근거를 갖춘 실제 관찰을 따로 확인했습니다. 계획이 있어도 관찰이 없다면 미검증입니다. 이 기록만으로 업무 시간 절감 폭을 판단할 수는 없습니다.',
    ],
    [
      '개선',
      '다시 실행해도 처음 실패한 이유가 남도록 했습니다.',
      '디자인 QA에서 수정한 항목만 재검사하고 다른 미해결 항목을 유지했습니다. 테스트 복구 과정에서 찾은 대체 동작도 기존 실패와 구분해 기록하고, 검토한 절차로 다시 확인하도록 했습니다.',
    ],
  ]
  return (
    <>
      <Intro over="Engineering Case Study" title="iOS 개발에서 팀의 업무 도구를 만들기까지">
        운영 중인 데이팅 앱의 유지보수와 다른 모바일 앱의 iOS 개발을 거쳐 글로벌 앱을 신규 개발했습니다.
        현재는 칼로리·식단 분석 서비스의 iOS 개발과 운영을 담당합니다.
      </Intro>
      <div className="profile-band">
        <div>
          <span>담당 역할</span>
          <b>iOS 개발 · 서비스 운영</b>
        </div>
        <div>
          <span>프로세스 개선 프로젝트</span>
          <b>정책 · 디자인 · 실기기 QA</b>
        </div>
        <div>
          <span>개인 기여</span>
          <b>1인 아이디어 제안 · 기획 · 설계 · 개발</b>
        </div>
      </div>
      <div className="phases">
        {phases.map(([phase, title, copy], i) => (
          <section key={phase}>
            <div>
              <span className="mono">0{i + 1}</span>
              {phase}
            </div>
            <div>
              <h2>{title}</h2>
              <p>{copy}</p>
            </div>
          </section>
        ))}
      </div>
      <div className="split equal">
        <section className="panel">
          <CheckCircle2 />
          <h2>실무 기록과 데모의 구분</h2>
          <p>
            실무 내용은 기존 구현과 검증 기록에서 확인한 범위로 한정했습니다. 여기서 사용하는 쇼핑 티켓, 화면,
            기기 상태, 통합 흐름과 모든 실행 수치는 포트폴리오를 위해 새로 만든 예시입니다.
          </p>
        </section>
        <section className="panel">
          <ListChecks />
          <h2>다음 측정 계획</h2>
          <p>
            비슷한 난이도의 변경을 묶고, 요청부터 검토 완료까지 걸린 시간과 직접 작업한 시간을 따로
            기록합니다. 재질문 횟수, 재실행 준비 시간, 근거 누락률도 도입 전후 같은 기준으로 비교할
            계획입니다.
          </p>
        </section>
      </div>
      <div className="between onward">
        <span>설계 결정을 가상 티켓에서 확인할 수 있습니다.</span>
        <Next t={t} page="sprint">
          신규 일감 체험하기
        </Next>
      </div>
    </>
  )
}
