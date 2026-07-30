package com.lumi.app

import android.content.Intent
import android.content.ServiceConnection
import android.content.ComponentName
import android.content.Context
import android.content.IntentFilter
import android.content.BroadcastReceiver
import android.media.MediaMetadataRetriever
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.IBinder
import android.util.Base64
import androidx.activity.result.ActivityResult
import androidx.core.content.ContextCompat
import androidx.documentfile.provider.DocumentFile
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.ByteArrayOutputStream
import java.io.InputStream

@CapacitorPlugin(name = "LumiAudio")
class LumiAudioPlugin : Plugin() {

    private val supportedExt = setOf("mp3", "flac", "wav", "ogg", "m4a", "aac", "opus", "alac", "aiff", "ape")
    private var loadTime = 0L

    private val statusReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            when (intent.action) {
                LumiPlayerService.ACTION_STATUS -> {
                    val data = JSObject()
                    data.put("isPlaying", intent.getBooleanExtra("isPlaying", false))
                    data.put("positionMs", intent.getLongExtra("positionMs", 0))
                    data.put("durationMs", intent.getLongExtra("durationMs", 0))
                    data.put("currentIndex", intent.getIntExtra("currentIndex", -1))
                    data.put("shuffleMode", intent.getBooleanExtra("shuffleMode", false))
                    data.put("repeatMode", intent.getIntExtra("repeatMode", 0))
                    data.put("playbackState", intent.getIntExtra("playbackState", 1))
                    notifyListeners("playbackStatus", data)
                }
                LumiPlayerService.ACTION_ENDED -> notifyListeners("trackEnded", JSObject())
                LumiPlayerService.ACTION_REMOTE_NEXT -> notifyListeners("remoteNext", JSObject())
                LumiPlayerService.ACTION_REMOTE_PREV -> notifyListeners("remotePrev", JSObject())
            }
        }
    }

    private fun startServiceProperly(intent: Intent) {
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            context.startForegroundService(intent)
        } else {
            context.startService(intent)
        }
    }

    override fun load() {
        loadTime = System.currentTimeMillis()
        val filter = IntentFilter().apply {
            addAction(LumiPlayerService.ACTION_STATUS)
            addAction(LumiPlayerService.ACTION_ENDED)
            addAction(LumiPlayerService.ACTION_REMOTE_NEXT)
            addAction(LumiPlayerService.ACTION_REMOTE_PREV)
        }
        ContextCompat.registerReceiver(context, statusReceiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
        startServiceProperly(Intent(context, LumiPlayerService::class.java))
    }

    @PluginMethod
    fun pickFolder(call: PluginCall) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
        startActivityForResult(call, intent, "folderPickResult")
    }

    @ActivityCallback
    private fun folderPickResult(call: PluginCall, result: ActivityResult) {
        val uri: Uri = result.data?.data ?: run {
            call.reject("No folder selected")
            return
        }
        val takeFlags = Intent.FLAG_GRANT_READ_URI_PERMISSION
        context.contentResolver.takePersistableUriPermission(uri, takeFlags)
        val doc = DocumentFile.fromTreeUri(context, uri)
        val ret = JSObject()
        ret.put("uri", uri.toString())
        ret.put("name", doc?.name ?: "New Playlist")
        call.resolve(ret)
    }

    @PluginMethod
    fun verifyFolderAccess(call: PluginCall) {
        val uriStr = call.getString("uri") ?: return call.reject("uri required")
        val uri = Uri.parse(uriStr)
        val hasPermission = context.contentResolver.persistedUriPermissions.any {
            it.uri == uri && it.isReadPermission
        }
        val ret = JSObject()
        ret.put("valid", hasPermission)
        call.resolve(ret)
    }

    @PluginMethod
    fun scanFolder(call: PluginCall) {
        val uriStr = call.getString("uri") ?: return call.reject("uri required")
        val rootUri = Uri.parse(uriStr)
        val root = DocumentFile.fromTreeUri(context, rootUri) ?: return call.reject("Cannot open folder")
        val songs = JSArray()
        val retriever = MediaMetadataRetriever()

        fun walk(dir: DocumentFile) {
            for (child in dir.listFiles()) {
                if (child.isDirectory) walk(child)
                else {
                    val name = child.name ?: continue
                    val ext = name.substringAfterLast('.', "").lowercase()
                    if (ext !in supportedExt) continue
                    try {
                        retriever.setDataSource(context, child.uri)
                        val title = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_TITLE) ?: name.substringBeforeLast('.')
                        val artist = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ARTIST) ?: "Unknown Artist"
                        val album = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ALBUM) ?: "Unknown Album"
                        val durationMs = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
                        val song = JSObject()
                        song.put("id", child.uri.toString())
                        song.put("uri", child.uri.toString())
                        song.put("title", title); song.put("artist", artist); song.put("album", album); song.put("durationMs", durationMs)
                        song.put("dateModified", child.lastModified()); song.put("format", ext)
                        songs.put(song)
                    } catch (e: Exception) {}
                }
            }
        }
        walk(root)
        retriever.release()
        val ret = JSObject(); ret.put("songs", songs); call.resolve(ret)
    }

    @PluginMethod
    fun getArtwork(call: PluginCall) {
        val uriStr = call.getString("uri") ?: return call.reject("uri required")
        val retriever = MediaMetadataRetriever()
        try {
            retriever.setDataSource(context, Uri.parse(uriStr))
            val art = retriever.embeddedPicture
            if (art != null) {
                val bitmap = decodeScaledBitmap(art, 320, 320)
                if (bitmap != null) {
                    val stream = java.io.ByteArrayOutputStream()
                    bitmap.compress(Bitmap.CompressFormat.JPEG, 85, stream)
                    val bytes = stream.toByteArray()
                    val ret = JSObject()
                    ret.put("cover", "data:image/jpeg;base64,${Base64.encodeToString(bytes, Base64.NO_WRAP)}")
                    call.resolve(ret)
                    return
                }
            }
            
            // Fallback: Pick a JPG from default album folder
            val folderPath = "public/default album"
            val allAssets = context.assets.list(folderPath) ?: emptyArray()
            val filtered = allAssets.filter { 
                val low = it.lowercase()
                (low.endsWith(".jpg") || low.endsWith(".jpeg") || low.endsWith(".png")) && !low.endsWith(".gif")
            }.sorted()

            if (filtered.isNotEmpty()) {
                var hash = 0
                for (char in uriStr) hash = char.code + ((hash shl 5) - hash)
                val index = Math.abs(hash) % filtered.size
                val selectedAsset = filtered[index]
                
                context.assets.open("$folderPath/$selectedAsset").use { input ->
                    val bytes = input.readBytes()
                    val bitmap = decodeScaledBitmap(bytes, 320, 320)
                    if (bitmap != null) {
                        val stream = java.io.ByteArrayOutputStream()
                        bitmap.compress(Bitmap.CompressFormat.JPEG, 85, stream)
                        val outBytes = stream.toByteArray()
                        val ret = JSObject()
                        ret.put("cover", "data:image/jpeg;base64,${Base64.encodeToString(outBytes, Base64.NO_WRAP)}")
                        call.resolve(ret)
                    } else {
                        call.resolve(JSObject())
                    }
                }
            } else {
                call.resolve(JSObject())
            }
        } catch (e: Exception) { 
            call.resolve(JSObject()) 
        } finally { 
            retriever.release() 
        }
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

    @PluginMethod
    fun play(call: PluginCall) {
        val uriStr = call.getString("uri") ?: return call.reject("uri required")

        // Guard: If we just loaded and the service says it's already playing this, ignore the JS 'restore'
        if (System.currentTimeMillis() - loadTime < 3000) {
            if (LumiPlayerService.lastIsPlaying && LumiPlayerService.lastTitle == call.getString("title")) {
                call.resolve()
                return
            }
        }

        val intent = Intent(context, LumiPlayerService::class.java).apply {
            action = LumiPlayerService.ACTION_PLAY
            setData(Uri.parse(uriStr))
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            putExtra("uri", uriStr); putExtra("title", call.getString("title", "")); putExtra("artist", call.getString("artist", ""))
            val cover = call.getString("cover")
            if (cover != null && cover.length < 500000) putExtra("cover", cover) else LumiPlayerService.nextCoverB64 = cover
        }
        startServiceProperly(intent); call.resolve()
    }

    @PluginMethod
    fun setPlaylist(call: PluginCall) {
        val songs = call.getArray("songs") ?: return call.reject("songs required")
        val index = call.getInt("index", 0)

        // Guard: JS often tries to 'restore' state on boot. If the service is already
        // playing and it's within the first 3 seconds of plugin load, we check if
        // the index matches. If it does NOT match the service's current index,
        // it means JS is trying to push STALE info (from before a widget skip).
        if (System.currentTimeMillis() - loadTime < 3000 && LumiPlayerService.lastCurrentIndex != -1) {
            if (LumiPlayerService.lastCurrentIndex != index) {
                // Stale restore detected. Ignore JS and let the service win.
                call.resolve()
                return
            }
        }

        val uris = mutableListOf<String>(); val titles = mutableListOf<String>(); val artists = mutableListOf<String>()
        for (i in 0 until songs.length()) {
            val s = songs.getJSONObject(i)
            uris.add(s.getString("uri") ?: ""); titles.add(s.getString("title") ?: ""); artists.add(s.getString("artist") ?: "")
        }
        val intent = Intent(context, LumiPlayerService::class.java).apply {
            action = LumiPlayerService.ACTION_SET_PLAYLIST
            putExtra("uris", uris.toTypedArray()); putExtra("titles", titles.toTypedArray()); putExtra("artists", artists.toTypedArray())
            putExtra("index", call.getInt("index", 0)); putExtra("autoPlay", call.getBoolean("autoPlay", true))
        }
        startServiceProperly(intent); call.resolve()
    }

    @PluginMethod
    fun getStatus(call: PluginCall) {
        val ret = JSObject()
        ret.put("isPlaying", LumiPlayerService.lastIsPlaying)
        ret.put("positionMs", LumiPlayerService.lastPositionMs)
        ret.put("durationMs", LumiPlayerService.lastDurationMs)
        ret.put("currentIndex", LumiPlayerService.lastCurrentIndex)
        ret.put("shuffleMode", LumiPlayerService.lastShuffleMode)
        ret.put("repeatMode", LumiPlayerService.lastRepeatMode)
        call.resolve(ret)
    }

    @PluginMethod
    fun pause(call: PluginCall) { startServiceProperly(Intent(context, LumiPlayerService::class.java).apply { action = LumiPlayerService.ACTION_PAUSE }); call.resolve() }

    @PluginMethod
    fun updateQueue(call: PluginCall) {
        val songs = call.getArray("songs") ?: return call.reject("songs required")
        val index = call.getInt("index", 0) ?: 0
        val uris = mutableListOf<String>(); val titles = mutableListOf<String>(); val artists = mutableListOf<String>()
        for (i in 0 until songs.length()) {
            val s = songs.getJSONObject(i)
            uris.add(s.getString("uri") ?: ""); titles.add(s.getString("title") ?: ""); artists.add(s.getString("artist") ?: "")
        }
        val intent = Intent(context, LumiPlayerService::class.java).apply {
            action = LumiPlayerService.ACTION_UPDATE_PLAYLIST
            putExtra("uris", uris.toTypedArray()); putExtra("titles", titles.toTypedArray()); putExtra("artists", artists.toTypedArray())
            putExtra("index", index)
        }
        startServiceProperly(intent); call.resolve()
    }
    @PluginMethod
    fun resume(call: PluginCall) { startServiceProperly(Intent(context, LumiPlayerService::class.java).apply { action = LumiPlayerService.ACTION_RESUME }); call.resolve() }
    @PluginMethod
    fun next(call: PluginCall) { startServiceProperly(Intent(context, LumiPlayerService::class.java).apply { action = LumiPlayerService.ACTION_NEXT }); call.resolve() }
    @PluginMethod
    fun previous(call: PluginCall) { startServiceProperly(Intent(context, LumiPlayerService::class.java).apply { action = LumiPlayerService.ACTION_PREV }); call.resolve() }
    @PluginMethod
    fun seekTo(call: PluginCall) { startServiceProperly(Intent(context, LumiPlayerService::class.java).apply { action = LumiPlayerService.ACTION_SEEK; putExtra("positionMs", call.getInt("positionMs")?.toLong() ?: 0L) }); call.resolve() }
    @PluginMethod
    fun setShuffle(call: PluginCall) { startServiceProperly(Intent(context, LumiPlayerService::class.java).apply { action = LumiPlayerService.ACTION_SHUFFLE; putExtra("enabled", call.getBoolean("enabled", false)) }); call.resolve() }
    @PluginMethod
    fun setRepeat(call: PluginCall) { startServiceProperly(Intent(context, LumiPlayerService::class.java).apply { action = LumiPlayerService.ACTION_REPEAT; putExtra("mode", call.getInt("mode", 0)) }); call.resolve() }

    @PluginMethod
    fun clearCache(call: PluginCall) {
        activity.runOnUiThread {
            try {
                // Clear WebView cache
                val webView = bridge.webView
                webView.clearCache(true)
                
                // Clear LocalStorage and IndexedDB
                android.webkit.WebStorage.getInstance().deleteAllData()
                
                // Clear WebView cookies
                android.webkit.CookieManager.getInstance().removeAllCookies(null)
                android.webkit.CookieManager.getInstance().flush()
                
                call.resolve()
            } catch (e: Exception) {
                call.reject(e.message)
            }
        }
    }

    @PluginMethod
    fun checkConnectivity(call: PluginCall) {
        Thread {
            try {
                val url = java.net.URL("https://www.googleapis.com/generate_204")
                val conn = url.openConnection() as java.net.HttpURLConnection
                conn.connectTimeout = 5000
                conn.connect()
                val success = conn.responseCode == 204
                val ret = JSObject()
                ret.put("online", success)
                call.resolve(ret)
            } catch (e: Exception) {
                val ret = JSObject()
                ret.put("online", false)
                call.resolve(ret)
            }
        }.start()
    }
}
