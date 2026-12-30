import SwiftUI
import ChatUI
import ChatLayout

@main
struct ChatLabApp: App {
    var body: some Scene {
        WindowGroup {
            ChatLabView(title: "주말 라이딩", messages: [
                Message(.group, "토요일 아침에 비가 그친대요."),
                Message(.me, "그럼 강변으로 달릴까요?"),
                Message(.group, "좋아요! 어디서 만날까요?"),
                Message(.me, "아홉 시에 자전거 대여소 앞에서 봐요.")
            ])
        }
    }
}
