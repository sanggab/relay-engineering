# ChatLab · 키보드가 올라와도 마지막 메시지까지 읽기

가상 자전거 모임의 채팅방에서 같은 대화를 두 가지 배치로 비교합니다. **모의 키보드 열기 → Spacer 적용 → 긴 대화 → 키보드 닫기** 순서로 누르면 입력창과 마지막 말풍선의 위치가 어떻게 바뀌는지 볼 수 있습니다. 실제 입력창도 사용할 수 있습니다. 모든 대화는 예제 앱의 메모리에만 남으며 서버에 전송하거나 저장하지 않습니다.

## 기술 판단

UIKit으로 개발하던 글로벌 앱에서 화면 상태와 그에 따른 UI를 한곳에서 관리하려고 팀장에게 SwiftUI 전환을 제안하고 적용했습니다. 채팅에서는 키보드와 입력창, 대화 목록이 동시에 움직여야 했습니다. 당시 iOS 15 환경에서 UIKit 키보드의 애니메이션을 그대로 옮기고 매 순간 스크롤 Y 좌표를 직접 조절하기 어려웠습니다. 그래서 좌표를 계속 보정하는 대신 키보드가 차지하는 공간을 Spacer로 확보했습니다.

이 코드는 그 판단을 설명하기 위해 새로 만든 비교 실험입니다. **고정 배치**는 문제가 눈에 보이도록 SwiftUI의 기본 키보드 회피를 끈 대조군입니다. 당시 앱의 내부 구현이나 특정 iOS 버그를 그대로 재현한다는 의미는 없습니다.

### 화면이 움직이는 과정

1. 두 모드 모두 컨테이너에서 키보드 안전 영역의 자동 변화를 끕니다. 키보드 높이가 자동 배치와 수동 여백에 중복 반영되는 일을 피합니다.
2. [KeyboardProbe](ChatKit/Sources/ChatUI/KeyboardProbe.swift)가 시스템 키보드의 최종 프레임을 현재 창 안의 뷰 좌표로 바꿉니다. [ChatLayout](ChatKit/Sources/ChatLayout/KeyboardLayout.swift)은 하단까지 닿는 프레임과 본문 영역이 겹치는 높이를 구합니다. 홈 인디케이터 영역은 본문 밖에 있어 한 번 더 빼지 않습니다. 모의 패널을 선택하면 기기 설정과 무관하게 같은 입력값을 공급합니다.
3. [ChatLabView](ChatKit/Sources/ChatUI/ChatLabView.swift)에서 **고정 배치**는 여백을 0으로 유지해 키보드가 입력창을 가립니다. **Spacer 적용**은 입력창 아래에 겹친 높이만큼 공간을 둡니다. 키보드가 사라지면 여백이 0으로 돌아갑니다. 시스템 알림의 전환 시간을 참고해 SwiftUI로 보간합니다. UIKit의 곡선과 프레임별 동기화는 보장하지 않습니다.
4. [ThreadView](ChatKit/Sources/ChatUI/ThreadView.swift)는 짧은 대화 위의 남은 공간을 유연한 Spacer로 채웁니다. 긴 대화에서는 메시지 개수나 표시 영역의 높이가 바뀔 때 하단 표식으로 스크롤합니다. 입력창을 가리지 않는 것과 마지막 말풍선까지 보이는 것은 별도 검증 조건입니다.

### 세대별 선택지

