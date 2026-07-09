package com.lumi.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Base64
import androidx.core.app.NotificationCompat
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaSession

class LumiPlayerService : Service() {

    companion object {
        const val ACTION_PLAY = "com.lumi.app.PLAY"
        const val ACTION_PAUSE = "com.lumi.app.PAUSE"
        const val ACTION_RESUME = "com.lumi.app.RESUME"
        const val ACTION_SEEK = "com.lumi.app.SEEK"
        const val ACTION_SHUFFLE = "com.lumi.app.SHUFFLE"
        const val ACTION_REPEAT = "com.lumi.app.REPEAT"
        const val ACTION_SET_PLAYLIST = "com.lumi.app.SET_PLAYLIST"
        const val ACTION_NEXT = "com.lumi.app.NEXT"
        const val ACTION_PREV = "com.lumi.app.PREV"
        const val ACTION_STATUS = "com.lumi.app.STATUS"
        const val ACTION_ENDED = "com.lumi.app.ENDED"
        const val ACTION_REMOTE_NEXT = "com.lumi.app.REMOTE_NEXT"
        const val ACTION_REMOTE_PREV = "com.lumi.app.REMOTE_PREV"
        const val CHANNEL_ID = "lumi_playback"
        const val NOTIF_ID = 1001

        @Volatile var lastIsPlaying = false
        @Volatile var lastPositionMs = 0L
        @Volatile var lastDurationMs = 0L
        @Volatile var nextCoverB64: String? = null
    }

    private lateinit var player: ExoPlayer
    private var mediaSession: MediaSession? = null
    private val handler = Handler(Looper.getMainLooper())
    private var currentTitle = ""
    private var currentArtist = ""
    private var currentCoverBitmap: Bitmap? = null

    private val progressRunnable = object : Runnable {
        override fun run() {
            broadcastStatus()
            handler.postDelayed(this, 500)
        }
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        
        val audioAttributes = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build()

        player = ExoPlayer.Builder(this)
            .setAudioAttributes(audioAttributes, true)
            .build()

        player.repeatMode = Player.REPEAT_MODE_ALL
        mediaSession = MediaSession.Builder(this, player).build()

        player.addListener(object : Player.Listener {
            override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
                updateMetadataAndCover()
            }
            override fun onPlaybackStateChanged(state: Int) {
                if (state == Player.STATE_ENDED) {
                    sendBroadcast(Intent(ACTION_ENDED).setPackage(packageName))
                }
                updateNotification()
            }
            override fun onIsPlayingChanged(isPlaying: Boolean) {
                lastIsPlaying = isPlaying
                updateNotification()
            }
            override fun onPlayerError(error: androidx.media3.common.PlaybackException) {
                android.util.Log.e("LumiPlayer", "Playback error: ${error.errorCodeName}", error)
            }
        })

        // Start foreground immediately on creation to prevent "Process is going to kill itself"
        // caused by not calling startForeground() fast enough after startForegroundService().
        startForeground(NOTIF_ID, buildNotification())

