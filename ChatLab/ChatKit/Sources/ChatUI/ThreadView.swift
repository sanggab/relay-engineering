#if os(iOS)
import ChatLayout
import SwiftUI

struct ThreadView: View {
    let messages: [Message]

    var body: some View {
        GeometryReader { area in
            ScrollViewReader { proxy in
                ScrollView {
                    VStack(spacing: 12) {
                        Spacer(minLength: 0)
                        Text("오늘")
                            .font(.caption.weight(.medium))
                            .foregroundColor(Palette.secondary)
                        ForEach(messages) { message in
                            bubble(message)
                        }
                        Color.clear.frame(height: 2).id("bottom")
                    }
                    .padding(.horizontal, 18)
                    .frame(minHeight: area.size.height)
                }
                .anchorThreadToBottom()
                .accessibilityIdentifier("chat.thread")
                .onAppear { proxy.scrollTo("bottom", anchor: .bottom) }
                .onChange(of: messages.count) { _ in proxy.scrollTo("bottom", anchor: .bottom) }
                // The keyboard notification describes the end frame. SwiftUI can
                // resize the viewport over several layout passes after that.
                .onChange(of: area.size.height) { _ in
                    proxy.scrollTo("bottom", anchor: .bottom)
                }
            }
        }
    }

    private func bubble(_ message: Message) -> some View {
        let mine = message.author == .me
        return HStack(alignment: .bottom, spacing: 8) {
            if mine {
                Spacer(minLength: 32)
            } else {
                Image(systemName: "bicycle")
                    .font(.subheadline.weight(.medium))
                    .frame(width: 32, height: 32)
                    .foregroundColor(Palette.teal)
                    .background(Palette.tint, in: Circle())
                    .accessibilityHidden(true)
            }
            Text(message.text)
                .font(.body)
                .foregroundColor(mine ? .white : Palette.ink)
                .padding(.horizontal, 14)
                .padding(.vertical, 11)
                .background(mine ? Palette.teal : .white, in: RoundedRectangle(cornerRadius: 17))
                .accessibilityLabel((mine ? "나, " : "모임, ") + message.text)
            if !mine { Spacer(minLength: 24) }
        }
    }
}

private extension View {
    @ViewBuilder
    func anchorThreadToBottom() -> some View {
        if #available(iOS 17, *) {
            defaultScrollAnchor(.bottom)
        } else {
            self
        }
    }
}

struct PreviewKeyboard: View {
    let height: CGFloat

    var body: some View {
        VStack(spacing: 8) {
            Text("모의 키보드 · \(Int(height.rounded())) pt")
                .font(.footnote.weight(.semibold))
                .foregroundColor(Palette.secondary)
                .frame(minHeight: 28)
            VStack(spacing: 7) {
                ForEach([10, 9, 8, 3], id: \.self) { count in
                    HStack(spacing: 6) {
                        ForEach(0..<count, id: \.self) { index in
                            RoundedRectangle(cornerRadius: 6)
                                .fill(Color.white.opacity(0.86))
                                .frame(maxWidth: count == 3 && index != 1 ? 72 : .infinity)
                        }
                    }
                    .padding(.horizontal, count == 9 ? 15 : 0)
                }
            }
            .accessibilityHidden(true)
        }
        .padding(10)
        .frame(maxWidth: .infinity)
        .frame(height: height)
        .background(Color(red: 0.86, green: 0.89, blue: 0.89).ignoresSafeArea(edges: .bottom))
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("chat.preview")
    }
}
#endif
