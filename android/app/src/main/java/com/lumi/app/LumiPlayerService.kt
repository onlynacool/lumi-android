package com.lumi.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.net.wifi.WifiManager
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
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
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
        const val ACTION_UPDATE_PLAYLIST = "com.lumi.app.UPDATE_PLAYLIST"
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
        @Volatile var lastCurrentIndex = -1
        @Volatile var lastShuffleMode = false
        @Volatile var lastRepeatMode = Player.REPEAT_MODE_ALL
        @Volatile var lastTitle = ""
        @Volatile var lastArtist = ""
        @Volatile var nextCoverB64: String? = null
    }

    private lateinit var player: ExoPlayer
    private var mediaSession: MediaSession? = null
    private var wifiLock: WifiManager.WifiLock? = null
    private var retryCount = 0
    private val handler = Handler(Looper.getMainLooper())

    private val widgetAnimationRunnable = object : Runnable {
        override fun run() {
            updateWidget()
            handler.postDelayed(this, 1000L)
        }
    }
    private var currentTitle = ""
    private var currentArtist = ""
    private var currentCoverBitmap: Bitmap? = null
    private var currentMediaIdForArt: String? = null
    // Ordering is fully owned by JS (which sends an already-shuffled/unshuffled list
    // via ACTION_UPDATE_PLAYLIST / ACTION_SET_PLAYLIST). This flag is purely for
    // reporting shuffle on/off state back to JS and the notification — ExoPlayer's
    // own shuffleModeEnabled is intentionally never used, since it would reorder
    // playback using its own RNG independently of the list JS just sent, causing
    // next()/previous()/the notification to drift from what the JS-side queue
    // (and Queue sidebar) actually shows.
    private var isShuffleEnabled = false

    private val progressRunnable = object : Runnable {
        override fun run() {
            broadcastStatus()
            handler.postDelayed(this, 500)
        }
    }

    @UnstableApi
    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()

        wifiLock = (applicationContext.getSystemService(WIFI_SERVICE) as WifiManager)
            .createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "Lumi:WifiLock")
        
        val audioAttributes = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build()

        val httpDataSourceFactory = DefaultHttpDataSource.Factory()
            .setConnectTimeoutMs(15000)
            .setReadTimeoutMs(30000)
            .setAllowCrossProtocolRedirects(true)

        val dataSourceFactory = DefaultDataSource.Factory(this, httpDataSourceFactory)

        val mediaSourceFactory = DefaultMediaSourceFactory(this)
            .setDataSourceFactory(dataSourceFactory)

        player = ExoPlayer.Builder(this)
            .setAudioAttributes(audioAttributes, true)
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .setMediaSourceFactory(mediaSourceFactory)
            .build()

        player.repeatMode = Player.REPEAT_MODE_ALL
        mediaSession = MediaSession.Builder(this, player).build()

        player.addListener(object : Player.Listener {
            override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
                updateMetadataAndCover()
                retryCount = 0
                handleWifiLock(mediaItem)
            }
            override fun onPlaybackStateChanged(state: Int) {
                if (state == Player.STATE_ENDED) {
                    sendBroadcast(Intent(ACTION_ENDED).setPackage(packageName))
                }
                updateNotification()
                updateWidget()
                broadcastStatus()
            }
            override fun onIsPlayingChanged(isPlaying: Boolean) {
                lastIsPlaying = isPlaying
                updateNotification()
                updateWidget()
                broadcastStatus()
            }
            override fun onPlayerError(error: androidx.media3.common.PlaybackException) {
                android.util.Log.e("LumiPlayer", "Playback error: ${error.errorCodeName}", error)
                handleRetry()
            }
        })

        startForeground(NOTIF_ID, buildNotification())
        handler.post(progressRunnable)
        handler.post(widgetAnimationRunnable)
    }

    private fun handleWifiLock(item: MediaItem?) {
        val uri = item?.localConfiguration?.uri
        if (uri?.scheme?.startsWith("http") == true) {
            if (wifiLock?.isHeld == false) wifiLock?.acquire()
        } else {
            if (wifiLock?.isHeld == true) wifiLock?.release()
        }
    }

    private fun handleRetry() {
        if (retryCount < 3) {
            retryCount++
            android.util.Log.i("LumiPlayer", "Retrying playback (Attempt $retryCount)...")
            handler.postDelayed({
                player.prepare()
                player.play()
            }, 2000L)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_PLAY -> {
                val uriString = intent.getStringExtra("uri") ?: intent.dataString ?: return START_NOT_STICKY
                
                // If already playing this exact URI, just ensure it's playing and return
                if (player.currentMediaItem?.mediaId == uriString && player.playbackState != Player.STATE_IDLE) {
                    if (!player.isPlaying) player.play()
                    return START_STICKY
                }

                val uri = Uri.parse(uriString)
                
                currentTitle = intent.getStringExtra("title") ?: ""
                currentArtist = intent.getStringExtra("artist") ?: ""
                val coverB64 = intent.getStringExtra("cover") ?: nextCoverB64
                currentCoverBitmap = decodeCover(coverB64)
                nextCoverB64 = null

                try {
                    val mediaItem = MediaItem.Builder()
                        .setUri(uri)
                        .setMediaId(uriString)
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
                isShuffleEnabled = enabled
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

                // If it's the same playlist and we're already at the correct index, don't restart
                if (isSamePlaylist(uris)) {
                    if (player.currentMediaItemIndex == index && player.playbackState != Player.STATE_IDLE) {
                        if (autoPlay && !player.isPlaying) player.play()
                        return START_STICKY
                    }
                    // If same playlist but different index, just seek
                    player.seekTo(index, 0L)
                    if (autoPlay) player.play()
                    return START_STICKY
                }

                val items = uris.mapIndexed { i, u ->
                    MediaItem.Builder()
                        .setUri(Uri.parse(u))
                        .setMediaId(u)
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
                if (autoPlay) player.play()
                updateNotification()
            }
            ACTION_UPDATE_PLAYLIST -> {
                val uris = intent.getStringArrayExtra("uris") ?: return START_NOT_STICKY
                val titles = intent.getStringArrayExtra("titles")
                val artists = intent.getStringArrayExtra("artists")
                val index = intent.getIntExtra("index", 0)

                val items = uris.mapIndexed { i, u ->
                    MediaItem.Builder()
                        .setUri(Uri.parse(u))
                        .setMediaId(u)
                        .setMediaMetadata(
                            androidx.media3.common.MediaMetadata.Builder()
                                .setTitle(titles?.getOrNull(i) ?: "")
                                .setArtist(artists?.getOrNull(i) ?: "")
                                .build()
                        )
                        .build()
                }
                
                // setMediaItems without resetPosition=true allows gapless reordering
                val currentPos = if (player.playbackState != Player.STATE_IDLE) player.currentPosition else 0L
                player.setMediaItems(items, index, currentPos)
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
        lastIsPlaying = player.isPlaying
        lastCurrentIndex = player.currentMediaItemIndex
        lastShuffleMode = isShuffleEnabled
        lastRepeatMode = player.repeatMode
        lastTitle = currentTitle
        lastArtist = currentArtist

        val intent = Intent(ACTION_STATUS).setPackage(packageName)
        intent.putExtra("isPlaying", player.isPlaying)
        intent.putExtra("positionMs", lastPositionMs)
        intent.putExtra("durationMs", lastDurationMs)
        intent.putExtra("currentIndex", player.currentMediaItemIndex)
        intent.putExtra("shuffleMode", isShuffleEnabled)
        intent.putExtra("repeatMode", player.repeatMode)
        intent.putExtra("playbackState", player.playbackState)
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
        val intent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val contentIntent = PendingIntent.getActivity(this, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

        val playPauseAction = if (player.isPlaying) {
            NotificationCompat.Action(android.R.drawable.ic_media_pause, "Pause", 
                PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { action = ACTION_PAUSE }, PendingIntent.FLAG_IMMUTABLE))
        } else {
            NotificationCompat.Action(android.R.drawable.ic_media_play, "Play", 
                PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { action = ACTION_RESUME }, PendingIntent.FLAG_IMMUTABLE))
        }

        val prevAction = NotificationCompat.Action(android.R.drawable.ic_media_previous, "Previous", 
            PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { action = ACTION_PREV }, PendingIntent.FLAG_IMMUTABLE))
        
        val nextAction = NotificationCompat.Action(android.R.drawable.ic_media_next, "Next", 
            PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { action = ACTION_NEXT }, PendingIntent.FLAG_IMMUTABLE))

        val shuffleAction = NotificationCompat.Action(android.R.drawable.ic_menu_directions, "Shuffle", 
            PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { 
                action = ACTION_SHUFFLE
                putExtra("enabled", !isShuffleEnabled)
            }, PendingIntent.FLAG_IMMUTABLE))

        val repeatAction = NotificationCompat.Action(android.R.drawable.ic_menu_revert, "Repeat", 
            PendingIntent.getService(this, 0, Intent(this, LumiPlayerService::class.java).apply { 
                action = ACTION_REPEAT
                putExtra("mode", (player.repeatMode + 1) % 3)
            }, PendingIntent.FLAG_IMMUTABLE))

        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(currentTitle)
            .setContentText(currentArtist)
            .setContentIntent(contentIntent)
            .setOngoing(player.isPlaying)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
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
        val mediaId = currentItem?.mediaId ?: currentItem?.localConfiguration?.uri?.toString()
        currentMediaIdForArt = mediaId
        
        currentTitle = currentItem?.mediaMetadata?.title?.toString() ?: ""
        currentArtist = currentItem?.mediaMetadata?.artist?.toString() ?: ""
        
        val uri = currentItem?.localConfiguration?.uri

        Thread {
            val retriever = MediaMetadataRetriever()
            try {
                var foundArt = false
                if (uri != null && uri.scheme != "http" && uri.scheme != "https") {
                    try {
                        retriever.setDataSource(this, uri)
                        val art = retriever.embeddedPicture
                        if (art != null) {
                            val bitmap = decodeScaledBitmap(art, 400, 400)
                            if (mediaId == currentMediaIdForArt) {
                                currentCoverBitmap = bitmap
                                foundArt = true
                            }
                        }
                    } catch (e: Exception) { }
                }
                
                if (!foundArt && mediaId == currentMediaIdForArt) {
                    currentCoverBitmap = getDefaultArtBitmap(mediaId)
                }
            } catch (e: Exception) {
                if (mediaId == currentMediaIdForArt) {
                    currentCoverBitmap = getDefaultArtBitmap(mediaId)
                }
            } finally {
                retriever.release()
                if (mediaId == currentMediaIdForArt) {
                    handler.post { updateNotification() }
                }
            }
        }.start()
    }

    private fun decodeScaledBitmap(data: ByteArray, reqWidth: Int, reqHeight: Int): Bitmap? {
        return try {
            val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeByteArray(data, 0, data.size, options)
            options.inSampleSize = calculateInSampleSize(options, reqWidth, reqHeight)
            options.inJustDecodeBounds = false
            val decoded = BitmapFactory.decodeByteArray(data, 0, data.size, options)
            if (decoded != null && (decoded.width > reqWidth || decoded.height > reqHeight)) {
                Bitmap.createScaledBitmap(decoded, reqWidth, reqHeight, true)
            } else decoded
        } catch (e: Exception) { null }
    }

    private fun getDefaultArtBitmap(id: String?): Bitmap? {
        if (id == null) return null
        return try {
            val folderPath = "public/default album"
            val allAssets = assets.list(folderPath) ?: emptyArray()
            val filtered = allAssets.filter { it.startsWith("default-art-") }
                .sortedBy { it.substringAfter("default-art-").substringBefore(".").toIntOrNull() ?: 0 }
            
            if (filtered.isEmpty()) {
                return try { assets.open("public/logo.png").use { BitmapFactory.decodeStream(it) } } catch (e: Exception) { null }
            }

            var hash = 0
            for (char in id) hash = char.code + ((hash shl 5) - hash)
            val index = Math.abs(hash) % filtered.size
            var selectedAsset = filtered[index]

            if (selectedAsset.endsWith(".gif", ignoreCase = true)) {
                val staticOnes = filtered.filter { !it.endsWith(".gif", ignoreCase = true) }
                if (staticOnes.isNotEmpty()) selectedAsset = staticOnes[Math.abs(hash) % staticOnes.size]
            }

            assets.open("$folderPath/$selectedAsset").use { BitmapFactory.decodeStream(it) }
        } catch (e: Exception) {
            try { assets.open("public/logo.png").use { BitmapFactory.decodeStream(it) } } catch (e2: Exception) { null }
        }
    }

    @UnstableApi
    private fun updateNotification() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                val manager = getSystemService(NotificationManager::class.java)
                manager.notify(NOTIF_ID, buildNotification())
            } catch (e: Exception) {
                android.util.Log.e("LumiPlayer", "Failed to update notification", e)
            }
        }
    }

    private fun updateWidget() {
        val intent1 = Intent(LumiWidgetProvider.ACTION_UPDATE_WIDGET).apply { setPackage(packageName) }
        val intent2 = Intent(LumiHorizontalWidgetProvider.ACTION_UPDATE_WIDGET).apply { setPackage(packageName) }
        sendBroadcast(intent1)
        sendBroadcast(intent2)
    }

    private fun isSamePlaylist(newUris: Array<String>?): Boolean {
        if (newUris == null) return false
        if (newUris.size != player.mediaItemCount) return false
        for (i in 0 until player.mediaItemCount) {
            if (player.getMediaItemAt(i).mediaId != newUris[i]) return false
        }
        return true
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onTaskRemoved(rootIntent: Intent?) {
        super.onTaskRemoved(rootIntent)
        // Keep service alive to support widget updates even if app is swiped away
    }

    override fun onDestroy() {
        handler.removeCallbacks(progressRunnable)
        handler.removeCallbacks(widgetAnimationRunnable)
        if (wifiLock?.isHeld == true) wifiLock?.release()
        mediaSession?.release()
        player.release()
        super.onDestroy()
    }
}
