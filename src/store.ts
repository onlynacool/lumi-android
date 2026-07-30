import type { LumiSong, Playlist } from './types';

const PLAYLISTS_KEY = 'lumi_playlists_v1';
const SESSION_KEY = 'lumi_last_session_v1';
const songsKey = (playlistId: string) => `lumi_songs_${playlistId}`;

// Android WebView IndexedDB provides much larger storage quota than localStorage.
// We keep the same keys/data shape as the stable Electron Lumi store.
const DB_NAME = 'LumiDatabase';
const STORE_NAME = 'LumiStore';

const getDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const storage = {
  async get(key: string): Promise<string | null> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  },
  async set(key: string, value: string): Promise<void> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(value, key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },
  async remove(key: string): Promise<void> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },
};

// Migration from localStorage to IndexedDB
const migrate = async () => {
  const MIGRATION_KEY = 'lumi_db_migrated_v1';
  try {
    const isMigrated = localStorage.getItem(MIGRATION_KEY);
    if (isMigrated) return;

    console.log('Migrating localStorage to IndexedDB...');
    const keysToMigrate: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('lumi_')) {
        keysToMigrate.push(key);
      }
    }

    for (const key of keysToMigrate) {
      const value = localStorage.getItem(key);
      if (value) {
        await storage.set(key, value);
        // Remove from localStorage to free up space immediately
        localStorage.removeItem(key);
      }
    }

    // Now that we've cleared space, setting the migration flag should not fail.
    localStorage.setItem(MIGRATION_KEY, 'true');
    console.log('Migration complete.');
  } catch (e) {
    console.error('Migration failed:', e);
    // Even if it fails, we want to try to clear some space if we hit quota
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
       localStorage.removeItem(PLAYLISTS_KEY); // Emergency clear of the most likely culprit
    }
  }
};

// Start migration immediately
void migrate();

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
