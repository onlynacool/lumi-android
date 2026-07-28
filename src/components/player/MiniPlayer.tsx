import { ListMusic, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import type { LumiSong } from '../../types';
import ArtThumb from '../artwork/ArtThumb';

type Props = {
  song: LumiSong;
  currentCover: string | null;
  defaultArts: string[];
  progress: number;
  duration: number;
  isPlaying: boolean;
  brandBg: string;
  onOpenNowPlaying: () => void;
  onOpenQueue: () => void;
  onPrevious: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onSeek: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

export default function MiniPlayer({
  song,
  currentCover,
  defaultArts,
  progress,
  duration,
  isPlaying,
  brandBg,
  onOpenNowPlaying,
  onOpenQueue,
  onPrevious,
  onTogglePlay,
  onNext,
  onSeek,
}: Props) {
  const percent = duration ? (progress / duration) * 100 : 0;

  return (
    <div onClick={onOpenNowPlaying} className="fixed bottom-0 left-0 right-0 min-h-[76px] pb-[env(safe-area-inset-bottom)] bg-black/95 border-t border-white/5 backdrop-blur-xl flex items-center px-3 cursor-pointer z-40 animate-in slide-in-from-bottom duration-500">
      <div className="absolute top-0 left-0 right-0 z-30 group" onClick={(e) => e.stopPropagation()}>
        <input
          type="range"
          min={0}
          max={duration || 100}
          value={Math.min(progress, duration || 100)}
          onChange={onSeek}
          aria-label="Seek through current song"
          className="lumi-mini-seek block w-full h-[5px] appearance-none cursor-pointer bg-transparent"
          style={{ background: `linear-gradient(to right, #22d3ee 0%, #22d3ee ${percent}%, #27272a ${percent}%, #27272a 100%)` }}
        />
      </div>

      <div className="flex items-center gap-3 flex-1 overflow-hidden">
        <ArtThumb cover={song.cover || currentCover} songId={song.id} defaultArts={defaultArts} className="w-12 h-12 rounded-lg object-cover shadow-lg border border-white/5 flex-shrink-0" />
        <div className="truncate">
          <h4 className="text-sm font-bold truncate pr-4">{song.title}</h4>
          <p className="text-xs text-zinc-500 font-black truncate">{song.artist}</p>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
        <button onClick={onOpenQueue} className="w-9 h-9 flex items-center justify-center rounded-full text-zinc-500 hover:text-white hover:bg-white/5 transition-all active:scale-95" title="Queue">
          <ListMusic size={21} />
        </button>
        <button onClick={onPrevious} className="hidden min-[430px]:flex w-9 h-9 items-center justify-center rounded-full text-zinc-300 hover:text-white hover:bg-white/5 transition-all active:scale-90" title="Previous song">
          <SkipBack size={21} fill="currentColor" />
        </button>
        <button onClick={onTogglePlay} className={`w-11 h-11 rounded-full flex items-center justify-center ${brandBg} text-black shadow-[0_8px_24px_rgba(34,211,238,0.12)] hover:scale-105 active:scale-95 transition-transform`} title={isPlaying ? 'Pause' : 'Play'}>
          {isPlaying ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" className="ml-0.5" />}
        </button>
        <button onClick={onNext} className="hidden min-[430px]:flex w-9 h-9 items-center justify-center rounded-full text-zinc-300 hover:text-white hover:bg-white/5 transition-all active:scale-90" title="Next song">
          <SkipForward size={21} fill="currentColor" />
        </button>
      </div>
    </div>
  );
}
