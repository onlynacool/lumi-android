import { ChevronLeft, Music } from 'lucide-react';
import type { LumiSong } from '../../types';
import ArtThumb from '../artwork/ArtThumb';

function QueueSidebar({
  isQueueOpen,
  queue,
  currentIndex,
  repeatMode,
  onClose,
  onPlaySong,
  BRAND_TEXT,
  defaultArts
}: {
  isQueueOpen: boolean;
  queue: LumiSong[];
  currentIndex: number;
  repeatMode: number;
  onClose: () => void;
  onPlaySong: (songs: LumiSong[], index: number) => void;
  BRAND_TEXT: string;
  defaultArts: string[];
}) {
  const nowPlaying =
    currentIndex >= 0 && currentIndex < queue.length
      ? queue[currentIndex]
      : null;

  const nextUp =
    currentIndex < 0
      ? queue
      : repeatMode === 2
        ? [
            ...queue.slice(currentIndex + 1),
            ...queue.slice(0, currentIndex)
          ]
        : queue.slice(currentIndex + 1);

  return (
    <div
      className={`fixed top-0 right-0 bottom-0 w-full max-w-full bg-[#080808]/98 z-[60] shadow-[-24px_0_80px_rgba(0,0,0,0.55)] transition-transform duration-500 ease-out border-l border-white/5 backdrop-blur-xl ${
        isQueueOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      {/* Header */}
      <div className="min-h-[82px] pt-[env(safe-area-inset-top)] px-5 flex items-center justify-between border-b border-white/5 bg-zinc-900/20">
        <div>
          <h2 className="text-2xl font-black tracking-tight">Queue</h2>
          <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-600 font-black mt-1">
            {nextUp.length} {nextUp.length === 1 ? 'track' : 'tracks'} up next{repeatMode === 2 ? ' · Repeat All' : ''}
          </p>
        </div>

        <button
          onClick={onClose}
          className="w-10 h-10 flex items-center justify-center rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-all active:scale-95"
          title="Close queue"
        >
          <ChevronLeft size={24} className="rotate-180" />
        </button>
      </div>

      {/* Scrollable queue body */}
      <div className="flex-1 h-[calc(100%-82px)] overflow-y-auto px-3 pt-5 pb-[calc(110px+env(safe-area-inset-bottom))]">
        {queue.length === 0 ? (
          <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center opacity-30">
            <Music size={48} />
            <p className="text-sm font-bold mt-4">Queue is empty</p>
          </div>
        ) : (
          <>
            {/* NOW PLAYING */}
            {nowPlaying && (
              <section className="mb-7">
                <p className="px-1 mb-3 text-[10px] uppercase tracking-[0.18em] text-zinc-500 font-black">
                  Now Playing
                </p>

                <button
                  type="button"
                  onClick={() => onPlaySong(queue, currentIndex)}
                  className="w-full text-left flex items-center gap-4 p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 shadow-[0_12px_35px_rgba(0,0,0,0.18)] hover:bg-cyan-500/[0.14] transition-all"
                >
                  <div className="w-14 h-14 rounded-xl bg-zinc-800 overflow-hidden border border-white/10 flex-shrink-0 shadow-lg">
                    <ArtThumb
                      cover={nowPlaying.cover}
                      songId={nowPlaying.id}
                      defaultArts={defaultArts}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-black truncate ${BRAND_TEXT}`}>
                      {nowPlaying.title}
                    </p>
                    <p className="text-[11px] text-zinc-300 font-semibold truncate mt-1">
                      {nowPlaying.artist || 'Unknown Artist'}
                    </p>
                  </div>

                  <div className="flex items-end gap-[2px] h-4 px-1" aria-hidden="true">
                    <span className="w-[2px] h-2 bg-cyan-400 rounded-full animate-music-bar-1" />
                    <span className="w-[2px] h-4 bg-cyan-400 rounded-full animate-music-bar-2" />
                    <span className="w-[2px] h-3 bg-cyan-400 rounded-full animate-music-bar-3" />
                  </div>
                </button>
              </section>
            )}

            {/* NEXT UP */}
            <section>
              <div className="px-1 mb-3 flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500 font-black">
                  Next Up
                </p>
                <span className="text-[10px] text-zinc-700 font-black">
                  {nextUp.length}
                </span>
              </div>

              {nextUp.length === 0 ? (
                <div className="rounded-2xl border border-white/5 bg-white/[0.02] px-5 py-8 text-center">
                  <Music size={24} className="mx-auto text-zinc-700" />
                  <p className="text-xs font-bold text-zinc-600 mt-3">
                    End of queue
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {nextUp.map((song, offset) => {
                    const actualIndex =
                      repeatMode === 2 && currentIndex >= 0
                        ? (currentIndex + 1 + offset) % queue.length
                        : currentIndex + 1 + offset;

                    return (
                      <button
                        type="button"
                        key={`${song.id}-${actualIndex}`}
                        onClick={() => onPlaySong(queue, actualIndex)}
                        className="w-full text-left flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 transition-all group active:scale-[0.99]"
                      >
                        <div className="w-11 h-11 rounded-lg bg-zinc-800 overflow-hidden border border-white/5 flex-shrink-0">
                          <ArtThumb
                            cover={song.cover}
                            songId={song.id}
                            defaultArts={defaultArts}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-zinc-200 group-hover:text-white truncate transition-colors">
                            {song.title}
                          </p>
                          <p className="text-[10px] text-zinc-400 group-hover:text-zinc-300 font-semibold truncate mt-0.5">
                            {song.artist || 'Unknown Artist'}
                          </p>
                        </div>

                        <span className="text-[9px] uppercase tracking-wider text-zinc-500 group-hover:text-zinc-300 font-black flex-shrink-0">
                          {song.format}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}


export default QueueSidebar;
