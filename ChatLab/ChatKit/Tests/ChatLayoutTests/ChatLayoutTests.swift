import CoreGraphics
import XCTest
import ChatLayout

final class ChatLayoutTests: XCTestCase {
    // Sample coordinates represent the app bounds minus a bottom safe area.
    private let viewport = CGRect(x: 0, y: 50, width: 390, height: 760)

    func testDockedOverlapExcludesBottomSafeArea() {
        let keyboard = CGRect(x: 0, y: 530, width: 390, height: 314)
        XCTAssertEqual(KeyboardLayout.overlap(viewport: viewport, keyboard: keyboard), 280)
    }

    func testHiddenAndFloatingFramesReserveNothing() {
        for frame in [
            CGRect(x: 0, y: 844, width: 390, height: 314),
            CGRect(x: 20, y: 300, width: 200, height: 120),
            CGRect(x: 400, y: 530, width: 390, height: 314),
            .zero
        ] {
            XCTAssertEqual(KeyboardLayout.overlap(viewport: viewport, keyboard: frame), 0)
        }
    }

    func testShowResizeHideUsesCurrentOverlapWithoutAccumulation() {
        let heights: [CGFloat] = [0, 226, 280, 226, 0]
        XCTAssertEqual(heights.map { Placement.spacer.reservedHeight(overlap: $0, available: 560) }, heights)
        XCTAssertEqual(heights.map { Placement.fixed.reservedHeight(overlap: $0, available: 560) }, [0, 0, 0, 0, 0])
    }

    func testSpacerBounds() {
        XCTAssertEqual(Placement.spacer.reservedHeight(overlap: -10, available: 280), 0)
        XCTAssertEqual(Placement.spacer.reservedHeight(overlap: 300, available: 190), 190)
    }

    func testSendingDropsWhitespaceAndAssignsStableIdentityToRepeatedText() {
        var chat = Conversation(messages: [])
        chat.send("  \n ")
        XCTAssertTrue(chat.messages.isEmpty)
        chat.send(" hello ")
        let first = chat.messages[0].id
        chat.send("hello")
        XCTAssertEqual(chat.messages.map(\.text), ["hello", "hello"])
        XCTAssertEqual(chat.messages[0].id, first)
        XCTAssertNotEqual(chat.messages[1].id, first)
    }
}
