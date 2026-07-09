package com.lumi.app

import android.content.Intent
import android.content.ServiceConnection
import android.content.ComponentName
import android.content.Context
import android.content.IntentFilter
import android.content.BroadcastReceiver
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.IBinder
import android.util.Base64
import androidx.activity.result.ActivityResult
import androidx.documentfile.provider.DocumentFile
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "LumiAudio")
class LumiAudioPlugin : Plugin() {

    private val supportedExt = setOf("mp3", "flac", "wav", "ogg", "m4a", "aac", "opus", "alac", "aiff", "ape")
    private var playerService: LumiPlayerService? = null
    private var bound = false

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
        val filter = IntentFilter().apply {
            addAction(LumiPlayerService.ACTION_STATUS)
            addAction(LumiPlayerService.ACTION_ENDED)
            addAction(LumiPlayerService.ACTION_REMOTE_NEXT)
            addAction(LumiPlayerService.ACTION_REMOTE_PREV)
        }
        context.registerReceiver(statusReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
        startServiceProperly(Intent(context, LumiPlayerService::class.java))
    }

    // ---- Folder picking (Storage Access Framework) ----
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
        // Persist permission across app restarts / device reboots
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

    // ---- Recursive scan + metadata extraction ----
    @PluginMethod
    fun scanFolder(call: PluginCall) {
        val uriStr = call.getString("uri") ?: return call.reject("uri required")
        val rootUri = Uri.parse(uriStr)
        val root = DocumentFile.fromTreeUri(context, rootUri) ?: return call.reject("Cannot open folder")

        val songs = JSArray()
        val retriever = MediaMetadataRetriever()

        fun walk(dir: DocumentFile) {
            for (child in dir.listFiles()) {
                if (child.isDirectory) {
                    walk(child)
                } else {
                    val name = child.name ?: continue
                    val ext = name.substringAfterLast('.', "").lowercase()
                    if (ext !in supportedExt) continue

                    try {
                        retriever.setDataSource(context, child.uri)
                        val title = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_TITLE)
                            ?: name.substringBeforeLast('.')
                        val artist = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ARTIST)
                            ?: "Unknown Artist"
                        val album = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ALBUM)
                            ?: "Unknown Album"
                        val durationMs = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
                            ?.toLongOrNull() ?: 0L
                        val dateModified = child.lastModified()

                        val song = JSObject()
                        song.put("id", child.uri.toString())
                        song.put("uri", child.uri.toString())
                        song.put("title", title)
                        song.put("artist", artist)
                        song.put("album", album)
                        song.put("durationMs", durationMs)
                        song.put("dateModified", dateModified)
                        song.put("format", ext)
                        songs.put(song)
                    } catch (e: Exception) {
                        // Skip unreadable / corrupt files
                    }
                }
            }
        }

        walk(root)
        retriever.release()

        val ret = JSObject()
        ret.put("songs", songs)
        call.resolve(ret)
    }

    @PluginMethod
    fun getArtwork(call: PluginCall) {
        val uriStr = call.getString("uri") ?: return call.reject("uri required")
        val uri = Uri.parse(uriStr)
        val retriever = MediaMetadataRetriever()
        try {
            retriever.setDataSource(context, uri)
            val art = retriever.embeddedPicture
            if (art != null) {
                val base64 = Base64.encodeToString(art, Base64.NO_WRAP)
                val ret = JSObject()
                ret.put("cover", "data:image/jpeg;base64,$base64")
                call.resolve(ret)
            } else {
                call.resolve(JSObject())
            }
        } catch (e: Exception) {
            call.reject("Failed to get artwork: ${e.message}")
        } finally {
            retriever.release()
        }
    }

    // ---- Playback bridge to foreground ExoPlayer service ----
    @PluginMethod
    fun play(call: PluginCall) {
        val uriStr = call.getString("uri") ?: return call.reject("uri required")
        val uri = Uri.parse(uriStr)
        val coverB64 = call.getString("cover", null)
        val intent = Intent(context, LumiPlayerService::class.java).apply {
            action = LumiPlayerService.ACTION_PLAY
            setData(uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            putExtra("uri", uriStr)
            putExtra("title", call.getString("title", ""))
            putExtra("artist", call.getString("artist", ""))
            if (coverB64 != null && coverB64.length < 500000) {
                putExtra("cover", coverB64)
            } else {
                LumiPlayerService.nextCoverB64 = coverB64
            }
        }
        startServiceProperly(intent)
        call.resolve()
    }

    @PluginMethod
    fun setPlaylist(call: PluginCall) {
        val songs = call.getArray("songs") ?: return call.reject("songs required")
        val index = call.getInt("index", 0) ?: 0
        val autoPlay = call.getBoolean("autoPlay", true) ?: true
        
        val uris = mutableListOf<String>()
        val titles = mutableListOf<String>()
        val artists = mutableListOf<String>()
        
        for (i in 0 until songs.length()) {
            val song = songs.getJSONObject(i)
            uris.add(song.getString("uri") ?: "")
            titles.add(song.getString("title") ?: "")
            artists.add(song.getString("artist") ?: "")
        }
        
        val intent = Intent(context, LumiPlayerService::class.java).apply {
            action = LumiPlayerService.ACTION_SET_PLAYLIST
            putExtra("uris", uris.toTypedArray())
            putExtra("titles", titles.toTypedArray())
            putExtra("artists", artists.toTypedArray())
            putExtra("index", index)
            putExtra("autoPlay", autoPlay)
        }
        startServiceProperly(intent)
        call.resolve()
    }

    @PluginMethod
    fun pause(call: PluginCall) {
        startServiceProperly(Intent(context, LumiPlayerService::class.java).apply { action = LumiPlayerService.ACTION_PAUSE })
        call.resolve()
    }

    @PluginMethod
    fun resume(call: PluginCall) {
        startServiceProperly(Intent(context, LumiPlayerService::class.java).apply { action = LumiPlayerService.ACTION_RESUME })
        call.resolve()
    }

    @PluginMethod
    fun next(call: PluginCall) {
        startServiceProperly(Intent(context, LumiPlayerService::class.java).apply { action = LumiPlayerService.ACTION_NEXT })
        call.resolve()
    }

    @PluginMethod
    fun previous(call: PluginCall) {
        startServiceProperly(Intent(context, LumiPlayerService::class.java).apply { action = LumiPlayerService.ACTION_PREV })
        call.resolve()
    }

    @PluginMethod
    fun seekTo(call: PluginCall) {
        val positionMs = call.getInt("positionMs") ?: return call.reject("positionMs required")
        startServiceProperly(Intent(context, LumiPlayerService::class.java).apply {
            action = LumiPlayerService.ACTION_SEEK
            putExtra("positionMs", positionMs.toLong())
        })
        call.resolve()
    }

    @PluginMethod
    fun getStatus(call: PluginCall) {
        val ret = JSObject()
        ret.put("isPlaying", LumiPlayerService.lastIsPlaying)
        ret.put("positionMs", LumiPlayerService.lastPositionMs)
        ret.put("durationMs", LumiPlayerService.lastDurationMs)
        call.resolve(ret)
    }

    @PluginMethod
    fun setShuffle(call: PluginCall) {
        val enabled = call.getBoolean("enabled") ?: false
        startServiceProperly(Intent(context, LumiPlayerService::class.java).apply {
            action = LumiPlayerService.ACTION_SHUFFLE
            putExtra("enabled", enabled)
        })
        call.resolve()
    }

    @PluginMethod
    fun setRepeat(call: PluginCall) {
        val mode = call.getInt("mode") ?: 0 // 0: off, 1: one, 2: all
        val androidMode = when(mode) {
            1 -> 1 // Player.REPEAT_MODE_ONE
            2 -> 2 // Player.REPEAT_MODE_ALL
            else -> 0 // Player.REPEAT_MODE_OFF
        }
        startServiceProperly(Intent(context, LumiPlayerService::class.java).apply {
            action = LumiPlayerService.ACTION_REPEAT
            putExtra("mode", androidMode)
        })
        call.resolve()
    }
}
