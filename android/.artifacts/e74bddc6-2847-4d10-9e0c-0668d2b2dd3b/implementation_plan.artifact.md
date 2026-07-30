# Implementation Plan - Persistent Background Service & Widget Animation

The goal is to keep the `LumiPlayerService` running after the app is removed from the recent tasks list and ensure the widget animations (like "sleep" or "sit") continue to play even when music is paused.

## User Review Required

> [!IMPORTANT]
> By keeping the service running after the app is swiped away, the notification will persist. This is standard for music players, but ensures the widget stays "alive".

## Proposed Changes

### Media Service
#### [MODIFY] [LumiPlayerService.kt](file:///D:/lumi-android/android/app/src/main/java/com/lumi/app/LumiPlayerService.kt)
- **Persistent Service**: Remove the logic in `onTaskRemoved` that stops the player and service. This allows the background process to stay alive.
- **Continuous Widget Animation**:
    - Modify `widgetAnimationRunnable` to run unconditionally (every 1000ms).
    - Remove the logic in `onIsPlayingChanged` that starts/stops the animation runnable based on playback state.
    - Start the `widgetAnimationRunnable` in `onCreate`.

## Verification Plan

### Automated Tests
- Run `gradlew app:assembleDebug` to verify no compilation errors.

### Manual Verification
1. Open the app and start playback.
2. Swipe the app away from "Recent Apps".
3. **Verify**: The music continues to play (if active) and the notification stays visible.
4. Pause the music via the notification or widget.
5. **Verify**: The widget cat should transition to "sit" or "sleep" animation and continue cycling frames even though the app is closed.
6. Verify that the widget "Next/Prev/Play" buttons still work.
