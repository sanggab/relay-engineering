// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "ChatKit",
    platforms: [.iOS(.v15), .macOS(.v13)],
    products: [
        .library(name: "ChatLayout", targets: ["ChatLayout"]),
        .library(name: "ChatUI", targets: ["ChatUI"])
    ],
    targets: [
        .target(name: "ChatLayout"),
        .target(name: "ChatUI", dependencies: ["ChatLayout"]),
        .testTarget(name: "ChatLayoutTests", dependencies: ["ChatLayout"])
    ]
)
