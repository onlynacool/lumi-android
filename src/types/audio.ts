export interface LumiSong {
  id: string;
  uri: string;
  title: string;
  artist: string;
  album: string;
  cover: string | null;
  durationMs: number;
  dateModified: number;
  format: string;
  isRemote?: boolean;
}

export interface LumiFolder {
  uri: string;
  name: string;
}

export interface LumiAudioPlugin {
  pickFolder(): Promise<LumiFolder>;

  scanFolder(options: { uri: string }): Promise<{ songs: LumiSong[] }>;

  verifyFolderAccess(options: { uri: string }): Promise<{ valid: boolean }>;

  play(options: {
    uri: string;
    title: string;
    artist: string;
    cover: string | null;
  }): Promise<void>;

  setPlaylist(options: {
    songs: LumiSong[];
    index: number;
    autoPlay?: boolean;
  }): Promise<void>;

  updateQueue(options: {
    songs: LumiSong[];
    index: number;
  }): Promise<void>;

  pause(): Promise<void>;
  resume(): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;

  seekTo(options: { positionMs: number }): Promise<void>;
  setShuffle(options: { enabled: boolean }): Promise<void>;
  setRepeat(options: { mode: number }): Promise<void>;

  getArtwork(options: { uri: string }): Promise<{ cover?: string | null }>;
  clearCache(): Promise<void>;
  checkConnectivity(): Promise<{ online: boolean }>;

  getStatus(): Promise<{
    isPlaying: boolean;
    positionMs: number;
    durationMs: number;
    currentIndex: number;
    shuffleMode: boolean;
    repeatMode: number;
    playbackState: number;
  }>;

  addListener(
    eventName: 'playbackStatus',
    listenerFunc: (data: {
      isPlaying: boolean;
      positionMs: number;
      durationMs: number;
      currentIndex: number;
      shuffleMode: boolean;
      repeatMode: number;
      playbackState: number;
    }) => void
  ): Promise<{ remove: () => void }>;

  addListener(
    eventName: 'trackEnded',
    listenerFunc: () => void
  ): Promise<{ remove: () => void }>;

  addListener(
    eventName: 'remoteNext' | 'remotePrev',
    listenerFunc: () => void
  ): Promise<{ remove: () => void }>;
}

