import type React from 'react';
import { LumiAudio, type LumiSong } from '../../types';
import type { Playlist } from '../../types';
import type { DefaultArtPool } from '../../hooks/useDefaultArtwork';
import QueueSidebar from '../queue/QueueSidebar';
import MiniPlayer from './MiniPlayer';
import NowPlayingView from './NowPlayingView';

type Props = {
  queue: LumiSong[];
  currentIndex: number;
  currentPlayingSong: LumiSong | null;
  currentPlaylist: Playlist | null;
  currentCover: string | null;
  defaultArts: DefaultArtPool;
  playbackState: number;
  isQueueOpen: boolean;
  isFullScreen: boolean;
  isVinylMode: boolean;
  isPlaying: boolean;
  progress: number;
  duration: number;
  shuffleMode: boolean;
  repeatMode: number;
  brandBg: string;
  brandText: string;
  onCloseQueue: () => void;
  onOpenQueue: () => void;
  onCloseFullScreen: () => void;
  onOpenFullScreen: () => void;
  onToggleVinyl: () => void;
  onTogglePlay: () => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onPlaySong: (songs: LumiSong[], index: number) => void;
  onSeek: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

export default function composePlayerSurfaces({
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
  brandBg,
  brandText,
  onCloseQueue,
  onOpenQueue,
  onCloseFullScreen,
  onOpenFullScreen,
  onToggleVinyl,
  onTogglePlay,
  onToggleShuffle,
  onToggleRepeat,
  onPlaySong,
  onSeek,
}: Props) {
  const previous = () => void LumiAudio.previous();
  const next = () => void LumiAudio.next();

  return {
    overlays: (
      <>
        <QueueSidebar
          isQueueOpen={isQueueOpen}
          queue={queue}
          currentIndex={currentIndex}
          repeatMode={repeatMode}
          onClose={onCloseQueue}
          onPlaySong={onPlaySong}
          BRAND_TEXT={brandText}
          defaultArts={defaultArts.static}
        />

        <NowPlayingView
          isOpen={isFullScreen}
          song={currentPlayingSong}
          playlist={currentPlaylist}
          currentCover={currentCover}
          defaultArts={defaultArts.animated}
          playbackState={playbackState}
          isVinylMode={isVinylMode}
          isPlaying={isPlaying}
          progress={progress}
          duration={duration}
          shuffleMode={shuffleMode}
          repeatMode={repeatMode}
          queueLength={queue.length}
          brandBg={brandBg}
          brandText={brandText}
          onClose={onCloseFullScreen}
          onOpenQueue={onOpenQueue}
          onToggleVinyl={onToggleVinyl}
          onPrevious={previous}
          onTogglePlay={onTogglePlay}
          onNext={next}
          onToggleShuffle={onToggleShuffle}
          onToggleRepeat={onToggleRepeat}
          onSeek={onSeek}
        />
      </>
    ),
    player: currentPlayingSong ? (
      <MiniPlayer
        song={currentPlayingSong}
        currentCover={currentCover}
        defaultArts={defaultArts.static}
        progress={progress}
        duration={duration}
        isPlaying={isPlaying}
        brandBg={brandBg}
        onOpenNowPlaying={onOpenFullScreen}
        onOpenQueue={onOpenQueue}
        onPrevious={previous}
        onTogglePlay={onTogglePlay}
        onNext={next}
        onSeek={onSeek}
      />
    ) : null,
  };
}
