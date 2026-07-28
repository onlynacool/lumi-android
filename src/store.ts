import type { LumiSong, Playlist } from './types';

const PLAYLISTS_KEY = 'lumi_playlists_v1';
const SESSION_KEY = 'lumi_last_session_v1';
const songsKey = (playlistId: string) => `lumi_songs_${playlistId}`;

// Android WebView localStorage keeps this layer platform-neutral and persistent.
// We keep the same keys/data shape as the stable Electron Lumi store.
const storage = {
  async get(key: string): Promise<string | null> {
    return localStorage.getItem(key);
  },
  async set(key: string, value: string): Promise<void> {
    localStorage.setItem(key, value);
  },
  async remove(key: string): Promise<void> {
    localStorage.removeItem(key);
  },
};

export const store = {
  async getLastSession(): Promise<{ queue: LumiSong[]; currentIndex: number } | null> {
    const value = await storage.get(SESSION_KEY);
    return value ? JSON.parse(value) : null;
  },

  async saveLastSession(queue: LumiSong[], currentIndex: number) {
    await storage.set(SESSION_KEY, JSON.stringify({ queue, currentIndex }));
  },

  async getAllPlaylists(): Promise<Playlist[]> {
    const value = await storage.get(PLAYLISTS_KEY);
    return value ? JSON.parse(value) : [];
  },

  async savePlaylist(playlist: Playlist) {
    const all = await this.getAllPlaylists();
    const idx = all.findIndex(p => p.id === playlist.id);
    if (idx >= 0) all[idx] = playlist;
    else all.push(playlist);
    await storage.set(PLAYLISTS_KEY, JSON.stringify(all));
  },

  async deletePlaylist(playlistId: string) {
    const all = await this.getAllPlaylists();
    await storage.set(PLAYLISTS_KEY, JSON.stringify(all.filter(p => p.id !== playlistId)));
    await storage.remove(songsKey(playlistId));
  },

  async getSongs(playlistId: string): Promise<LumiSong[]> {
    const value = await storage.get(songsKey(playlistId));
    return value ? JSON.parse(value) : [];
  },

  async saveSongs(playlistId: string, songs: LumiSong[]) {
    await storage.set(songsKey(playlistId), JSON.stringify(songs));
  },
};
