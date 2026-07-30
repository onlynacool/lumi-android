import { ChevronDown, ListMusic, Music, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward } from 'lucide-react';
import type { LumiSong } from '../../types';
import type { Playlist } from '../../types';
import ArtThumb from '../artwork/ArtThumb';
import { formatTime } from '../../utils';

type Props = {
  isOpen: boolean;
  song: LumiSong | null;
  playlist: Playlist | null;
  currentCover: string | null;
  defaultArts: string[];
  playbackState: number;
  isVinylMode: boolean;
  isPlaying: boolean;
  progress: number;
  duration: number;
  shuffleMode: boolean;
  repeatMode: number;
  queueLength: number;
  brandBg: string;
  brandText: string;
  onClose: () => void;
  onOpenQueue: () => void;
  onToggleVinyl: () => void;
  onPrevious: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onSeek: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

export default function NowPlayingView({
  isOpen,
  song: currentPlayingSong,
  playlist: currentPlaylist,
  currentCover,
  defaultArts,
  playbackState,
  isVinylMode,
  isPlaying,
  progress,
  duration,
  shuffleMode,
  repeatMode,
  queueLength,
  brandBg,
  brandText,
  onClose,
  onOpenQueue,
  onToggleVinyl,
  onPrevious,
  onTogglePlay,
  onNext,
  onToggleShuffle,
  onToggleRepeat,
  onSeek,
}: Props) {
  const queue = { length: queueLength };
  const isFullScreen = isOpen;

  return (
<div className={`fixed inset-0 bg-[#050505] z-50 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${isFullScreen ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className={`absolute -top-40 left-1/2 -translate-x-1/2 w-[70vw] h-[70vw] max-w-[900px] max-h-[900px] opacity-[0.08] pointer-events-none ${brandBg} blur-[160px] rounded-full`} />

        {currentPlayingSong && (
          <div className="relative z-10 h-full min-h-0 flex flex-col">
            <header className="min-h-[72px] shrink-0 px-4 pt-[max(8px,env(safe-area-inset-top))] flex items-center border-b border-white/5 bg-black/20 backdrop-blur-xl">
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.07] flex items-center justify-center transition-all"
                title="Close Now Playing"
              >
                <ChevronDown size={24} />
              </button>

              <div className="flex-1 min-w-0 text-center px-2">
                <p className="text-[10px] uppercase tracking-[0.28em] text-zinc-600 font-black">Now Playing</p>
                <p className="text-xs font-bold text-zinc-300 truncate mt-1">
                  {currentPlaylist?.name || currentPlayingSong.album || 'Lumi'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={onOpenQueue}
                  className="w-10 h-10 rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.07] flex items-center justify-center transition-all"
                  title="Open queue"
                >
                  <ListMusic size={20} />
                </button>
                <button
                  onClick={onToggleVinyl}
                  className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all ${isVinylMode ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400' : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.07]'}`}
                  title="Toggle vinyl mode"
                >
                  <Music size={20} />
                </button>
              </div>
            </header>

            <main className="flex-1 min-h-0 overflow-y-auto">
              <div className="min-h-full w-full max-w-[680px] mx-auto px-5 pt-5 pb-[calc(28px+env(safe-area-inset-bottom))] flex flex-col gap-7">
                <section className="min-w-0 w-full flex items-center justify-center">
                  {isVinylMode ? (
                    <div className="relative w-full max-w-[390px] aspect-square flex items-center justify-center">
                      <div className={`w-[88%] h-[88%] rounded-full bg-zinc-950 shadow-[0_35px_100px_rgba(0,0,0,0.75)] flex items-center justify-center border-[12px] border-[#111] relative overflow-hidden ${isPlaying ? 'animate-spin-slow' : ''}`}>
                        {[...Array(10)].map((_, i) => (
                          <div
                            key={i}
                            className="absolute inset-0 rounded-full border border-white/5 opacity-[0.035]"
                            style={{ margin: `${i * 11}px` }}
                          />
                        ))}
                        <div className="w-[42%] h-[42%] rounded-full overflow-hidden border-8 border-[#080808] bg-zinc-900 relative z-10">
                          <ArtThumb
                            cover={currentPlayingSong.cover || currentCover}
                            songId={currentPlayingSong.id}
                            defaultArts={defaultArts}
                          />
                        </div>
                        <div className="absolute w-5 h-5 bg-[#050505] rounded-full border border-white/10 shadow-lg z-20" />
                      </div>

                      {/* Vinyl tonearm */}
<div
  className={`
    absolute
    top-[5%]
    right-[1%]
    w-[34%]
    h-[58%]
    pointer-events-none
    origin-[82%_12%]
    transition-transform
    duration-1000
    ease-out
    ${isPlaying ? 'rotate-[4deg]' : 'rotate-[-12deg]'}
  `}
>
  {/* Pivot housing */}
  <div
    className="
      absolute
      top-0
      right-[10%]
      w-9
      h-9
      rounded-full
      bg-zinc-700
      border-[5px]
      border-zinc-900
      shadow-[0_4px_15px_rgba(0,0,0,0.7)]
      z-30
    "
  >
    <div
      className="
        absolute
        inset-[7px]
        rounded-full
        bg-zinc-400
      "
    />
  </div>

  {/* Single continuous arm */}
  <div
    className="
      absolute
      top-[23px]
      right-[calc(10%+14px)]
      w-[7px]
      h-[76%]
      rounded-full
      bg-gradient-to-b
      from-zinc-300
      via-zinc-400
      to-zinc-600
      shadow-[2px_3px_8px_rgba(0,0,0,0.65)]
      origin-top
      rotate-[8deg]
      z-20
    "
  >
    {/* Arm joint / cartridge connector */}
    <div
      className="
        absolute
        -bottom-[5px]
        left-1/2
        -translate-x-1/2
        w-[8px]
        h-8
        rounded-full
        bg-zinc-500
      "
    />

    {/* Cartridge */}
    <div
      className="
        absolute
        -bottom-[23px]
        left-1/2
        -translate-x-[38%]
        w-12
        h-6
        rounded-[3px]
        bg-gradient-to-b
        from-zinc-300
        to-zinc-500
        border
        border-zinc-600
        shadow-[0_5px_12px_rgba(0,0,0,0.65)]
        rotate-[5deg]
        origin-left
        z-30
      "
    >
                         {/* Stylus */}
                         <div className="absolute bottom-[-9px] left-[72%] w-[2px] h-3 bg-zinc-300 rotate-[8deg] origin-top"/>
                        </div>
                      </div>
                     </div>
                    </div>
                  ) : (
                    <div className="relative w-full max-w-[390px] aspect-square rounded-[24px] overflow-hidden bg-zinc-900 border border-white/10 shadow-[0_40px_120px_rgba(0,0,0,0.65)] group">
                      <ArtThumb
                        cover={currentPlayingSong.cover || currentCover}
                        songId={currentPlayingSong.id}
                        defaultArts={defaultArts}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.025]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-white/[0.025] pointer-events-none" />
                    </div>
                  )}
                </section>

                <section className="min-w-0 w-full">
                  <div className="mb-6">
                    <p className={`text-xs uppercase tracking-[0.24em] font-black ${brandText} mb-3`}>
                      {currentPlayingSong.isRemote ? 'Cloud stream' : 'Local playback'}
                    </p>
                    <h1 className="text-[clamp(1.8rem,8vw,2.7rem)] font-black tracking-[-0.035em] leading-[1.04] text-white break-words">
                      {currentPlayingSong.title}
                    </h1>
                    <p className="text-base font-bold text-zinc-400 mt-3 truncate">
                      {currentPlayingSong.artist || 'Unknown Artist'}
                    </p>
                    {currentPlayingSong.album && (
                      <p className="text-sm text-zinc-600 font-semibold mt-2 truncate">
                        {currentPlayingSong.album}
                      </p>
                    )}
                  </div>

                  <div className="mb-6">
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      value={Math.min(progress, duration || 100)}
                      onChange={onSeek}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full h-2 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-cyan-400"
                      aria-label="Seek through song"
                    />
                    <div className="flex justify-between mt-3 text-[11px] text-zinc-500 font-black tracking-[0.12em]">
                      <span>{formatTime(progress)}</span>
                      <span>-{formatTime(Math.max(0, duration - progress))}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1 mb-7">
                    <button
                      onClick={onToggleShuffle}
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${shuffleMode ? 'bg-cyan-500/10 text-cyan-400' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
                      title="Shuffle"
                    >
                      <Shuffle size={21} />
                    </button>

                    <button
                      onClick={onPrevious}
                      className="w-14 h-14 rounded-full text-white hover:bg-white/5 flex items-center justify-center transition-all active:scale-95"
                      title="Previous"
                    >
                      <SkipBack size={30} fill="currentColor" />
                    </button>

                    <button
                      onClick={onTogglePlay}
                      className={`relative w-[72px] h-[72px] ${brandBg} rounded-full flex items-center justify-center shadow-[0_15px_50px_rgba(34,211,238,0.18)] hover:scale-105 active:scale-95 transition-transform`}
                      title={isPlaying ? 'Pause' : 'Play'}
                    >
                      {playbackState === 2 ? (
                        <div className="w-10 h-10 border-4 border-black/20 border-t-black rounded-full animate-spin" />
                      ) : isPlaying ? (
                        <Pause size={34} className="text-black" fill="currentColor" />
                      ) : (
                        <Play size={34} className="text-black ml-1.5" fill="currentColor" />
                      )}
                    </button>

                    <button
                      onClick={onNext}
                      className="w-14 h-14 rounded-full text-white hover:bg-white/5 flex items-center justify-center transition-all active:scale-95"
                      title="Next"
                    >
                      <SkipForward size={30} fill="currentColor" />
                    </button>

                    <button
                      onClick={onToggleRepeat}
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition-all relative ${repeatMode > 0 ? 'bg-cyan-500/10 text-cyan-400' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
                      title="Repeat"
                    >
                      <Repeat size={21} />
                      {repeatMode === 1 && (
                        <span className="absolute -top-0.5 -right-0.5 bg-cyan-400 text-black text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-[#050505]">
                          1
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-2xl border border-white/5 bg-white/[0.025] px-3 py-3 min-w-0">
                      <p className="text-[9px] uppercase tracking-[0.18em] text-zinc-600 font-black">Format</p>
                      <p className="text-sm text-zinc-300 font-bold mt-1 uppercase truncate">{currentPlayingSong.format || 'Audio'}</p>
                    </div>
                    <div className="rounded-2xl border border-white/5 bg-white/[0.025] px-3 py-3 min-w-0">
                      <p className="text-[9px] uppercase tracking-[0.18em] text-zinc-600 font-black">Repeat</p>
                      <p className="text-sm text-zinc-300 font-bold mt-1 truncate">
                        {repeatMode === 1 ? 'One' : repeatMode === 2 ? 'All' : 'Off'}
                      </p>
                    </div>
                    <button
                      onClick={onOpenQueue}
                      className="text-left rounded-2xl border border-white/5 bg-white/[0.025] active:bg-white/[0.06] px-3 py-3 transition-colors min-w-0"
                    >
                      <p className="text-[9px] uppercase tracking-[0.18em] text-zinc-600 font-black">Up next</p>
                      <p className="text-sm text-zinc-300 font-bold mt-1 truncate">
                        {queue.length > 0 ? `${queue.length} tracks` : 'Queue'}
                      </p>
                    </button>
                  </div>
                </section>
              </div>
            </main>
          </div>
        )}
      </div>
  );
}