| 환경 | 설계에 미치는 영향 |
| --- | --- |
| iOS 15 | [ScrollViewReader](https://developer.apple.com/documentation/swiftui/scrollviewreader)로 이미 아는 하위 뷰 ID로 이동할 수 있습니다. 이 예제는 하단 표식 ID에 이 기능을 사용합니다. |
| iOS 17 이상 | 예제에서는 [defaultScrollAnchor(.bottom)](https://developer.apple.com/documentation/swiftui/view/defaultscrollanchor%28_%3A%29)으로 내용 크기가 달라질 때 하단을 기준으로 삼습니다. [scrollPosition(id:anchor:)](https://developer.apple.com/documentation/swiftui/view/scrollposition%28id%3Aanchor%3A%29)는 보이는 항목과 바인딩을 연결하므로 읽던 메시지를 기준으로 위치를 유지할 수 있습니다. |
| iOS 18 이상 | [ScrollPosition](https://developer.apple.com/documentation/swiftui/scrollposition)으로 지점·가장자리·ID에 이동하고 [onScrollGeometryChange](https://developer.apple.com/documentation/swiftui/view/onscrollgeometrychange%28for%3Aof%3Aaction%3A%29)로 스크롤 변화를 관찰할 수 있습니다. 과거 메시지를 읽는 동안에는 자동 이동을 억제하는 정책도 설계할 수 있습니다. |

예제는 이전 버전과의 비교를 위해 ID 이동을 유지합니다. 키보드 여백과 메시지 수가 바뀔 때 하단으로 이동하므로 과거 메시지를 읽던 위치를 보존하지 않습니다. iPad 부동 키보드, 외장 키보드 조합, 가로 화면, 실시간 수신 및 서버 페이징은 검증 범위 밖입니다.

## 모듈 구성

```text
ChatLab · iPhone 앱, 가상 대화 주입
  ├─ ChatUI · SwiftUI 화면, 키보드 프레임 수신, 포커스와 표시 상태
  │    └─ ChatLayout · 겹침 계산, 여백 정책, 메시지와 대화 모델
  └─ ChatLayout · 예제 메시지 구성
ChatLayoutTests ──▶ ChatLayout
ChatLabUITests ──▶ 실행 중인 ChatLab
```

[ChatKit](ChatKit/Package.swift)은 외부 의존성이 없는 로컬 Swift Package입니다. 화면과 무관한 계산 및 메시지 처리를 별도 라이브러리로 나눠 시뮬레이터를 켜지 않고도 검증합니다. 다른 iOS 앱에서 로컬 패키지를 추가하고 `ChatLayout`과 `ChatUI`를 선택하면 [앱 시작점](App/ChatLabApp.swift)처럼 제목과 초기 대화를 주입할 수 있습니다. UIKit은 키보드 신호와 좌표 변환을 담당하는 어댑터에만 사용합니다.

## 실행과 검증

- 앱과 패키지의 iOS 배포 대상은 **iOS 15.0 이상**이며 앱은 iPhone 세로 화면용입니다. UI 테스트 타깃은 사용한 XCTest 라이브러리에 맞춰 iOS 17.0 이상으로 설정했습니다. 패키지의 macOS 13 이상 지원은 계산과 모델 테스트에 한정됩니다.
- 재현 환경은 Apple Silicon, macOS 27.0.1, Xcode 27.2 (27B52), Swift 6.4.2, iOS Simulator SDK 27.2, iPhone 17 시뮬레이터 iOS 27.2 (24B8117)입니다. **iOS 15 런타임과 물리 기기에서는 실행하지 않았습니다.**
- 이 폴더에서 `open ChatLab.xcodeproj`로 열고 ChatLab 스킴과 iPhone 시뮬레이터를 선택한 뒤 실행합니다. 별도 패키지 설치와 계정이 필요 없습니다.

```sh
# 계산과 모델만 확인
swift test --package-path ChatKit

# 임시 시뮬레이터에서 패키지 테스트, 앱 빌드와 UI 테스트
./verify.sh

# 테스트 결과와 캡처를 로컬에서 확인하려면 사용
KEEP_RESULTS=1 ./verify.sh
```

[verify.sh](verify.sh)는 자신의 임시 시뮬레이터만 종료·삭제합니다. 다른 런타임을 선택하려면 `xcrun simctl list runtimes`와 `xcrun simctl list devicetypes`에서 설치된 식별자를 확인하고 `RUNTIME`, `DEVICE_TYPE`으로 넘깁니다. 결과 보존 시 마지막에 출력된 폴더의 `UI.xcresult`를 Xcode로 열 수 있습니다. 로컬 로그와 테스트 결과 묶음은 공유용 파일에서 제외합니다.

### 수동 점검표

| 조작 | 관찰할 결과 | 주요 접근성 ID |
| --- | --- | --- |
| 고정 배치에서 모의 키보드 열기 | 패널이 입력창을 가리고 여백은 0 pt | `chat.fixed`, `chat.keyboard`, `chat.preview` |
| 패널을 유지하고 Spacer 적용 | 입력창이 패널 위로 이동하고 여백 수치가 바뀜 | `chat.spacer`, `chat.space`, `chat.input` |
| 긴 대화로 전환 | 마지막 말풍선이 입력창 위에 보임 | `chat.history`, `chat.thread` |
| 키보드 닫기 | 입력창이 원래 위치로 돌아옴 | `chat.keyboard` |
| Spacer 적용 후 입력창에 짧은 글을 쓰고 위쪽 화살표 누르기 | 시스템 키보드 위 입력창에서 쓴 메시지가 대화에 추가됨 | `chat.input`, `chat.send` |

모의 키보드는 화면 높이에 따라 최대 226 pt인 비입력용 패널입니다. 시스템 키보드가 필요하면 모의 패널을 먼저 닫고 입력창을 누릅니다. 시뮬레이터가 하드웨어 키보드에 연결돼 있으면 소프트웨어 키보드를 켜고 다시 실행합니다. 시스템 키보드를 찾지 못하면 해당 테스트가 건너뛰기로 표시되므로 통과 건수와 함께 확인합니다.

### 예제 검증 기록

[새 시뮬레이터에서 실행한 로그 발췌](Verification.txt)에는 최종 실행의 테스트 이름과 결과만 추렸습니다. 소요 시간은 해당 실행의 출력이며 생산성이나 성능 지표로 사용하지 않습니다.

| 대상 | 실행 결과 | 확인한 내용 |
| --- | --- | --- |
| [ChatLayoutTests](ChatKit/Tests/ChatLayoutTests/ChatLayoutTests.swift) · macOS | XCTest 5건 통과 | 하단 겹침, 숨김·부동 프레임 제외, 연속 높이 변화, 여백 범위, 빈 메시지와 중복 본문 처리 |
| [ChatLabUITests](UITests/ChatLabUITests.swift) · iOS 27.2 시뮬레이터 | XCUITest 2건 통과, 건너뛰기 없음 | 모의 패널에서 고정 배치 가림·여백 적용·긴 대화·위치 복원, 시스템 키보드에서 마지막 말풍선·입력·추가·닫기 |
| 실기기와 iOS 15 | 미검증 | 배포 대상을 설정하고 현행 SDK로 컴파일한 범위까지 확인 |
| 제품 앱, 서버, 접근성 낭독 | 미검증 | 가상 대화 예제의 접근성 식별자와 화면 위치를 검사했습니다. VoiceOver 낭독은 따로 확인해야 합니다. |

초기 시뮬레이터 테스트는 입력창 위치와 메시지의 존재만 검사했습니다. 캡처를 확인하니 키보드가 올라온 뒤 마지막 말풍선의 아래쪽이 잘렸습니다. 이에 입력창 위에서 마지막 말풍선이 가려지지 않는지(`isHittable`)와 하단 간격까지 검사하도록 바꿨습니다. 강화한 테스트는 메시지 추가 뒤 스크롤이 따라오지 않는 경우도 잡았습니다. 목록 높이와 메시지 수가 바뀔 때 하단으로 이동하고, 지원하는 OS에서는 하단 기준점도 지정한 뒤 다시 실행해 두 조건을 확인했습니다.
