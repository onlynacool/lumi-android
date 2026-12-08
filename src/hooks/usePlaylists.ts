import { useCallback, useEffect, useMemo, useState } from 'react';
import type React from 'react';
import { LumiAudio, type LumiSong } from '../types';
import { store } from '../store';
import type { Playlist } from '../types';
import { fileToBase64, searchSongs, sortSongs } from '../utils';
import {
  fetchAllDriveFiles,
  fetchDriveFolder,
  driveFilesToSongs,
} from '../services/drive/driveService';

export type SortOrder = {
  field: 'name' | 'date';
  direction: 'asc' | 'desc';
};

export function usePlaylists() {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [activeView, setActiveView] = useState<'home' | 'playlist'>('home');
  const [currentPlaylist, setCurrentPlaylist] = useState<Playlist | null>(null);
  const [currentSongs, setCurrentSongs] = useState<LumiSong[]>([]);
  const [sortOrder, setSortOrder] = useState<SortOrder>({
    field: 'name',
    direction: 'asc',
  });
  const [playlistScroll, setPlaylistScroll] = useState(0);
  const [playlistSearch, setPlaylistSearch] = useState('');

  const [isProcessing, setIsProcessing] = useState(false);
  const [processStatus, setProcessStatus] = useState('');
  const [driveUrl, setDriveUrl] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCover, setEditCover] = useState<string | null>(null);

  const loadPlaylists = useCallback(async () => {
    setPlaylists(await store.getAllPlaylists());
  }, []);

  useEffect(() => {
    void loadPlaylists();
  }, [loadPlaylists]);

  const sortedSongs = useMemo(
    () => sortSongs(currentSongs, sortOrder),
    [currentSongs, sortOrder]
  );

  const searchedSongs = useMemo(
    () => searchSongs(sortedSongs, playlistSearch),
    [sortedSongs, playlistSearch]
  );

  const localPlaylists = useMemo(
    () => playlists.filter(p => !p.type || p.type === 'local'),
    [playlists]
  );

  const drivePlaylists = useMemo(
    () => playlists.filter(p => p.type === 'drive'),
    [playlists]
  );

  const connectFolder = useCallback(async () => {
    try {
      setIsProcessing(true);
      setProcessStatus('Opening folder picker...');
      const folder = await LumiAudio.pickFolder();

      setProcessStatus('Scanning for audio files...');
      const { songs } = await LumiAudio.scanFolder({ uri: folder.uri });

      if (songs.length === 0) {
        alert('No supported audio files found in that folder.');
        return;
      }

      const playlist: Playlist = {
        id: folder.uri,
        name: folder.name || 'New Playlist',
        folderUri: folder.uri,
        cover: songs.find(song => song.cover)?.cover ?? null,
        createdAt: Date.now(),
        type: 'local',
      };

      await store.savePlaylist(playlist);
      await store.saveSongs(playlist.id, songs);
      await loadPlaylists();
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  }, [loadPlaylists]);

  const connectDrive = useCallback(async () => {
    if (!driveUrl) {
      alert('Please paste a Drive folder link');
      return;
    }

    const match = driveUrl.match(/[-\w]{25,}/);
    const folderId = match ? match[0] : null;

    if (!folderId) {
      alert('Invalid Drive folder link');
      return;
    }

    try {
      setIsProcessing(true);
      setProcessStatus('Connecting to Drive...');
      const folderData = await fetchDriveFolder(folderId);

      setProcessStatus('Fetching all songs...');
      const allFiles = await fetchAllDriveFiles(folderId);
      const audioFiles = allFiles.filter((file: any) =>
        file.mimeType.startsWith('audio/')
      );

      if (audioFiles.length === 0) {
        alert('No audio files found in that Drive folder.');
        return;
      }

      const songs = driveFilesToSongs(audioFiles, folderData.name);
      const playlist: Playlist = {
        id: folderId,
        name: folderData.name,
        folderUri: driveUrl,
        cover: null,
        createdAt: Date.now(),
        type: 'drive',
      };

      await store.savePlaylist(playlist);
      await store.saveSongs(playlist.id, songs);
      await loadPlaylists();
      setDriveUrl('');
    } catch (error: any) {
      alert(`Drive Error: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  }, [driveUrl, loadPlaylists]);

  const rescanPlaylist = useCallback(async (playlist: Playlist) => {
    setIsProcessing(true);
    setProcessStatus('Refreshing...');

    try {
      let songs: LumiSong[];

      if (playlist.type === 'drive') {
        const match = playlist.folderUri.match(/[-\w]{25,}/);
        const folderId = match ? match[0] : null;
        if (!folderId) throw new Error('Invalid link');

        const allFiles = await fetchAllDriveFiles(folderId);
        songs = driveFilesToSongs(allFiles, playlist.name);
      } else {
        const { valid } = await LumiAudio.verifyFolderAccess({
          uri: playlist.folderUri,
        });

        if (!valid) {
          alert('Access lost. Please reconnect folder.');
          return;
        }

        const scanResult = await LumiAudio.scanFolder({
          uri: playlist.folderUri,
        });
        songs = scanResult.songs;
      }

      await store.saveSongs(playlist.id, songs);
      setCurrentSongs(songs); // Force update state directly
    } catch (error: any) {
      alert(error.message);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const openPlaylist = useCallback(async (playlist: Playlist) => {
    setCurrentPlaylist(playlist);
    setCurrentSongs(await store.getSongs(playlist.id));
    setActiveView('playlist');
  }, []);

  const startEditing = useCallback(() => {
    if (!currentPlaylist) return;
    setIsEditing(true);
    setEditName(currentPlaylist.name);
    setEditCover(currentPlaylist.cover);
  }, [currentPlaylist]);

  const saveEdits = useCallback(async () => {
    if (!currentPlaylist) return;

    const updated: Playlist = {
      ...currentPlaylist,
      name: editName.trim() || currentPlaylist.name,
      cover: editCover,
    };

    await store.savePlaylist(updated);
    setCurrentPlaylist(updated);
    await loadPlaylists();
    setIsEditing(false);
  }, [currentPlaylist, editName, editCover, loadPlaylists]);

  const cancelEdits = useCallback(() => {
    setIsEditing(false);
    setEditCover(null);
  }, []);

  const handleCoverUpload = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      setEditCover(await fileToBase64(file));
    },
    []
  );

  const deletePlaylist = useCallback(
    async (playlist: Playlist, event: React.MouseEvent) => {
      event.stopPropagation();
      if (!confirm(`Remove "${playlist.name}"?`)) return;
      await store.deletePlaylist(playlist.id);
      await loadPlaylists();
    },
    [loadPlaylists]
  );

  const returnToLibrary = useCallback(() => {
    setActiveView('home');
    setPlaylistScroll(0);
    setPlaylistSearch('');
    setIsEditing(false);
  }, []);

  return {
    activeView,
    currentPlaylist,
    currentSongs,
    sortOrder,
    setSortOrder,
    playlistScroll,
    setPlaylistScroll,
    playlistSearch,
    setPlaylistSearch,
    isProcessing,
    processStatus,
    driveUrl,
    setDriveUrl,
    isEditing,
    editName,
    setEditName,
    sortedSongs,
    searchedSongs,
    localPlaylists,
    drivePlaylists,
    connectFolder,
    connectDrive,
    rescanPlaylist,
    openPlaylist,
    startEditing,
    saveEdits,
    cancelEdits,
    handleCoverUpload,
    deletePlaylist,
    returnToLibrary,
  };
}