        handler.post(progressRunnable)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_PLAY -> {
                val uriString = intent.getStringExtra("uri") ?: intent.dataString ?: return START_NOT_STICKY
                val uri = Uri.parse(uriString)
                
                currentTitle = intent.getStringExtra("title") ?: ""
                currentArtist = intent.getStringExtra("artist") ?: ""
                val coverB64 = intent.getStringExtra("cover") ?: nextCoverB64
                currentCoverBitmap = decodeCover(coverB64)
                nextCoverB64 = null

                try {
                    val mediaItem = MediaItem.Builder()
                        .setUri(uri)
                        .setMediaMetadata(
                            androidx.media3.common.MediaMetadata.Builder()
                                .setTitle(currentTitle)
                                .setArtist(currentArtist)
                                .build()
                        )
                        .build()
                    
                    player.setMediaItem(mediaItem)
                    player.prepare()
                    player.play()
                    updateNotification()
                } catch (e: Exception) {
                    android.util.Log.e("LumiPlayer", "Error starting playback", e)
                }
            }
            ACTION_PAUSE -> player.pause()
            ACTION_RESUME -> player.play()
            ACTION_NEXT -> if (player.hasNextMediaItem()) player.seekToNext() else sendBroadcast(Intent(ACTION_REMOTE_NEXT).setPackage(packageName))
            ACTION_PREV -> if (player.hasPreviousMediaItem()) player.seekToPrevious() else sendBroadcast(Intent(ACTION_REMOTE_PREV).setPackage(packageName))
            ACTION_SEEK -> {
                val pos = intent.getLongExtra("positionMs", 0)
                player.seekTo(pos)
            }
            ACTION_SHUFFLE -> {
                val enabled = intent.getBooleanExtra("enabled", false)
                player.shuffleModeEnabled = enabled
                updateNotification()
                broadcastStatus()
            }
            ACTION_REPEAT -> {
                val mode = intent.getIntExtra("mode", Player.REPEAT_MODE_OFF)
                player.repeatMode = mode
                updateNotification()
                broadcastStatus()
            }
            ACTION_SET_PLAYLIST -> {
                val uris = intent.getStringArrayExtra("uris") ?: return START_NOT_STICKY
                val titles = intent.getStringArrayExtra("titles")
                val artists = intent.getStringArrayExtra("artists")
                val index = intent.getIntExtra("index", 0)
                val autoPlay = intent.getBooleanExtra("autoPlay", true)

                val items = uris.mapIndexed { i, u ->
                    MediaItem.Builder()
                        .setUri(Uri.parse(u))
                        .setMediaMetadata(
                            androidx.media3.common.MediaMetadata.Builder()
                                .setTitle(titles?.getOrNull(i) ?: "")
                                .setArtist(artists?.getOrNull(i) ?: "")
                                .build()
                        )
                        .build()
                }
                player.setMediaItems(items, index, 0L)
                player.prepare()
                if (autoPlay) {
                    player.play()
                }
                updateNotification()
            }
        }
        return START_STICKY
    }

    private fun decodeCover(b64: String?): Bitmap? {
        if (b64.isNullOrEmpty()) return null
        return try {
            val pure = b64.substringAfter("base64,", b64)
            val bytes = Base64.decode(pure, Base64.DEFAULT)
            
            val options = BitmapFactory.Options().apply {
                inJustDecodeBounds = true
            }
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)
            
            options.inSampleSize = calculateInSampleSize(options, 512, 512)
            options.inJustDecodeBounds = false
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)
        } catch (e: Exception) { null }
    }

    private fun calculateInSampleSize(options: BitmapFactory.Options, reqWidth: Int, reqHeight: Int): Int {
        val (height: Int, width: Int) = options.outHeight to options.outWidth
        var inSampleSize = 1
        if (height > reqHeight || width > reqWidth) {
            val halfHeight: Int = height / 2
            val halfWidth: Int = width / 2
            while (halfHeight / inSampleSize >= reqHeight && halfWidth / inSampleSize >= reqWidth) {
                inSampleSize *= 2
            }
        }
        return inSampleSize
    }

    private fun broadcastStatus() {
        lastPositionMs = if (player.duration > 0) player.currentPosition else 0
        lastDurationMs = if (player.duration > 0) player.duration else 0
        val intent = Intent(ACTION_STATUS).setPackage(packageName)
        intent.putExtra("isPlaying", player.isPlaying)
        intent.putExtra("positionMs", lastPositionMs)
        intent.putExtra("durationMs", lastDurationMs)
        intent.putExtra("currentIndex", player.currentMediaItemIndex)
        intent.putExtra("shuffleMode", player.shuffleModeEnabled)
        intent.putExtra("repeatMode", player.repeatMode)
        sendBroadcast(intent)
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(CHANNEL_ID, "Playback", NotificationManager.IMPORTANCE_LOW)
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    @UnstableApi
    private fun buildNotification(): Notification {
        val playPauseAction = if (player.isPlaying) {
            NotificationCompat.Action(android.R.drawable.ic_media_pause, "Pause", 
                android.app.PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { action = ACTION_PAUSE }, android.app.PendingIntent.FLAG_IMMUTABLE))
        } else {
            NotificationCompat.Action(android.R.drawable.ic_media_play, "Play", 
                android.app.PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { action = ACTION_RESUME }, android.app.PendingIntent.FLAG_IMMUTABLE))
        }

        val prevAction = NotificationCompat.Action(android.R.drawable.ic_media_previous, "Previous", 
            android.app.PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { action = ACTION_PREV }, android.app.PendingIntent.FLAG_IMMUTABLE))
        
        val nextAction = NotificationCompat.Action(android.R.drawable.ic_media_next, "Next", 
            android.app.PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { action = ACTION_NEXT }, android.app.PendingIntent.FLAG_IMMUTABLE))

        val shuffleAction = NotificationCompat.Action(android.R.drawable.ic_menu_directions, "Shuffle", 
            android.app.PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { 
                action = ACTION_SHUFFLE
                putExtra("enabled", !player.shuffleModeEnabled)
            }, android.app.PendingIntent.FLAG_IMMUTABLE))

        val repeatAction = NotificationCompat.Action(android.R.drawable.ic_menu_revert, "Repeat", 
            android.app.PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { 
                action = ACTION_REPEAT
                putExtra("mode", (player.repeatMode + 1) % 3)
            }, android.app.PendingIntent.FLAG_IMMUTABLE))

        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(currentTitle)
            .setContentText(currentArtist)
            .setOngoing(player.isPlaying)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .addAction(shuffleAction)
            .addAction(prevAction)
            .addAction(playPauseAction)
            .addAction(nextAction)
            .addAction(repeatAction)

        currentCoverBitmap?.let { builder.setLargeIcon(it) }

        mediaSession?.let {
            builder.setStyle(
                androidx.media3.session.MediaStyleNotificationHelper.MediaStyle(it)
                    .setShowActionsInCompactView(1, 2, 3)
            )
        }
        return builder.build()
    }

    private fun updateMetadataAndCover() {
        val currentItem = player.currentMediaItem
        currentTitle = currentItem?.mediaMetadata?.title?.toString() ?: ""
        currentArtist = currentItem?.mediaMetadata?.artist?.toString() ?: ""
        
        // Fetch cover art from the URI
        val uri = currentItem?.localConfiguration?.uri
        if (uri != null) {
            // Run on background thread to avoid blocking main thread
            Thread {
                val retriever = MediaMetadataRetriever()
                try {
                    retriever.setDataSource(this, uri)
                    val art = retriever.embeddedPicture
                    currentCoverBitmap = if (art != null) {
                        val options = BitmapFactory.Options().apply {
                            inSampleSize = 2 // Simple downsample
                        }
                        BitmapFactory.decodeByteArray(art, 0, art.size, options)
                    } else null
                } catch (e: Exception) {
                    currentCoverBitmap = null
                } finally {
                    retriever.release()
                    handler.post { updateNotification() }
                }
            }.start()
        } else {
            currentCoverBitmap = null
            updateNotification()
        }
    }

    private fun updateNotification() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val manager = getSystemService(NotificationManager::class.java)
            manager.notify(NOTIF_ID, buildNotification())
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        handler.removeCallbacks(progressRunnable)
        mediaSession?.release()
        player.release()
        super.onDestroy()
    }
}
