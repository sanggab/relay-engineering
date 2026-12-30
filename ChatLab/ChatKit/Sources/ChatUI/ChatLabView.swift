#if os(iOS)
import ChatLayout
import SwiftUI

enum Palette {
    static let ink = Color(red: 0.07, green: 0.16, blue: 0.17)
    static let teal = Color(red: 0, green: 0.48, blue: 0.41)
    static let tint = Color(red: 0.88, green: 0.95, blue: 0.93)
    static let paper = Color(red: 0.97, green: 0.97, blue: 0.95)
    static let secondary = Color(red: 0.32, green: 0.39, blue: 0.39)
}

public struct ChatLabView: View {
    private let title: String
    private let history: [Message]
    @State private var chat: Conversation
    @State private var showHistory = false
    @State private var draft = ""
    @State private var placement = Placement.fixed
    @State private var preview = false
    @State private var keyboardHeight: CGFloat = 0
    @FocusState private var focused: Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    public init(title: String, messages: [Message]) {
        self.title = title
        self._chat = State(initialValue: Conversation(messages: messages))
        history = (1...12).map { lap in
            Message(lap.isMultiple(of: 2) ? .me : .group, "연습 \(lap)회차 · 강변 코스 완주!")
        }
    }

    public var body: some View {
        VStack(spacing: 0) {
            header
            GeometryReader { area in
                let sample = min(226, area.size.height * 0.55)
                let overlap = preview ? sample : keyboardHeight
                let reserved = placement.reservedHeight(overlap: overlap, available: area.size.height)
                ZStack(alignment: .bottom) {
                    VStack(spacing: 0) {
                        readout(reserved: reserved, overlap: overlap)
                        ThreadView(messages: (showHistory ? history : []) + chat.messages)
                        composer
                        Spacer(minLength: 0)
                            .frame(height: reserved)
                    }
                    if preview {
                        PreviewKeyboard(height: sample)
                            .transition(.move(edge: .bottom))
                    }
                }
                .frame(width: area.size.width, height: area.size.height)
            }
        }
        .background(KeyboardProbe { height, duration in
            withAnimation(reduceMotion ? nil : .easeInOut(duration: duration)) {
                keyboardHeight = height
            }
        })
        .background(Palette.paper.ignoresSafeArea())
        .ignoresSafeArea(.keyboard, edges: .bottom)
        .preferredColorScheme(.light)
        .onChange(of: focused) { active in
            if active { preview = false }
        }
    }

    private var motion: Animation? { reduceMotion ? nil : .easeInOut(duration: 0.23) }

    private var header: some View {
        VStack(spacing: 12) {
            HStack(spacing: 12) {
                Image(systemName: "bicycle")
                    .font(.title3.weight(.medium))
                    .foregroundColor(.white)
                    .frame(width: 44, height: 44)
                    .background(Palette.teal, in: Circle())
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 3) {
                    Text("CHAT LAB").font(.caption2.bold()).tracking(1.8).foregroundColor(Palette.teal)
                    Text(title).font(.headline).foregroundColor(Palette.ink)
                }
                .accessibilityAddTraits(.isHeader)
                Spacer()
                Button {
                    showHistory.toggle()
                } label: {
                    Label(showHistory ? "짧은 대화" : "긴 대화", systemImage: "text.alignleft")
                        .font(.subheadline.weight(.medium))
                        .frame(minHeight: 44)
                        .foregroundColor(Palette.teal)
                }
                .accessibilityIdentifier("chat.history")
            }
            HStack(spacing: 4) {
                modeButton(.fixed, title: "고정 배치", id: "chat.fixed")
                modeButton(.spacer, title: "Spacer 적용", id: "chat.spacer")
            }
            .padding(4)
            .background(Palette.paper, in: RoundedRectangle(cornerRadius: 15))
        }
        .padding(.horizontal, 18)
        .padding(.top, 10)
        .padding(.bottom, 12)
        .background(Color.white.ignoresSafeArea(edges: .top))
    }

    private func modeButton(_ mode: Placement, title: String, id: String) -> some View {
        let selected = mode == placement
        return Button {
            withAnimation(motion) { placement = mode }
        } label: {
            Text(title)
                .font(.subheadline.weight(.semibold))
                .frame(maxWidth: .infinity, minHeight: 44)
                .foregroundColor(selected ? .white : Palette.secondary)
                .background(selected ? Palette.ink : .clear, in: RoundedRectangle(cornerRadius: 12))
        }
        .accessibilityIdentifier(id)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func readout(reserved: CGFloat, overlap: CGFloat) -> some View {
        let active = preview || focused || keyboardHeight > 0
        let covered = overlap > 0 && placement == .fixed
        return HStack {
            Button {
                withAnimation(motion) {
                    focused = false
                    preview = !active
                }
            } label: {
                Label(active ? "키보드 닫기" : "모의 키보드 열기", systemImage: active ? "keyboard.chevron.compact.down" : "keyboard")
                    .font(.subheadline.weight(.medium))
                    .foregroundColor(Palette.teal)
                    .frame(minHeight: 44)
            }
            .accessibilityIdentifier("chat.keyboard")
            Spacer()
            Text(covered ? "입력창 가림 · 0 pt" : "하단 여백 \(Int(reserved.rounded())) pt")
                .font(.caption.weight(.semibold).monospacedDigit())
                .foregroundColor(covered ? Color(red: 0.65, green: 0.22, blue: 0.01) : Palette.ink)
                .accessibilityIdentifier("chat.space")
        }
        .padding(.horizontal, 18)
        .padding(.vertical, 2)
        .background(Palette.tint)
    }

    private var composer: some View {
        HStack(spacing: 12) {
            TextField("메시지 입력", text: $draft)
                .focused($focused)
                .submitLabel(.send)
                .onSubmit(send)
                .accessibilityIdentifier("chat.input")
                .padding(.horizontal, 16)
                .frame(minHeight: 46)
                .background(Palette.paper, in: Capsule())
            Button(action: send) {
                Image(systemName: "arrow.up")
                    .font(.headline)
                    .foregroundColor(.white)
                    .frame(width: 44, height: 44)
                    .background(Palette.teal, in: Circle())
            }
            .disabled(draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            .accessibilityLabel("대화에 추가")
            .accessibilityHint("이 기기의 예제 대화에만 추가합니다.")
            .accessibilityIdentifier("chat.send")
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
        .background(Color.white.ignoresSafeArea(edges: .bottom))
    }

    private func send() {
        chat.send(draft)
        draft = ""
    }
}
#endif
