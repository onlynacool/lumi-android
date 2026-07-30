package com.lumi.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class LumiWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (appWidgetId in appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        // Handle widget update requests from service
        if (intent.action == ACTION_UPDATE_WIDGET) {
            val appWidgetManager = AppWidgetManager.getInstance(context)
            val thisWidget = ComponentName(context, LumiWidgetProvider::class.java)
            val allWidgetIds = appWidgetManager.getAppWidgetIds(thisWidget)
            for (widgetId in allWidgetIds) {
                updateAppWidget(context, appWidgetManager, widgetId)
            }
        }
    }

    companion object {
        const val ACTION_UPDATE_WIDGET = "com.lumi.app.UPDATE_WIDGET"
        
        private var currentAnimation = "sleep"
private var currentFrame = 0
private var zoomOnce = false

private val RUN_FRAMES = intArrayOf(
    R.drawable.run_01,
    R.drawable.run_02,
    R.drawable.run_03,
    R.drawable.run_04,
    R.drawable.run_05
)

private val SIT_FRAMES = intArrayOf(
    R.drawable.sit_01,
    R.drawable.sit_02,
    R.drawable.sit_03,
    R.drawable.sit_04
)

private val SLEEP_FRAMES = intArrayOf(
    R.drawable.sleep_01,
    R.drawable.sleep_02,
    R.drawable.sleep_03
)

private val ZOOM_FRAMES = intArrayOf(
    R.drawable.zoom_01,
    R.drawable.zoom_02,
    R.drawable.zoom_03,
    R.drawable.zoom_04,
    R.drawable.zoom_05
)

        fun updateAppWidget(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int) {
            try {
                val views = RemoteViews(context.packageName, R.layout.lumi_widget)

            // Set text from service's last known state
            views.setTextViewText(R.id.widget_title, if (LumiPlayerService.lastTitle.isNotEmpty()) LumiPlayerService.lastTitle else "Not Playing")
            views.setTextViewText(R.id.widget_artist, if (LumiPlayerService.lastArtist.isNotEmpty()) LumiPlayerService.lastArtist else "Lumi")

            currentAnimation = when {

    !LumiPlayerService.lastIsPlaying &&
            LumiPlayerService.lastCurrentIndex == -1 ->
        "sleep"

    !LumiPlayerService.lastIsPlaying ->
        "sit"

    else ->
        "run"
}

views.setImageViewResource(
    R.id.cat_gif,
    nextCatFrame()
)

            // Play/Pause icon
            val playPauseIcon = if (LumiPlayerService.lastIsPlaying) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play
            views.setImageViewResource(R.id.widget_play_pause, playPauseIcon)

            // PendingIntents for buttons
            views.setOnClickPendingIntent(R.id.widget_prev, getServicePendingIntent(context, LumiPlayerService.ACTION_PREV))
            views.setOnClickPendingIntent(R.id.widget_play_pause, getServicePendingIntent(context, if (LumiPlayerService.lastIsPlaying) LumiPlayerService.ACTION_PAUSE else LumiPlayerService.ACTION_RESUME))
            views.setOnClickPendingIntent(R.id.widget_next, getServicePendingIntent(context, LumiPlayerService.ACTION_NEXT))

            // Open app on click
            val openAppIntent = Intent(context, MainActivity::class.java)
            val openAppPI = PendingIntent.getActivity(context, 0, openAppIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            views.setOnClickPendingIntent(R.id.cat_gif, openAppPI)

            appWidgetManager.updateAppWidget(appWidgetId, views)
            } catch (e: Exception) {
                android.util.Log.e("LumiWidget", "Failed to update widget", e)
            }
        }

        private fun getServicePendingIntent(context: Context, action: String): PendingIntent {
            val intent = Intent(context, LumiPlayerService::class.java).apply { this.action = action }
            return if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                PendingIntent.getForegroundService(context, action.hashCode(), intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            } else {
                PendingIntent.getService(context, action.hashCode(), intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            }
        }

        private fun nextCatFrame(): Int {

    val frames = when (currentAnimation) {

        "run" -> RUN_FRAMES

        "sit" -> SIT_FRAMES

        "sleep" -> SLEEP_FRAMES

        "zoom" -> ZOOM_FRAMES

        else -> SLEEP_FRAMES
    }

    val drawable = frames[currentFrame]

    currentFrame++

    if (currentFrame >= frames.size) {

        currentFrame = 0

        if (currentAnimation == "zoom") {

            currentAnimation = "run"
            }
    }

        return drawable
        }
    }
}
