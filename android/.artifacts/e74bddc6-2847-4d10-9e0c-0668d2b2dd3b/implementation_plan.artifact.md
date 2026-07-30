# Implementation Plan - Cloud Playback Stability & Network Diagnostics

This plan addresses the issue where cloud songs fail to load when skipping from the widget and adds a network health indicator for Drive playlists.

## User Review Required

> [!IMPORTANT]
> I will be adding a **Network Health** indicator to the top of the app. This will help you identify if Google Drive connectivity is lost while you're walking outside or on a weak data connection.
>
> For the playback failure, I will implement a **Retry & Robust HTTP** logic. If a cloud song fails to load (the "0:00" issue), the player will automatically attempt to reconnect.

## Proposed Changes

### Media Service (Android)

#### [MODIFY] [LumiPlayerService.kt](file:///D:/lumi-android/android/app/src/main/java/com/lumi/app/LumiPlayerService.kt)
- **Robust HTTP Factory**: Configure `DefaultHttpDataSource` with a 15-second connect timeout and 30-second read timeout. This ensures the player is more patient with mobile data.
- **Error Handing & Retry**:
    - Implement a `retryCount` mechanism in `onPlayerError`. If a remote song fails, the player will wait 2 seconds and try again (up to 3 times).
    - Add `playbackState` (Idle, Buffering, Ready, Ended) to the broadcast status so the UI can show a "Connecting..." state instead of "0:00".
- **Wake Lock**: Explicitly ensure `WifiLock` is held for remote URIs if Wi-Fi is available.

### Capacitor Plugin (Android)

#### [MODIFY] [LumiAudioPlugin.kt](file:///D:/lumi-android/android/app/src/main/java/com/lumi/app/LumiAudioPlugin.kt)
- **New Method: `checkConnectivity`**: Pings the Google Drive API to verify if the key/token is valid and the network is reachable.
- Update the status broadcast to include the new playback state fields.

### User Interface (TypeScript)

#### [MODIFY] [HomeView.tsx](file:///D:/lumi-android/src/views/HomeView.tsx) & [PlaylistView.tsx](file:///D:/lumi-android/src/views/PlaylistView.tsx)
- Add a small "Cloud Status" indicator in the header.
- Green = Connected, Yellow = Reconnecting/Weak, Red = Offline.

#### [MODIFY] [usePlayback.ts](file:///D:/lumi-android/src/hooks/usePlayback.ts)
- Update state to handle `playbackState` and `error` from the native layer.
- Ensure the UI shows a loading spinner or "Buffering" text when the player is fetching cloud data.

## Verification Plan

### Automated Tests
- Build with `gradlew app:assembleDebug`.

### Manual Verification
1.  **Skip Test**: Play a cloud playlist, go to home screen, and tap "Next" on the widget repeatedly. Verify the song eventually loads and plays without getting stuck at 0:00.
2.  **Network Toggle**: Start playing, turn off Wi-Fi/Data. Verify the UI shows a "Disconnected" or "Retrying" status. Turn it back on and verify playback resumes.
3.  **UI Check**: Verify the new status pill appears in the Drive sections.

---

**Do you approve of this stability and diagnostic plan?**
