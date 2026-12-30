#!/bin/sh
# From a local checkout with Xcode and the matching simulator runtime installed.
set -eu
cd "$(dirname "$0")"
device_type="${DEVICE_TYPE:-com.apple.CoreSimulator.SimDeviceType.iPhone-17}"
runtime="${RUNTIME:-com.apple.CoreSimulator.SimRuntime.iOS-27-2}"
work="$(mktemp -d "${TMPDIR:-/tmp}/ChatLab.XXXXXXXX")"
device=""
cleanup() {
    if [ -n "$device" ]; then
        xcrun simctl shutdown "$device" >/dev/null 2>&1 || true
        xcrun simctl delete "$device" || true
    fi
    if [ "${KEEP_RESULTS:-0}" = 1 ]; then
        printf 'Local test outputs: %s\n' "$work"
    else
        rm -rf "$work"
    fi
}
trap cleanup EXIT
trap 'exit 1' INT TERM
xcodebuild -version
swift --version
swift test --package-path ChatKit --scratch-path "$work/SwiftPM"
device="$(xcrun simctl create "ChatLab-$$" "$device_type" "$runtime")"
xcrun simctl boot "$device"
xcrun simctl bootstatus "$device"
xcodebuild -project ChatLab.xcodeproj -scheme ChatLab \
    -destination "platform=iOS Simulator,id=$device" \
    -derivedDataPath "$work/DerivedData" -parallel-testing-enabled NO \
    -resultBundlePath "$work/UI.xcresult" test
