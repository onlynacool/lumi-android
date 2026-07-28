import { useEffect, useState } from 'react';
import { LumiAudio, type LumiSong } from '../types';

export function useCurrentArtwork(song: LumiSong | null) {
  const [currentCover, setCurrentCover] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!song) {
      setCurrentCover(null);
      return () => {
        cancelled = true;
      };
    }

    if (song.cover || song.isRemote) {
      setCurrentCover(song.cover);
      return () => {
        cancelled = true;
      };
    }

    void LumiAudio.getArtwork({ uri: song.uri })
      .then(result => {
        if (!cancelled) setCurrentCover(result.cover ?? null);
      })
      .catch(error => {
        console.error('Failed to load current artwork:', error);
        if (!cancelled) setCurrentCover(null);
      });

    return () => {
      cancelled = true;
    };
  }, [song]);

  return currentCover;
}
