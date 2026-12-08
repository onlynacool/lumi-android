import { ChevronLeft, Cloud, Edit2, Image as ImageIcon, Music, Play, Search, Shuffle, X } from 'lucide-react';
import type { LumiSong } from '../types';
import type { Playlist } from '../types';
import ArtThumb from '../components/artwork/ArtThumb';

export type SongSortOrder = {
  field: 'name' | 'date';
  direction: 'asc' | 'desc';
};

type Props = {
  playlist: Playlist;
  playlistScroll: number;
  sortedSongs: LumiSong[];
  searchedSongs: LumiSong[];
  currentPlayingSong: LumiSong | null;
  isPlaying: boolean;
  isEditing: boolean;
  isProcessing: boolean;
  editName: string;
  playlistSearch: string;
  sortOrder: SongSortOrder;
  defaultArts: string[];
  brandText: string;
  brandBg: string;
  isOnline: boolean;
  onBack: () => void;
  onRefresh: () => void;
  onScroll: (scrollTop: number) => void;
  onStartEditing: () => void;
  onEditNameChange: (value: string) => void;
  onCoverUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onSaveEdits: () => void;
  onCancelEdits: () => void;
  onPlaySong: (songs: LumiSong[], index: number) => void;
  onShufflePlay: () => void;
  onSearchChange: (value: string) => void;
  onSortChange: (sortOrder: SongSortOrder) => void;
};

