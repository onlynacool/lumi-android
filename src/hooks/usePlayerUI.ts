import { useCallback, useRef, useState } from 'react';

export function usePlayerUI() {
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isVinylMode, setIsVinylMode] = useState(false);
  const lastBackPressRef = useRef(0);
  const [backPressedAt, setBackPressedAt] = useState(0);

  const closeQueue = useCallback(() => setIsQueueOpen(false), []);
  const openQueue = useCallback(() => setIsQueueOpen(true), []);
  const toggleQueue = useCallback(() => setIsQueueOpen(open => !open), []);

  const closeFullScreen = useCallback(() => setIsFullScreen(false), []);
  const openFullScreen = useCallback(() => setIsFullScreen(true), []);
  const toggleFullScreen = useCallback(
    () => setIsFullScreen(open => !open),
    []
  );

  const toggleVinylMode = useCallback(
    () => setIsVinylMode(enabled => !enabled),
    []
  );
  
  const handleBackAction = useCallback(
  (activeView: 'home' | 'playlist') => {
    if (isQueueOpen) {
      setIsQueueOpen(false);
      return 'handled';
    }

    if (isFullScreen) {
      setIsFullScreen(false);
      return 'handled';
    }

    if (activeView === 'playlist') {
      return 'go-home';
    }

    const now = Date.now();

    if (now - lastBackPressRef.current < 2000) {
      return 'exit';
    }

    lastBackPressRef.current = now;

    return 'warn-exit';
  },
  [isQueueOpen, isFullScreen]
);

  return {
    isQueueOpen,
    isFullScreen,
    isVinylMode,
    closeQueue,
    openQueue,
    toggleQueue,
    closeFullScreen,
    openFullScreen,
    toggleFullScreen,
    toggleVinylMode,
    handleBackAction,
  };
}
