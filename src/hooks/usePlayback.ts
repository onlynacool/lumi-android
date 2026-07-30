import { useCallback, useEffect, useRef, useState } from 'react';
import { LumiAudio, type LumiSong } from '../types';
import { store } from '../store';

export function usePlayback() {
  const [queue, setQueue] = useState<LumiSong[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffleMode, setShuffleMode] = useState(false);
  const [repeatMode, setRepeatMode] = useState(2);
  const [playbackState, setPlaybackState] = useState(1);
  const [isOnline, setIsOnline] = useState(true);

  const queueRef = useRef(queue);
  const currentIndexRef = useRef(currentIndex);

  useEffect(() => { queueRef.current = queue; }, [queue]);
  useEffect(() => { currentIndexRef.current = currentIndex; }, [currentIndex]);

  const currentPlayingSong =
    currentIndex >= 0 ? queue[currentIndex] ?? null : null;

  useEffect(() => {
    // Restore the previous queue only when nothing has initialized playback yet.
    void store.getLastSession().then(session => {
      if (
        session &&
        session.queue.length > 0 &&
        queueRef.current.length === 0
      ) {
        setQueue(session.queue);
        setCurrentIndex(session.currentIndex);
        void LumiAudio.setPlaylist({
          songs: session.queue,
          index: session.currentIndex,
          autoPlay: false,
        });
      }
    });

    const statusListener = LumiAudio.addListener('playbackStatus', data => {
      setIsPlaying(data.isPlaying);
      setProgress(data.positionMs);
      setDuration(data.durationMs);

      if (
        data.currentIndex !== -1 &&
        data.currentIndex !== currentIndexRef.current
      ) {
        const song = queueRef.current[data.currentIndex];
        if (song) setCurrentIndex(data.currentIndex);
      }

      setShuffleMode(data.shuffleMode);
      setRepeatMode(data.repeatMode);
      setPlaybackState(data.playbackState ?? 1);
    });

    const checkNet = async () => {
      try {
        const { online } = await LumiAudio.checkConnectivity();
        setIsOnline(online);
      } catch { setIsOnline(false); }
    };
    const netInterval = setInterval(checkNet, 10000);
    void checkNet();

    const endedListener = LumiAudio.addListener(
      'trackEnded',
      () => { void LumiAudio.next(); }
    );
    const nextListener = LumiAudio.addListener(
      'remoteNext',
      () => { void LumiAudio.next(); }
    );
    const prevListener = LumiAudio.addListener(
      'remotePrev',
      () => { void LumiAudio.previous(); }
    );

    return () => {
      clearInterval(netInterval);
      void statusListener.then(listener => listener.remove());
      void endedListener.then(listener => listener.remove());
      void nextListener.then(listener => listener.remove());
      void prevListener.then(listener => listener.remove());
    };
  }, []);

  const playSong = useCallback(async (songs: LumiSong[], index: number) => {
    setQueue(songs);
    setCurrentIndex(index);
    await LumiAudio.setPlaylist({ songs, index, autoPlay: true });
  }, []);

  const togglePlay = useCallback(async () => {
    if (currentIndex < 0) return;
    if (isPlaying) await LumiAudio.pause();
    else await LumiAudio.resume();
  }, [currentIndex, isPlaying]);

  const toggleRepeat = useCallback(async () => {
    let nextMode = 0;
    if (repeatMode === 0) nextMode = 2;
    else if (repeatMode === 2) nextMode = 1;
    else if (repeatMode === 1) nextMode = 0;
    await LumiAudio.setRepeat({ mode: nextMode });
  }, [repeatMode]);

  const seekTo = useCallback(async (positionMs: number) => {
    setProgress(positionMs);
    await LumiAudio.seekTo({ positionMs });
  }, []);

  return {
    queue,
    setQueue,
    currentIndex,
    setCurrentIndex,
    currentPlayingSong,
    isPlaying,
    progress,
    duration,
    shuffleMode,
    setShuffleMode,
    repeatMode,
    playbackState,
    isOnline,
    playSong,
    togglePlay,
    toggleRepeat,
    seekTo,
  };
}
