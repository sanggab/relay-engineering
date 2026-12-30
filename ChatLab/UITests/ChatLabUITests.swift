import XCTest

final class ChatLabUITests: XCTestCase {
    private let app = XCUIApplication()

    override func setUpWithError() throws {
        continueAfterFailure = false
        app.launch()
    }

    private func capture(_ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    private func waitFor(_ message: String, _ condition: @escaping () -> Bool) {
        let predicate = NSPredicate { _, _ in condition() }
        let check = XCTNSPredicateExpectation(predicate: predicate, object: nil)
        XCTAssertEqual(XCTWaiter.wait(for: [check], timeout: 12), .completed, message)
    }

    private func assertVisibleAboveComposer(_ text: String) {
        let bubble = app.staticTexts["나, " + text]
        let input = app.textFields["chat.input"]
        waitFor("Last bubble must clear the composer's top padding") {
            bubble.exists && bubble.isHittable && bubble.frame.maxY <= input.frame.minY - 26
        }
    }

    func testPreviewCoversFixedInputThenSpacerRestoresIt() {
        let input = app.textFields["chat.input"]
        let keyboard = app.buttons["chat.keyboard"]
        let preview = app.descendants(matching: .any)["chat.preview"]
        XCTAssertTrue(input.waitForExistence(timeout: 10))
        let initialY = input.frame.midY
        capture("Initial")
        keyboard.tap()
        waitFor("Fixed composer should be under the mock panel") {
            preview.exists && input.frame.midY > preview.frame.minY
        }
        capture("Fixed")
        app.buttons["chat.spacer"].tap()
        waitFor("Spacer should lift the composer above the panel") {
            input.frame.maxY <= preview.frame.minY
        }
        capture("Spacer")
        app.buttons["chat.history"].tap()
        assertVisibleAboveComposer("아홉 시에 자전거 대여소 앞에서 봐요.")
        keyboard.tap()
        waitFor("Closing restores the original input position") {
            !preview.exists && abs(input.frame.midY - initialY) < 1
        }
    }

    func testSoftwareKeyboardAndLocalMessage() throws {
        app.buttons["chat.spacer"].tap()
        let input = app.textFields["chat.input"]
        let initialY = input.frame.midY
        input.tap()
        let keyboard = app.keyboards.firstMatch
        try XCTSkipUnless(keyboard.waitForExistence(timeout: 10), "Software keyboard unavailable")
        waitFor("Composer above system keyboard") {
            input.frame.maxY <= keyboard.frame.minY && input.frame.midY < initialY - 80
        }
        assertVisibleAboveComposer("아홉 시에 자전거 대여소 앞에서 봐요.")
        capture("System")
        input.typeText("ok")
        app.buttons["chat.send"].tap()
        assertVisibleAboveComposer("ok")
        capture("Sent")
        app.buttons["chat.keyboard"].tap()
        waitFor("Keyboard hidden and composer restored") {
            !keyboard.exists && abs(input.frame.midY - initialY) < 1
        }
    }
}
