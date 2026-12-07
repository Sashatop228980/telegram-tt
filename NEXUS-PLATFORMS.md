# NEXUS cross-platform build

NEXUS currently reuses the Telegram Web A / MTProto client foundation in this repository. The same frontend is packaged for desktop with Tauri and is being enabled for Android and iOS with Tauri 2 mobile targets.

## Build targets

- Web: existing Vite web client.
- Windows, macOS, Linux: `npm run tauri:build`.
- Android: `npx tauri android init --ci`, then `npx tauri android build`.
- iOS: `npx tauri ios init --ci`, then `npx tauri ios build` (macOS + Xcode required).

## GitHub Actions

- `.github/workflows/build-novagram-desktop.yml` builds Windows, macOS and Linux installers.
- `.github/workflows/build-nexus-mobile.yml` builds an Android debug APK and an iOS Simulator app. Run it from Actions → Build NEXUS mobile apps → Run workflow.

Both workflows require repository Actions secrets `TELEGRAM_API_ID` and `TELEGRAM_API_HASH`. Do not put these credentials in frontend source code or commit them to the repository.

## Distribution limitations

The Android workflow produces a debug APK for device testing, not a Play Store-signed release. A production Android release needs an owner-controlled signing keystore and secure CI secrets.

The iOS workflow produces a Simulator build. Installing on a physical iPhone or publishing to TestFlight/App Store requires Apple signing certificates, provisioning profiles, and an Apple Developer account. Those credentials must be supplied by the app owner; they cannot be fabricated or safely embedded in source control.

## Feature scope

This packaging work does not claim that AyuGram's Android-only patches have been ported. Ghost Mode, message history, anti-delete and other client-specific features need separate implementation and testing against Telegram's API and each platform's privacy rules.
