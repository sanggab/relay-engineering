import { basketReview } from './contract'
import { generate, validate, won } from './engine'
import { orderVisual, summary, visualNames, type Session } from './session'

type Artifact = {
  skill: string
  name: string
  purpose: string
  input: string
  output: string
  review: string
  page: 'policy' | 'design' | 'build' | 'farm' | 'report'
}

// For the local portfolio, a skill's output is a projection of the selected
// ticket and its last completed run. This never changes approval or run state.
export function prepare(s: Session): Artifact[] {
  const t = s.ticket
  const basket = basketReview('GET', '/basket')!
  const run = s.history.at(-1)!
  const draft = generate(t)
  if (validate(t, draft) || validate(t, run.yaml)) throw new Error('시나리오 연결 오류')
  const path = t.id + ' → ' + t.policy + ' → ' + t.spec
  const change = won(t.before) + ' 이상 → ' + won(t.after) + ' 이상'
  const order = orderVisual(run)
  const boundary = run.steps[1]
  const next = [
    s.visual !== 'verified' ? '장바구니 색상 재검증' : '',
    boundary.status === 'fail' ? '수정 빌드의 경계값 재검증' : '',
    order !== '일치' ? '복귀 후 주문서 근거 확보' : '',
  ].filter(Boolean)
  const artifacts: Artifact[] = [
    {
      skill: 'run-sprint',
      name: '스프린트 조율',
      purpose: '작업마다 선행 조건과 다음 담당자가 필요한 자료를 다시 확인하던 일을 줄입니다.',
      input: t.id + ' · ' + t.title + ' / 정책, 화면 명세, 마지막 실행 이력',
      output:
        path +
        ' → ' +
        run.id +
        '\n' +
        summary(run) +
        '\n다음 확인 항목 · ' +
        (next.join(', ') || '예시 범위의 검증 완료'),
      review:
        '실무에서는 기준 정책의 해시와 시안 목록을 고정합니다. 기준이 바뀌면 이전 작업을 연결해 새 회차를 만들고 기능·디자인 실행 ID가 같은 경우 인계를 보류합니다.',
      page: 'report',
    },
    {
      skill: 'policy-documentation',
      name: '정책 문서화',
      purpose: '요청을 기존 동작, 새 조건, 검증 가능한 예시로 나눠 같은 질문을 반복하지 않도록 합니다.',
      input: t.title + ' · ' + t.source + ' · 기존 ' + t.rule + ' 조건',
      output:
        t.policy +
        ' · ' +
        change +
        '\n변경 근거 · ' +
        t.reason +
        '\n수용 조건 · ' +
        won(t.after - 1) +
        '이면 ‘' +
        t.no +
        '’, ' +
        won(t.after) +
        '이면 ‘' +
        t.yes +
        '’',
      review:
        '현재 코드와 요구가 충돌하면 질문으로 남깁니다. 사람이 기준을 확정하면 조건마다 고유 ID를 하나씩 부여하고 원문에서 누락·중복을 검사합니다.',
      page: 'policy',
    },
    {
      skill: 'policy-portal',
      name: '정책 포털 갱신',
      purpose: '작성한 정책을 팀이 찾을 수 있도록 목록과 상세 화면, 관련 검증 기록을 연결합니다.',
      input: '검토된 정책 예시 ' + t.policy + ' v2 · 연결할 화면과 수용 조건',
      output: '목록 미리보기 · ' + t.title + '\n' + path + '\n검증 연결 · QA-01, QA-02, QA-03, QA-04',
      review:
        '승인한 Markdown 원본과 색인에서 열람본을 생성합니다. 링크·첨부·원본 해시를 대조하고, 누락되면 이전 발행본을 유지합니다.',
      page: 'policy',
    },
    {
      skill: 'start-work-item',
      name: '일감 개발 시작',
      purpose: '이미 합의한 정책을 다시 쓰지 않고 변경할 코드와 화면을 좁힙니다.',
      input: t.policy + ' v2 · 선택한 장바구니와 주문서 시안 · 관련 호출자',
      output: t.spec + ' · 상품 합계 판정 → 양쪽 화면의 혜택 문구 → 경계값 회귀 검사',
      review:
        '기준 정책과 시안 개정을 대조합니다. 자료 저장, 구현 단계 승인, 빌드와 기기 조작은 구분합니다. 기존 승인은 같은 범위에서만 이어받습니다.',
      page: 'build',
    },
    {
      skill: 'OpenAPI 계약 확인 · 공개용 별칭',
      name: 'API 계약 확인',
      purpose:
        '선택한 API와 연결된 모델만 확인하도록 만든 스킬입니다. 아래 예시는 로컬의 가상 OpenAPI만 읽습니다.',
      input: basket.operation + ' · 조회 응답에서 상품 합계 필드 선택',
      output:
        basket.field +
        ' · ' +
        basket.type +
        ' · 최솟값 ' +
        basket.minimum +
        ' · 기존 정수 금액 재사용, 쓰기 작업 제외',
      review:
        '실무에서는 선택한 서버의 최신 계약을 읽습니다. HTTP 상태와 업무 코드를 나누고, 구현 시 모델·저장소·유스케이스·의존성 주입과 테스트까지 확인한 뒤 색인을 갱신합니다.',
      page: 'build',
    },
    {
      skill: 'zeplin-ui-implementation',
      name: '화면 구현',
      purpose: '디자인 명세의 조건과 스타일을 코드에 전달하고 경계값을 검사합니다.',
      input: t.spec + ' · ' + t.policy + ' · 상품 합계',
      output:
        'Swift 예시\nlet eligible = total >= ' +
        t.after +
        '\nlet label = eligible ? "' +
        t.yes +
        '" : "' +
        t.no +
        '"',
      review: '기준 금액의 양옆과 같은 값으로 기존 빌드와 수정 빌드를 비교합니다.',
      page: 'build',
    },
    {
      skill: 'qa-scenario',
      name: 'QA 시나리오 작성',
      purpose:
        '검증 케이스와 사전 조건을 일관되게 정리합니다. 웹 데모에서는 별도의 YAML 예제로 재구성했습니다.',
      input: t.id + ' · ' + t.policy + ' · ' + t.spec + ' · 주문서 진입 의존성',
      output: draft.trimEnd(),
      review:
        '실무에서는 원문 조건표·검사 계획·실행 원본을 대조합니다. 같은 회차에서 재시도가 성공해도 검토가 남을 수 있고, 정리가 끝나지 않으면 인계를 보류합니다.',
      page: 'farm',
    },
    {
      skill: 'design-qa',
      name: '디자인 검증',
      purpose: '기대 시안과 관측 화면을 같은 조건으로 묶고 차이가 나는 영역만 다시 검사합니다.',
      input: t.spec + ' · ' + won(t.after + 1) + ' 적용 상태',
      output: '장바구니 색상 · ' + visualNames[s.visual] + '\n주문서 표시 · ' + order + ' (' + run.id + ')',
      review:
        '같은 빌드의 화면 상태와 시안, 토큰을 대조합니다. 근거가 없으면 판정을 보류하고 수정 후 새 빌드에서 실패와 영향 조건을 다시 봅니다.',
      page: 'design',
    },
    {
      skill: 'design-spec',
      name: '디자인 명세',
      purpose: '개발자와 디자이너가 같은 화면 상태와 적용 조건을 기준으로 검토할 수 있게 합니다.',
      input: t.policy + ' · 적용 결과 표시 조건과 공통 텍스트 규격',
      output: t.spec + ' · 장바구니 / 주문서\n기준 미만 · ' + t.no + '\n기준 이상 · ' + t.yes + ' (강조색)',
      review:
        '통합 흐름에서 정상 명세는 최종 빌드 검수 후 작성합니다. 구현값·캡처·상태를 고정하고 브라우저와 독립 검토를 통과한 판본만 발행합니다.',
      page: 'design',
    },
    {
      skill: 'design-portal',
      name: '디자인 포털 갱신',
      purpose: '버전마다 흩어진 명세와 QA 근거를 한 화면에서 확인할 수 있도록 정리합니다.',
      input: t.spec + ' · 화면별 명세와 검증 기록 · 연결된 정책',
      output:
        '등록 미리보기 · ' +
        t.spec +
        ' ↔ ' +
        t.policy +
        '\n장바구니 · ' +
        visualNames[s.visual] +
        '\n주문서 · ' +
        (order === '근거 부족' ? '캡처 대기' : run.id + ' / QA-04 · ' + order),
      review:
        '실행 원본과 발행 버전, 정책으로 돌아가는 링크를 대조합니다. 실패·차단 보고서도 등록할 수 있어 기록 유효성과 제품 통과를 별도로 표시합니다.',
      page: 'design',
    },
  ]
  return artifacts
}

export function sprintDocument(s: Session) {
  const artifacts = prepare(s)
  return [
    '# ' + s.ticket.id + ' · ' + s.ticket.title + ' 작업 검토서',
    '',
    '> Relay 가상 데모 · 자동 생성한 검토 초안입니다. 게시, 배포, 실제 기기 실행은 수행하지 않았습니다.',
    '',
    '아래 실행 판정은 기존 모의 이력에서 읽었습니다. 새 YAML은 별도 승인이 필요합니다.',
    '',
    ...artifacts.flatMap((a) => [
      '## ' + a.name + ' · ' + a.skill,
      '',
      a.purpose,
      '',
      '입력 · ' + a.input,
      '',
      '```' + (a.skill === 'qa-scenario' ? 'yaml' : 'text'),
      a.output,
      '```',
      '',
      '검토 · ' + a.review,
      '',
    ]),
  ].join('\n')
}
