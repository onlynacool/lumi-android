import type React from 'react';
import { useCallback, useRef } from 'react';
import { LumiAudio, type LumiSong } from '../types';
import { shuffled } from '../utils';

type QueueControllerArgs = {
  queue: LumiSong[];
  setQueue: React.Dispatch<React.SetStateAction<LumiSong[]>>;
  currentIndex: number;
  setCurrentIndex: React.Dispatch<React.SetStateAction<number>>;
  currentPlayingSong: LumiSong | null;
  shuffleMode: boolean;
  setShuffleMode: React.Dispatch<React.SetStateAction<boolean>>;
  sortedSongs: LumiSong[];
  currentSongs: LumiSong[];
};

export function useQueue({
  queue,
  setQueue,
  currentIndex,
  setCurrentIndex,
  currentPlayingSong,
  shuffleMode,
  setShuffleMode,
  sortedSongs,
  currentSongs,
}: QueueControllerArgs) {
  const originalQueueRef = useRef<LumiSong[]>([]);

  const toggleShuffle = useCallback(async () => {
    const newMode = !shuffleMode;

    if (currentIndex < 0 || queue.length === 0 || !currentPlayingSong) {
      setShuffleMode(newMode);
      await LumiAudio.setShuffle({ enabled: newMode });
      return;
    }

    if (newMode) {
      const playlistSource =
        sortedSongs.length > 0 &&
        sortedSongs.some(song => song.id === currentPlayingSong.id)
          ? [...sortedSongs]
          : [...queue];

      originalQueueRef.current = [...playlistSource];

      const allOtherSongs = playlistSource.filter(
        song => song.id !== currentPlayingSong.id
      );

      const shuffledQueue = [
        currentPlayingSong,
        ...shuffled(allOtherSongs),
      ];

      setQueue(shuffledQueue);
      setCurrentIndex(0);

      await LumiAudio.updateQueue({
        songs: shuffledQueue,
        index: 0,
      });
    } else {
      const capturedOriginal = originalQueueRef.current;
      const sortedContainsCurrent = sortedSongs.some(
        song => song.id === currentPlayingSong.id
      );

      const restoredQueue =
        sortedSongs.length > 0 && sortedContainsCurrent
          ? [...sortedSongs]
          : capturedOriginal.length > 0
            ? [...capturedOriginal]
            : [...queue];

      const restoredIndex = restoredQueue.findIndex(
        song => song.id === currentPlayingSong.id
      );
      const safeIndex = restoredIndex >= 0 ? restoredIndex : 0;

      setQueue(restoredQueue);
      setCurrentIndex(safeIndex);

      await LumiAudio.updateQueue({
        songs: restoredQueue,
        index: safeIndex,
      });

      originalQueueRef.current = [];
    }

    setShuffleMode(newMode);
    await LumiAudio.setShuffle({ enabled: newMode });
  }, [
    currentIndex,
    currentPlayingSong,
    queue,
    setCurrentIndex,
    setQueue,
    setShuffleMode,
    shuffleMode,
    sortedSongs,
  ]);

  const shufflePlay = useCallback(async () => {
    if (currentSongs.length === 0) return;

    const shuffledSongs = shuffled(currentSongs);
    setQueue(shuffledSongs);
    setCurrentIndex(0);

    await LumiAudio.setPlaylist({
      songs: shuffledSongs,
      index: 0,
    });
  }, [currentSongs, setCurrentIndex, setQueue]);

  return {
    toggleShuffle,
    shufflePlay,
  };
}
