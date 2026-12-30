#if os(iOS)
import ChatLayout
import SwiftUI
import UIKit

/// A non-interactive background view captures the viewport in its own window.
struct KeyboardProbe: UIViewRepresentable {
    var update: (CGFloat, Double) -> Void

    func makeUIView(context: Context) -> Probe {
        let probe = Probe()
        probe.update = update
        return probe
    }

    func updateUIView(_ probe: Probe, context: Context) {
        probe.update = update
    }

    final class Probe: UIView {
        var update: ((CGFloat, Double) -> Void)?
        private var keyboard: CGRect?
        private var lastHeight: CGFloat = 0

        override init(frame: CGRect) {
            super.init(frame: frame)
            isUserInteractionEnabled = false
            for name in [UIResponder.keyboardWillChangeFrameNotification, UIResponder.keyboardWillHideNotification] {
                NotificationCenter.default.addObserver(self, selector: #selector(handle), name: name, object: nil)
            }
        }

        required init?(coder: NSCoder) { nil }

        deinit { NotificationCenter.default.removeObserver(self) }

        @objc private func handle(_ note: Notification) {
            let info = note.userInfo
            keyboard = note.name == UIResponder.keyboardWillHideNotification
                ? nil : (info?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue)?.cgRectValue
            report(duration: info?[UIResponder.keyboardAnimationDurationUserInfoKey] as? Double ?? 0)
        }

        override func layoutSubviews() {
            super.layoutSubviews()
            report(duration: 0)
        }

        private func report(duration: Double) {
            guard let window else { return }
            let overlap = keyboard.map { frame in
                let local = convert(frame, from: window.screen.coordinateSpace)
                return KeyboardLayout.overlap(viewport: bounds, keyboard: local)
            } ?? 0
            guard lastHeight != overlap else { return }
            lastHeight = overlap
            DispatchQueue.main.async { [weak self] in
                guard let self, self.lastHeight == overlap else { return }
                self.update?(overlap, duration)
            }
        }
    }
}
#endif
