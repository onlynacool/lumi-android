# Implementation Plan - Fix Widget Animation and Size (Android 14)

The goal is to fix the GIF animation issues on Android 14 and resize the Lumi widget to fit a 3-column horizontal grid.

## User Review Required

> [!IMPORTANT]
> - **Widget Size**: I will reduce the `minWidth` to `180dp` (targets 3 columns) and `minHeight` to `220dp`.
> - **Animation Fix**: Since your device is Android 14, `RemoteViews` natively supports GIF animations. The issue likely stems from the "random" logic in my previous code which was only evaluated on update. I will simplify this to set the GIF once and let the system handle the loop.
> - **Layout Density**: I will optimize the layout for a 3-column width by reducing text sizes and button padding.

## Proposed Changes

### Android Native Resources
#### [MODIFY] [lumi_widget_info.xml](file:///D:/lumi-android/android/app/src/main/res/xml/lumi_widget_info.xml)
- Change `android:minWidth` to `180dp`.
- Change `android:minHeight` to `220dp`.
- Add `android:targetCellWidth="3"` and `android:targetCellHeight="4"`.

#### [MODIFY] [lumi_widget.xml](file:///D:/lumi-android/android/app/src/main/res/layout/lumi_widget.xml)
- Scale down all elements for the 3-column view.
- Reduce text sizes (18sp -> 16sp, 14sp -> 12sp).
- Reduce button sizes (64dp -> 54dp for play/pause).

### Android Native Code
#### [MODIFY] [LumiWidgetProvider.kt](file:///D:/lumi-android/android/app/src/main/java/com/lumi/app/LumiWidgetProvider.kt)
- Fix the logic to pick a GIF resource: it will now pick a state-appropriate GIF and set it. Android 14 will then automatically loop the GIF.
- Add `RemoteViews.setViewLayoutHeight` and width if necessary, but `minWidth` in info XML is usually enough.

## Verification Plan

### Manual Verification
- Deploy to the Android 14 device.
- Add the widget and verify it spans exactly 3 columns (or can be resized to it).
- Play music and verify the `walking` or `running` GIF is looping correctly.
- Verify that the layout remains clear and usable in the smaller size.
