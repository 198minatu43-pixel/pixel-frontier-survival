# SUSHLL DEV: Verdant Bastion — Android WebView Shell

This folder provides the native Android WebView shell required so that **Android App Info → Permissions → Microphone** appears and WebRTC / Web Audio microphone capture works inside an Android APK wrapper.

## Why This Is Needed
In Android, a pure web app cannot register `android.permission.RECORD_AUDIO` in an APK's `AndroidManifest.xml` by itself, nor grant `PermissionRequest.RESOURCE_AUDIO_CAPTURE` inside `WebChromeClient.onPermissionRequest`. Without both in the native Android wrapper:
- Android Settings shows **No Microphone Permission** for the installed app.
- `navigator.mediaDevices.getUserMedia({ audio: true })` is silently denied by WebView even if the web UI requests it.

## Included Files
1. `AndroidManifest.xml`: Declares `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`, `INTERNET`, and `ACCESS_NETWORK_STATE`.
2. `MainActivity.kt`:
   - Prompts the user at runtime for `Manifest.permission.RECORD_AUDIO` via `ActivityResultContracts.RequestPermission`.
   - Grants `PermissionRequest.RESOURCE_AUDIO_CAPTURE` inside `WebChromeClient.onPermissionRequest`.
   - Enables `mediaPlaybackRequiresUserGesture = false` so incoming teammate voice plays cleanly.
   - Exposes `window.AndroidVoiceBridge` (`getPermissionState()`, `requestMicPermission()`, `openAppSettings()`), which the web app's Voice tab calls directly.
3. `build.gradle.kts`: Minimal Android Gradle module dependencies (`androidx.activity`, `androidx.appcompat`, `androidx.core`).

## Integration Steps
1. Open your Android Studio project for the app wrapper and replace `AndroidManifest.xml`, `MainActivity.kt`, and dependencies in `app/build.gradle.kts`.
2. Update `gameUrl` in `MainActivity.kt` if using a custom production domain.
3. Rebuild and reinstall the APK on both Android devices.
4. Note: If testing directly in Chrome or installed Chrome PWA (without an APK wrapper), Chrome natively prompts for Microphone permission using `getUserMedia`.
