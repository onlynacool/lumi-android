import { useEffect } from 'react';
import { store } from '../store';
import type { LumiSong } from '../types';

export function useSessionPersistence(queue: LumiSong[], currentIndex: number) {
  useEffect(() => {
    if (queue.length > 0 && currentIndex >= 0) {
      void store.saveLastSession(queue, currentIndex);
    }
  }, [queue, currentIndex]);
}
