package com.lumi.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class LumiHorizontalWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (appWidgetId in appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_UPDATE_WIDGET) {
            val appWidgetManager = AppWidgetManager.getInstance(context)
            val thisWidget = ComponentName(context, LumiHorizontalWidgetProvider::class.java)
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

        private val RUN_FRAMES = intArrayOf(
            R.drawable.run_01, R.drawable.run_02, R.drawable.run_03, R.drawable.run_04, R.drawable.run_05
        )

        private val SIT_FRAMES = intArrayOf(
            R.drawable.sit_01, R.drawable.sit_02, R.drawable.sit_03, R.drawable.sit_04
        )

        private val SLEEP_FRAMES = intArrayOf(
            R.drawable.sleep_01, R.drawable.sleep_02, R.drawable.sleep_03
        )

        fun updateAppWidget(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int) {
            try {
                val views = RemoteViews(context.packageName, R.layout.lumi_horizontal_widget)

                views.setTextViewText(R.id.widget_title, LumiPlayerService.lastTitle.ifEmpty { "Not Playing" })
                views.setTextViewText(R.id.widget_artist, LumiPlayerService.lastArtist.ifEmpty { "Lumi" })

                currentAnimation = when {
                    !LumiPlayerService.lastIsPlaying && LumiPlayerService.lastCurrentIndex == -1 -> "sleep"
                    !LumiPlayerService.lastIsPlaying -> "sit"
                    else -> "run"
                }

                views.setImageViewResource(R.id.cat_gif_horizontal, nextCatFrame())

                // Icons
                val playPauseIcon = if (LumiPlayerService.lastIsPlaying) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play
                views.setImageViewResource(R.id.widget_play_pause, playPauseIcon)

                // Intents
                views.setOnClickPendingIntent(R.id.widget_prev, getServicePendingIntent(context, LumiPlayerService.ACTION_PREV))
                views.setOnClickPendingIntent(R.id.widget_play_pause, getServicePendingIntent(context, if (LumiPlayerService.lastIsPlaying) LumiPlayerService.ACTION_PAUSE else LumiPlayerService.ACTION_RESUME))
                views.setOnClickPendingIntent(R.id.widget_next, getServicePendingIntent(context, LumiPlayerService.ACTION_NEXT))
                
                // Shuffle Intent
                val shuffleIntent = Intent(context, LumiPlayerService::class.java).apply { 
                    action = LumiPlayerService.ACTION_SHUFFLE
                    putExtra("enabled", !LumiPlayerService.lastShuffleMode) 
                }
                val shufflePI = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                    PendingIntent.getForegroundService(context, LumiPlayerService.ACTION_SHUFFLE.hashCode(), shuffleIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                } else {
                    PendingIntent.getService(context, LumiPlayerService.ACTION_SHUFFLE.hashCode(), shuffleIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                }
                views.setOnClickPendingIntent(R.id.widget_shuffle, shufflePI)

                // Repeat Intent
                val nextRepeat = (LumiPlayerService.lastRepeatMode + 1) % 3
                val repeatIntent = Intent(context, LumiPlayerService::class.java).apply { 
                    action = LumiPlayerService.ACTION_REPEAT
                    putExtra("mode", nextRepeat) 
                }
                val repeatPI = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                    PendingIntent.getForegroundService(context, LumiPlayerService.ACTION_REPEAT.hashCode(), repeatIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                } else {
                    PendingIntent.getService(context, LumiPlayerService.ACTION_REPEAT.hashCode(), repeatIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                }
                views.setOnClickPendingIntent(R.id.widget_repeat, repeatPI)

                // Open app
                val openAppIntent = Intent(context, MainActivity::class.java)
                val openAppPI = PendingIntent.getActivity(context, 0, openAppIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                views.setOnClickPendingIntent(R.id.cat_gif_horizontal, openAppPI)

                appWidgetManager.updateAppWidget(appWidgetId, views)
            } catch (e: Exception) {
                android.util.Log.e("LumiWidget", "Failed to update horizontal widget", e)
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
                else -> SLEEP_FRAMES
            }
            val drawable = frames[currentFrame]
            currentFrame++
            if (currentFrame >= frames.size) currentFrame = 0
            return drawable
        }
    }
}
