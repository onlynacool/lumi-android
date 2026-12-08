# Implementation Plan - New Horizontal Widget (with Fade Blend)

The goal is to create a 4x1/4x2 horizontal widget alongside the existing square widget. It will feature an 80/20 split with a seamless gradient fade from the black control section into the cat animation.

## Proposed Changes

### 1. New Widget Layout
#### [NEW] [lumi_horizontal_widget.xml](file:///D:/lumi-android/android/app/src/main/res/layout/lumi_horizontal_widget.xml)
- **Root**: `FrameLayout` with the standard white border background.
- **Background Layer**:
    - Place the `cat_gif` `ImageView` on the far right (width 25-30% to allow for the blend overlap).
- **Foreground Overlay (The Fade)**:
    - Add a `View` that covers the left side and extends over the image, using a `shape` drawable with a gradient (solid black on the left, fading to transparent on the right).
- **Control Layer**:
    - A `LinearLayout` occupying the left 80%, containing the Song Title, Artist, and the 5 buttons (Shuffle, Prev, Play/Pause, Next, Repeat).
    - Ensure `android:elevation` is removed from all buttons to prevent `RemoteViews` crashes.

### 2. Gradient Resource
#### [NEW] [widget_fade_overlay.xml](file:///D:/lumi-android/android/app/src/main/res/drawable/widget_fade_overlay.xml)
- A `<shape>` drawable containing a `<gradient>` from `#FF1A1C2E` (or solid black) to `#001A1C2E` (transparent) to create the seamless blend.

### 3. New Widget Configuration
#### [NEW] [lumi_horizontal_widget_info.xml](file:///D:/lumi-android/android/app/src/main/res/xml/lumi_horizontal_widget_info.xml)
- Set `targetCellWidth="4"`, `targetCellHeight="2"`, `minWidth="250dp"`, `minHeight="110dp"`.

### 4. New Widget Provider
#### [NEW] [LumiHorizontalWidgetProvider.kt](file:///D:/lumi-android/android/app/src/main/java/com/lumi/app/LumiHorizontalWidgetProvider.kt)
- Create a new class extending `AppWidgetProvider`.
- Clone the frame-by-frame animation logic.
- Hook up all 5 `PendingIntents`.
- **Dynamic Icons**: Programmatically update the Shuffle and Repeat icon resources (e.g., using standard Android drawables or toggling colors if possible in RemoteViews) based on `LumiPlayerService` state.

### 5. Manifest Registration
#### [MODIFY] [AndroidManifest.xml](file:///D:/lumi-android/android/app/src/main/AndroidManifest.xml)
- Register `<receiver android:name=".LumiHorizontalWidgetProvider">`.

## Verification Plan
1. Build with `gradlew app:assembleDebug`.
2. Place the new widget on the home screen.
3. Verify the black background seamlessly fades into the cat animation.
4. Verify all 5 buttons trigger their respective actions in the background service.