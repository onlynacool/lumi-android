import { Preferences } from '@capacitor/preferences';
import { LumiSong } from './types';

export interface Playlist {
  id: string;
  name: string;
  folderUri: string;
  cover: string | null; // user-uploaded cover, data:image base64
  createdAt: number;
  type?: 'local' | 'drive';
}

const PLAYLISTS_KEY = 'lumi_playlists_v1';
const SESSION_KEY = 'lumi_last_session_v1';
const songsKey = (playlistId: string) => `lumi_songs_${playlistId}`;

export const store = {
  async getLastSession(): Promise<{ queue: LumiSong[], currentIndex: number } | null> {
    const { value } = await Preferences.get({ key: SESSION_KEY });
    return value ? JSON.parse(value) : null;
  },

  async saveLastSession(queue: LumiSong[], currentIndex: number) {
    await Preferences.set({
      key: SESSION_KEY,
      value: JSON.stringify({ queue, currentIndex })
    });
  },

  async getAllPlaylists(): Promise<Playlist[]> {
    const { value } = await Preferences.get({ key: PLAYLISTS_KEY });
    return value ? JSON.parse(value) : [];
  },

  async savePlaylist(playlist: Playlist) {
    const all = await this.getAllPlaylists();
    const idx = all.findIndex(p => p.id === playlist.id);
    if (idx >= 0) all[idx] = playlist; else all.push(playlist);
    await Preferences.set({ key: PLAYLISTS_KEY, value: JSON.stringify(all) });
  },

  async deletePlaylist(playlistId: string) {
    const all = await this.getAllPlaylists();
    const filtered = all.filter(p => p.id !== playlistId);
    await Preferences.set({ key: PLAYLISTS_KEY, value: JSON.stringify(filtered) });
    await Preferences.remove({ key: songsKey(playlistId) });
  },

  async getSongs(playlistId: string): Promise<LumiSong[]> {
    const { value } = await Preferences.get({ key: songsKey(playlistId) });
    return value ? JSON.parse(value) : [];
  },

  async saveSongs(playlistId: string, songs: LumiSong[]) {
    await Preferences.set({ key: songsKey(playlistId), value: JSON.stringify(songs) });
  }
};
