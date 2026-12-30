import before from './captures/Fixed.png'
import after from './captures/Spacer.png'
import live from './captures/System.png'
import { useState } from 'react'
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Bike,
  Check,
  ChevronLeft,
  Keyboard,
  MessageCircle,
  Plus,
  Wifi,
} from 'lucide-react'
import { href, Next, type ViewProps } from './shared'

const messages = [
  '토요일 아침에 비가 그친대요.',
  '그럼 강변으로 달릴까요?',
  '좋아요! 어디서 만날까요?',
  '아홉 시에 대여소 앞에서 봐요.',
]
function Phone({ fixed, height }: { fixed: boolean; height: number }) {
  const covered = height > 0 && !fixed
  return (
    <figure className="chat-compare">
      <figcaption>
        <span>{fixed ? 'B' : 'A'}</span>
        {fixed ? 'Spacer 적용' : '고정 배치'}
      </figcaption>
      <div className={'chat-phone' + (fixed ? ' adaptive' : '')} aria-hidden="true">
        <div className="phone-status">
          9:41 <Wifi size={14} />
        </div>
        <div className="chat-room">
          <ChevronLeft size={17} />
          <Bike size={19} /> 주말 라이딩
        </div>
        <div className="chat-viewport">
          <div className="chat-stack" style={{ bottom: fixed ? height : 0 }}>
            {messages.map((m, i) => (
              <div className={'bubble ' + (i % 2 ? 'mine' : '')} key={m}>
                {m}
              </div>
            ))}
            <div className="composer">
              <Plus size={16} />{' '}
              <span>
                메시지 입력 <ArrowUp size={15} />
              </span>
            </div>
          </div>
          <div className="soft-keys" style={{ height }}>
            {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row) => (
              <div key={row}>
                {Array.from(row, (k) => (
                  <i key={k}>{k}</i>
                ))}
              </div>
            ))}
            <div>
              <i>123</i>
              <i>space</i>
              <i>↵</i>
            </div>
          </div>
        </div>
      </div>
      <div className={'chat-assessment ' + (covered ? 'bad' : '')}>
        {covered ? '입력창이 가려짐' : height ? '입력창과 마지막 대화 표시' : '입력창이 하단에 위치'}
      </div>
    </figure>
  )
}

function Compare() {
  const [height, set] = useState(135)
  return (
    <div className="chat-lab">
      <div className="chat-controls">
        <small>04 &nbsp; / &nbsp; INTERACTIVE DEMO</small>
        <h2>
          키보드가 차지할 공간을
          <br />
          레이아웃에 남겼습니다.
        </h2>
        <p>
          키보드가 올라오면 겹치는 높이만큼 입력창 아래의 Spacer를 키웁니다. 입력창이 위로 올라가고 대화
          영역이 줄어듭니다. 키보드를 닫으면 여백이 0으로 돌아갑니다.
        </p>
        <div className="chat-buttons">
          <button className="btn primary" onClick={() => set(height ? 0 : 135)}>
            <Keyboard size={19} />
            키보드 {height ? '숨기기' : '표시하기'}
          </button>
          <button
            className="btn"
            aria-pressed={height === 170}
            onClick={() => set(height === 170 ? 135 : 170)}
          >
            높은 키보드
          </button>
        </div>
        <div className="reserve" role="status">
          <span>하단 여백 · 웹 모형</span>
          <b>A &nbsp;0 px</b>
          <b>B &nbsp;{height} px</b>
        </div>
        <p className="caption">
          두 화면에 같은 조건을 적용한 웹 모형입니다. A는 자동 회피를 의도적으로 껐습니다. iOS 15의 기본
          동작이나 실측 영상을 나타내지 않습니다.
        </p>
      </div>
      <div className="chat-pair">
        <Phone height={height} fixed={false} />
        <Phone height={height} fixed />
      </div>
    </div>
  )
}

