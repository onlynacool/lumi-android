import React from 'react';
import CatPet from './CatPet';
import HomeView from './views/HomeView';
import PlaylistView from './views/PlaylistView';
import DesktopLayout from './layouts/DesktopLayout';
import { useDefaultArtwork } from './hooks/useDefaultArtwork';
import { useSessionPersistence } from './hooks/useSessionPersistence';
import { usePlayback } from './hooks/usePlayback';
import { usePlaylists } from './hooks/usePlaylists';
import { useQueue } from './hooks/useQueue';
import { usePlayerUI } from './hooks/usePlayerUI';
import { useCurrentArtwork } from './hooks/useCurrentArtwork';
import { BRAND_BG, BRAND_TEXT } from './config/theme';
import composePlayerSurfaces from './components/player/composePlayerSurfaces';

export default function App() {
  const defaultArts = useDefaultArtwork();

  const {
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
  } = usePlaylists();

  const {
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
  } = usePlayback();

  const {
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
  } = usePlayerUI();

  const currentCover = useCurrentArtwork(currentPlayingSong);

  const {
    toggleShuffle,
    shufflePlay,
  } = useQueue({
    queue,
    setQueue,
    currentIndex,
    setCurrentIndex,
    currentPlayingSong,
    shuffleMode,
    setShuffleMode,
    sortedSongs,
    currentSongs,
  });

  const handleSeek = async (e: React.ChangeEvent<HTMLInputElement>) => {
    await seekTo(Number(e.target.value));
  };

  const playerSurfaces = composePlayerSurfaces({
    queue,
    currentIndex,
    currentPlayingSong,
    currentPlaylist,
    currentCover,
    defaultArts,
    playbackState,
    isQueueOpen,
    isFullScreen,
    isVinylMode,
    isPlaying,
    progress,
    duration,
    shuffleMode,
    repeatMode,
    brandBg: BRAND_BG,
    brandText: BRAND_TEXT,
    onCloseQueue: closeQueue,
    onOpenQueue: openQueue,
    onCloseFullScreen: closeFullScreen,
    onOpenFullScreen: openFullScreen,
    onToggleVinyl: toggleVinylMode,
    onTogglePlay: togglePlay,
    onToggleShuffle: toggleShuffle,
    onToggleRepeat: toggleRepeat,
    onPlaySong: playSong,
    onSeek: handleSeek,
  });

  React.useEffect(() => {
  const app = (window as any).Capacitor?.Plugins?.App;

  if (!app?.addListener) return;

  const listener = app.addListener(
    "backButton",
    () => {
      const result = handleBackAction(activeView);

      switch (result) {
        case "handled":
          return;

        case "go-home":
          returnToLibrary();
          return;

        case "warn-exit":
          console.log("Press back again to exit");
          return;

        case "exit":
          app.exitApp?.();
          return;
      }
    }
  );

  return () => {
    listener?.remove?.();
  };
}, [activeView, handleBackAction, returnToLibrary]);

  // Android system media controls are owned by LumiPlayerService/MediaSession.
  // Desktop taskbar and keyboard integrations intentionally do not run in this project.

  useSessionPersistence(queue, currentIndex);

  return (
    <DesktopLayout
      overlays={playerSurfaces.overlays}
      player={playerSurfaces.player}
      //floating={<CatPet />}
    >
      {activeView === 'home' && (
        <HomeView
          localPlaylists={localPlaylists}
          drivePlaylists={drivePlaylists}
          defaultArts={defaultArts.static}
          driveUrl={driveUrl}
          isProcessing={isProcessing}
          processStatus={processStatus}
          brandText={BRAND_TEXT}
          brandBg={BRAND_BG}
          isOnline={isOnline}
          onDriveUrlChange={setDriveUrl}
          onConnectFolder={connectFolder}
          onConnectDrive={connectDrive}
          onOpenPlaylist={openPlaylist}
          onDeletePlaylist={deletePlaylist}
        />
      )}

      {activeView === 'playlist' && currentPlaylist && (
        <PlaylistView
          playlist={currentPlaylist}
          playlistScroll={playlistScroll}
          sortedSongs={sortedSongs}
          searchedSongs={searchedSongs}
          currentPlayingSong={currentPlayingSong}
          isPlaying={isPlaying}
          isEditing={isEditing}
          isProcessing={isProcessing}
          editName={editName}
          playlistSearch={playlistSearch}
          sortOrder={sortOrder}
          defaultArts={defaultArts.static}
          brandText={BRAND_TEXT}
          brandBg={BRAND_BG}
          isOnline={isOnline}
          onBack={returnToLibrary}
          onRefresh={() => void rescanPlaylist(currentPlaylist)}
          onScroll={setPlaylistScroll}
          onStartEditing={startEditing}
          onEditNameChange={setEditName}
          onCoverUpload={handleCoverUpload}
          onSaveEdits={saveEdits}
          onCancelEdits={cancelEdits}
          onPlaySong={playSong}
          onShufflePlay={shufflePlay}
          onSearchChange={setPlaylistSearch}
          onSortChange={setSortOrder}
        />
      )}
    </DesktopLayout>
  );
}
