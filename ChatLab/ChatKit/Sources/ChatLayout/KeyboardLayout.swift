import CoreGraphics
import Foundation

public enum Placement: Sendable {
    case fixed
    case spacer

    /// Keep the SwiftUI spacer out of the keyboard's own safe-area adjustment.
    public func reservedHeight(overlap: CGFloat, available: CGFloat) -> CGFloat {
        guard self == .spacer else { return 0 }
        return max(0, min(overlap, available))
    }
}

public enum KeyboardLayout {
    /// Both rectangles must be in the same coordinate space. The viewport
    /// already ends above the home indicator. Floating keyboards are excluded.
    public static func overlap(viewport: CGRect, keyboard: CGRect) -> CGFloat {
        guard keyboard.maxY >= viewport.maxY, viewport.intersects(keyboard) else { return 0 }
        return viewport.intersection(keyboard).height
    }
}

public struct Message: Identifiable, Equatable, Sendable {
    public enum Author: Sendable { case me, group }
    public let id: UUID
    public let author: Author
    public let text: String

    public init(_ author: Author, _ text: String) {
        self.id = UUID()
        self.author = author
        self.text = text
    }
}

public struct Conversation: Sendable {
    public private(set) var messages: [Message]

    public init(messages: [Message]) {
        self.messages = messages
    }

    public mutating func send(_ draft: String) {
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        messages.append(Message(.me, text))
    }
}