const layers = [
  ['APP', 'ChatLab', '가상의 채팅방과 초기 메시지를 주입합니다.'],
  ['SWIFT PACKAGE', 'ChatUI', '키보드 프레임을 읽고 메시지와 입력창, Spacer를 배치합니다.'],
  ['SWIFT PACKAGE', 'ChatLayout', '화면과 키보드의 겹침을 계산합니다. UI 없이 경계값을 검사합니다.'],
]
function Modules() {
  return (
    <section className="modules">
      <div className="overline">06 &nbsp; / &nbsp; Modular Architecture</div>
      <h2>키보드 계산만 따로 테스트할 수 있을까?</h2>
      <p>
        공개된{' '}
        <a className="link" href="https://toss.tech/article/slash23-iOS" target="_blank" rel="noreferrer">
          iOS 모듈 설계 사례 <ArrowUpRight size={14} />
        </a>
        에서 책임별 분리와 단방향 의존 원칙을 참고했습니다. 이 예제에서는 두 라이브러리를 하나의 로컬 Swift
        Package인 ChatKit으로 묶었습니다.
      </p>
      <div className="module-map" aria-label="모듈 의존 관계">
        {layers.map(([role, name, body], i) => (
          <div key={name}>
            <small>{role}</small>
            <h3>{name}</h3>
            <p>{body}</p>
            {i < 2 && <ArrowRight size={21} />}
          </div>
        ))}
      </div>
      <p>
        앱은 메시지 모델을 쓰기 위해 ChatLayout에도 직접 의존합니다. 다른 앱은 채팅 화면 전체를 가져오거나
        공간 계산 모듈만 선택할 수 있습니다. 패키지의 단위 테스트는 실제 키보드 애니메이션까지 확인하지
        않습니다.
      </p>
    </section>
  )
}
export function IOSCase({ s }: ViewProps) {
  return (
    <article className="ios-case">
      <div className="intro">
        <div className="overline">iOS Case Study &nbsp; / &nbsp; SwiftUI</div>
        <h1>키보드가 열려도 마지막 대화가 보이도록</h1>
        <p>
          글로벌 앱을 새로 만들면서 팀장에게 SwiftUI 도입을 제안하고 직접 적용했습니다. 첫 난관은 키보드와
          함께 움직여야 하는 채팅 화면이었습니다.
        </p>
      </div>
      <div className="career">
        <span>iOS 개발 경험</span>
        {[
          '데이팅 앱 운영·유지보수',
          '다른 모바일 앱 iOS 개발',
          '글로벌 앱 신규 개발 · 서비스 종료',
          '칼로리·식단 분석 앱 개발 및 운영 중',
        ].map((item) => (
          <b key={item}>{item}</b>
        ))}
      </div>
      <div className="decision-path">
        <section>
          <small>01 &nbsp; / &nbsp; UIKit</small>
          <h2>익숙한 개발 환경</h2>
          <p>
            신규 앱도 UIKit으로 개발을 시작했습니다. 키보드 프레임과 애니메이션에 맞춰 제약을 조정하고, 스크롤
            뷰의 위치를 직접 바꾸는 방식이 익숙했습니다.
          </p>
        </section>
        <section>
          <small>02 &nbsp; / &nbsp; 제안과 선택</small>
          <h2>상태로 화면을 표현하기</h2>
          <p>
            입력 중인지, 메시지가 추가됐는지에 따라 화면이 달라집니다. 이 상태와 화면의 관계를 한곳에 선언하면
            여러 이벤트에서 같은 뷰를 갱신하는 부담이 줄겠다고 판단했습니다.
          </p>
        </section>
        <section>
          <small>03 &nbsp; / &nbsp; iOS 15</small>
          <h2>ID 이동만으로는 부족했습니다.</h2>
          <p>
            특정 메시지로 이동할 수는 있었지만 임의의 Y 위치를 직접 지정하기 어려웠습니다. 키보드의 움직임을
            UIKit에서 쓰던 애니메이션과 똑같이 맞추기도 까다로웠습니다.
          </p>
        </section>
      </div>
      <Compare />
      <div className="ios-notes">
        <div>
          <h3>예제에서 보완한 부분</h3>
          <p>
            짧은 대화는 아래에 맞추고 긴 대화는 마지막 메시지 뒤에 둔 앵커 ID로 이동합니다. 이 방식은 이전
            메시지를 읽던 사용자의 위치까지 보존하지 않습니다. 읽던 위치를 지켜야 하는 제품이라면 하단에 있을
            때만 자동 이동하도록 정책을 나누겠습니다.
          </p>
        </div>
        <div>
          <h3>한 번만 반영하는 여백</h3>
          <p>
            모의 높이와 실제 키보드를 동시에 더하면 입력창이 두 번 올라갑니다. 예제에서는 하단 고정 키보드를
            대상으로 자동 회피를 끄고 본문 영역과 겹치는 값만 반영합니다. UIKit과 완전히 같은 프레임별
            타이밍은 보장하지 않습니다.
          </p>
        </div>
      </div>
      <section className="panel capture-panel">
        <div className="overline">ChatLab &nbsp; / &nbsp; Simulator</div>
        <h2>테스트가 놓친 마지막 말풍선</h2>
        <p>
          처음엔 메시지가 존재하는지만 확인해 테스트가 통과했습니다. 시뮬레이터 캡처에서는 마지막 말풍선
          아래가 잘렸습니다. 검사에 터치 가능 여부와 입력창까지의 간격을 추가하자 전송 직후에도 같은 문제가
          드러났습니다.
        </p>
        <p>
          예제에서 목록의 실제 높이와 메시지 개수를 관찰하고, iOS 17부터는 하단 기준점도 지정했습니다. 다시
          실행해 마지막 말풍선과 입력창이 모두 보이는지 확인했습니다.
        </p>
        <div className="capture-grid">
          {[
            ['고정 배치 · 모의 패널', before, '입력창이 패널 밑에 가려진 모습'],
            ['Spacer 적용 · 모의 패널', after, '입력창과 마지막 메시지가 패널 위에 나타난 모습'],
            ['Spacer 적용 · 시스템 키보드', live, '시뮬레이터의 한글 키보드 위 입력창과 마지막 메시지'],
          ].map(([title, src, alt]) => (
            <figure key={title}>
              <figcaption>{title}</figcaption>
              <img src={src} alt={alt} />
            </figure>
          ))}
        </div>
        <p className="caption">
          직접 빌드한 가상 채팅 앱의 XCUITest 캡처 · iPhone 17 시뮬레이터, iOS 27.2 · 물리 기기와 iOS 15는
          미검증
        </p>
      </section>
      <section className="api-eras">
        <div className="overline">05 &nbsp; / &nbsp; SwiftUI API</div>
        <h2>지금 다시 구현한다면</h2>
        <div className="api-row">
          <b>iOS 15 당시</b>
          <code>ScrollViewReader</code>
          <p>알고 있는 하위 뷰의 ID와 anchor로 이동합니다. 예제는 이 방식과 Spacer를 결합합니다.</p>
        </div>
        <div className="api-row">
          <b>iOS 17부터</b>
          <code>scrollPosition(id:)</code>
          <p>
            현재 항목의 ID를 상태와 연결할 수 있습니다. 예제는 하단 정렬을 위해 defaultScrollAnchor(.bottom)도
            사용합니다.
          </p>
        </div>
        <div className="api-row">
          <b>iOS 18부터</b>
          <code>
            ScrollPosition.scrollTo(y:)
            <br />
            onScrollGeometryChange
          </code>
          <p>
            목표 Y를 지정하고 실제 오프셋 변화를 관찰할 수 있습니다. 키보드와의 겹침, 사용자의 읽기 위치는
            별도로 판단합니다.
          </p>
        </div>
        <div className="actions">
          <a
            className="link"
            href="https://developer.apple.com/documentation/swiftui/scrollviewreader"
            rel="noreferrer"
            target="_blank"
          >
            ScrollViewReader <ArrowUpRight size={14} />
          </a>
          <a
            className="link"
            href="https://developer.apple.com/documentation/swiftui/scrollposition"
            rel="noreferrer"
            target="_blank"
          >
            ScrollPosition <ArrowUpRight size={14} />
          </a>
          <a
            className="link"
            href="https://developer.apple.com/videos/play/wwdc2024/10144/"
            rel="noreferrer"
            target="_blank"
          >
            WWDC24 <ArrowUpRight size={14} />
          </a>
        </div>
      </section>
      <Modules />
      <div className="chat-source panel">
        <MessageCircle />
        <h2>SwiftUI에서 직접 비교하기</h2>
        <p>
          별도 제공한 <code>ChatLab/ChatLab.xcodeproj</code>에서 ChatLab을 실행하고 ‘고정 배치’와 ‘Spacer
          적용’을 번갈아 선택하세요. 모의 키보드로 같은 조건을 만든 뒤 패널을 닫고 입력창을 눌러 시스템
          키보드로도 비교할 수 있습니다.
        </p>
        <p className="caption">
          <Check size={15} /> 최소 배포 대상 iOS 15.0 · Xcode 27.2 · Swift 6.4.2 · 패키지 테스트 5개와 iOS
          27.2 시뮬레이터 UI 테스트 2개 통과
        </p>
      </div>
      <div className="between onward">
        <a href={href(s.ticket, 'case')} className="link">
          플랫폼을 만든 배경 <ArrowRight size={15} />
        </a>
        <Next t={s.ticket} page="agent">
          AI 워크플로 사례 보기
        </Next>
      </div>
    </article>
  )
}