export default function PlaylistView({
  playlist,
  playlistScroll,
  sortedSongs,
  searchedSongs,
  currentPlayingSong,
  isPlaying,
  isEditing,
  isProcessing,
  editName,
  playlistSearch,
  sortOrder,
  defaultArts,
  brandText,
  brandBg,
  isOnline,
  onBack,
  onRefresh,
  onScroll,
  onStartEditing,
  onEditNameChange,
  onCoverUpload,
  onSaveEdits,
  onCancelEdits,
  onPlaySong,
  onShufflePlay,
  onSearchChange,
  onSortChange,
}: Props) {
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
      <div className={`fixed top-0 left-0 right-0 z-30 transition-all duration-300 px-4 pt-[calc(8px+env(safe-area-inset-top))] pb-3 flex items-center gap-3 ${playlistScroll > 150 ? 'bg-zinc-950/90 backdrop-blur-xl border-b border-white/5' : 'bg-transparent'}`}>
        <button onClick={onBack} className="p-2 -ml-2 text-zinc-400 hover:text-white transition-colors flex-shrink-0" title="Back to Library">
          <ChevronLeft size={28} />
        </button>
        <div className="flex-1 min-w-0 flex flex-col items-center">
          <h2 className={`font-black truncate transition-all duration-300 w-full text-center ${playlistScroll > 150 ? 'opacity-100 translate-y-0 text-lg' : 'opacity-0 -translate-y-4 text-base'}`}>
            {playlist.name}
          </h2>
          {playlist.type === 'drive' && (
            <div className={`flex items-center gap-1 mt-0.5 transition-opacity duration-300 ${playlistScroll > 150 ? 'opacity-100' : 'opacity-0'}`}>
              <div className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              <span className="text-[8px] font-black uppercase text-zinc-500">{isOnline ? 'Drive Connected' : 'No Connection'}</span>
            </div>
          )}
        </div>
        <button
          onClick={onRefresh}
          disabled={isProcessing}
          className={`ml-auto text-[10px] font-bold border border-zinc-800 rounded-full px-4 py-1.5 flex-shrink-0 transition-colors ${isProcessing ? 'text-cyan-400 bg-cyan-900/20' : 'text-zinc-400 bg-zinc-900/50 hover:bg-zinc-800'}`}
        >
          {isProcessing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div onScroll={(e) => onScroll(e.currentTarget.scrollTop)} className="flex-1 overflow-y-auto scroll-smooth touch-pan-y" style={{ WebkitOverflowScrolling: 'touch' }}>
        <div className="relative w-full pt-24 px-4 pb-6 flex flex-col items-center overflow-hidden">
          <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-full h-full opacity-20 pointer-events-none transition-opacity duration-500 ${brandBg} blur-[100px] rounded-full`} style={{ opacity: Math.max(0, 0.2 - playlistScroll / 1000) }} />

          <div className="transition-all duration-300 ease-out flex flex-col items-center w-full" style={{ opacity: Math.max(0, 1 - playlistScroll / 250), transform: `scale(${Math.max(0.7, 1 - playlistScroll / 1000)}) translateY(${playlistScroll * 0.2}px)` }}>
            <div className="w-48 h-48 md:w-64 md:h-64 rounded-2xl overflow-hidden bg-zinc-800 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center justify-center relative group border border-white/10 mb-8">
              <ArtThumb cover={playlist.cover} songId={playlist.id} defaultArts={defaultArts} />
              {isEditing && (
                <label className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2 cursor-pointer opacity-100">
                  <ImageIcon size={28} />
                  <span className="text-xs font-semibold">Choose photo</span>
                  <input type="file" accept="image/*" className="hidden" onChange={onCoverUpload} />
                </label>
              )}
            </div>

            <div className="text-center w-full px-4">
              {isEditing ? (
                <div className="flex flex-col gap-3 max-w-md mx-auto">
                  <input value={editName} onChange={e => onEditNameChange(e.target.value)} className="bg-zinc-800 text-2xl font-black rounded-md px-3 py-2 outline-none border border-zinc-700 text-center" />
                  <div className="flex gap-2 justify-center">
                    <button onClick={onSaveEdits} className={`${brandBg} text-black px-5 py-2 rounded-full font-bold text-sm shadow-lg`}>Save</button>
                    <button onClick={onCancelEdits} className="bg-zinc-800 border border-zinc-700 px-5 py-2 rounded-full font-bold text-sm">Cancel</button>
                  </div>
                </div>
              ) : (
                <h1 onClick={onStartEditing} className="text-3xl font-black mb-3 cursor-pointer hover:underline truncate inline-flex items-center gap-3 group">
                  {playlist.name}
                  <Edit2 size={20} className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h1>
              )}
              <p className="text-zinc-400 text-sm font-bold tracking-wide uppercase opacity-60">
                {sortedSongs.length} songs · {playlist.type === 'drive' ? 'Cloud' : 'Local'}
              </p>
            </div>
          </div>
        </div>

        <div className={`sticky top-[76px] z-20 px-4 py-3 flex items-center gap-2 flex-wrap transition-colors duration-300 ${playlistScroll > 320 ? 'bg-zinc-950/95 backdrop-blur-md border-b border-white/5' : 'bg-transparent'}`}>
          <button onClick={() => sortedSongs.length > 0 && onPlaySong(sortedSongs, 0)} className={`w-12 h-12 ${brandBg} rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-xl active:scale-95`}>
            <Play size={26} className="text-black ml-1" fill="currentColor" />
          </button>
          <button onClick={onShufflePlay} className="w-10 h-10 bg-zinc-900 border border-zinc-800 rounded-full flex items-center justify-center hover:bg-zinc-800 transition-colors shadow-lg active:scale-95">
            <Shuffle size={22} className={brandText} />
          </button>

          <div className="relative flex-1 min-w-[150px]">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600 pointer-events-none"/>
            <input type="text" value={playlistSearch} onChange={(e) => onSearchChange(e.target.value)} placeholder="Search songs..." spellCheck={false} className="w-full h-11 pl-11 pr-10 rounded-full bg-[#101010] border border-white/10 text-sm font-semibold text-zinc-200 placeholder:text-zinc-600 outline-none transition-all focus:border-cyan-500/40 focus:bg-[#131313] focus:ring-2 focus:ring-cyan-500/5" />
            {playlistSearch && (
              <button type="button" onClick={() => onSearchChange('')} className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-zinc-600 hover:text-white hover:bg-white/5 transition-all" title="Clear search">
                <X size={15} />
              </button>
            )}
          </div>

          <div className="ml-auto shrink-0">
            <select
              value={`${sortOrder.field}-${sortOrder.direction}`}
              onChange={(e) => {
                const [field, direction] = e.target.value.split('-') as [SongSortOrder['field'], SongSortOrder['direction']];
                onSortChange({ field, direction });
              }}
              className="bg-zinc-900/80 border border-zinc-800 text-[10px] font-black tracking-tighter uppercase text-zinc-400 rounded-full px-4 py-2 outline-none focus:border-cyan-500/50 transition-colors"
            >
              <option value="name-asc">A-Z</option>
              <option value="name-desc">Z-A</option>
              <option value="date-desc">Newest</option>
              <option value="date-asc">Oldest</option>
            </select>
          </div>
        </div>

        <div className="px-2 pt-2 pb-[calc(120px+env(safe-area-inset-bottom))] space-y-1 relative z-10">
          {searchedSongs.map((song) => {
            const isCurrent = currentPlayingSong?.id === song.id;
            const songIndex = sortedSongs.findIndex(item => item.id === song.id);

            return (
              <div key={song.id} onClick={() => onPlaySong(sortedSongs, songIndex)} className={`flex items-center gap-4 p-3 rounded-xl cursor-pointer hover:bg-white/5 transition-all group ${isCurrent ? 'bg-cyan-500/10' : ''}`}>
                <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-zinc-800 border border-white/5 relative">
                  <ArtThumb cover={song.cover} songId={song.id} defaultArts={defaultArts} />
                  {isCurrent && isPlaying && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <div className="flex gap-0.5 items-end h-4">
                        <div className="w-0.5 bg-cyan-400 animate-music-bar-1" />
                        <div className="w-0.5 bg-cyan-400 animate-music-bar-2" />
                        <div className="w-0.5 bg-cyan-400 animate-music-bar-3" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="truncate flex-1">
                  <p className={`font-bold truncate text-sm ${isCurrent ? brandText : 'text-zinc-100'}`}>{song.title}</p>
                  <p className="text-xs text-zinc-500 font-medium truncate">{song.artist || 'Unknown Artist'}</p>
                </div>

                {song.isRemote && <Cloud size={14} className="text-zinc-700 flex-shrink-0" />}
                <span className="text-[10px] tracking-wider uppercase text-zinc-600 font-black">{song.format}</span>
              </div>
            );
          })}

          {playlistSearch.trim() && searchedSongs.length === 0 && (
            <div className="py-20 text-center">
              <Search size={30} className="mx-auto mb-4 text-zinc-700" />
              <p className="text-zinc-400 font-bold">No songs found</p>
              <p className="text-zinc-600 text-sm mt-1">No matches for "{playlistSearch}"</p>
              <button type="button" onClick={() => onSearchChange('')} className="mt-5 px-5 py-2 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-400 hover:text-white hover:border-zinc-700 transition-all">
                Clear search
              </button>
            </div>
          )}

          {!playlistSearch.trim() && sortedSongs.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 opacity-20">
              <Music size={64} />
              <p className="mt-4 font-bold">No songs found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
