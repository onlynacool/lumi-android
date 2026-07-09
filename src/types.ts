import { registerPlugin } from '@capacitor/core';

export interface LumiSong {
  id: string;        // stable id (content uri string, hashed)
  uri: string;        // content:// uri or https:// drive link
  title: string;
  artist: string;
  album: string;
  cover: string | null; // data:image/...;base64,...
  durationMs: number;
  dateModified: number;
  format: string;     // mp3, flac, wav, m4a, ogg, aac...
  isRemote?: boolean; // Flag for Google Drive songs
}

export interface LumiFolder {
  uri: string;
  name: string;
}

export interface LumiAudioPlugin {
  /** Opens Android's native folder picker (SAF) and persists read permission across app restarts. */
  pickFolder(): Promise<LumiFolder>;

  /** Recursively scans a previously-picked folder for audio files and reads embedded tags/art. */
  scanFolder(options: { uri: string }): Promise<{ songs: LumiSong[] }>;

  /** Re-checks that a previously granted folder permission is still valid. */
  verifyFolderAccess(options: { uri: string }): Promise<{ valid: boolean }>;

  /** Starts/loads a track in the native ExoPlayer-backed background service (gapless, lossless). */
  play(options: { uri: string; title: string; artist: string; cover: string | null }): Promise<void>;
  setPlaylist(options: { songs: LumiSong[]; index: number; autoPlay?: boolean }): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  seekTo(options: { positionMs: number }): Promise<void>;
  setShuffle(options: { enabled: boolean }): Promise<void>;
  setRepeat(options: { mode: number }): Promise<void>;
  getArtwork(options: { uri: string }): Promise<{ cover?: string }>;
  getStatus(): Promise<{ isPlaying: boolean; positionMs: number; durationMs: number; currentIndex: number; shuffleMode: boolean; repeatMode: number }>;

  addListener(
    eventName: 'playbackStatus',
    listenerFunc: (data: { isPlaying: boolean; positionMs: number; durationMs: number; currentIndex: number; shuffleMode: boolean; repeatMode: number }) => void
  ): Promise<{ remove: () => void }>;

  addListener(
    eventName: 'trackEnded',
    listenerFunc: () => void
  ): Promise<{ remove: () => void }>;

  /** Fired when user taps next/prev on the lock-screen / notification media controls. */
  addListener(
    eventName: 'remoteNext' | 'remotePrev',
    listenerFunc: () => void
  ): Promise<{ remove: () => void }>;
}

export const LumiAudio = registerPlugin<LumiAudioPlugin>('LumiAudio');
