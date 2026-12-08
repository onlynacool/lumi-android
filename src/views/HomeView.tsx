import { Cloud, Monitor, Trash2, UploadCloud, MoreVertical } from 'lucide-react';
import type { Playlist } from '../types';
import ArtThumb from '../components/artwork/ArtThumb';
import { useState, useRef, useEffect } from 'react';

type Props = {
  localPlaylists: Playlist[];
  drivePlaylists: Playlist[];
  defaultArts: string[];
  driveUrl: string;
  isProcessing: boolean;
  processStatus: string;
  brandText: string;
  brandBg: string;
  isOnline: boolean;
  onDriveUrlChange: (value: string) => void;
  onConnectFolder: () => void;
  onConnectDrive: () => void;
  onOpenPlaylist: (playlist: Playlist) => void;
  onDeletePlaylist: (playlist: Playlist, event: React.MouseEvent) => void;
};

export default function HomeView({
  localPlaylists,
  drivePlaylists,
  defaultArts,
  driveUrl,
  isProcessing,
  processStatus,
  brandText,
  brandBg,
  isOnline,
  onDriveUrlChange,
  onConnectFolder,
  onConnectDrive,
  onOpenPlaylist,
  onDeletePlaylist,
}: Props) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen]);

  return (
    <main className="absolute inset-0 overflow-y-auto scroll-smooth touch-pan-y px-4 pt-[calc(20px+env(safe-area-inset-top))] pb-[calc(110px+env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3 mb-8 relative">
        <img src="./logo.png" alt="Lumi" className="w-14 h-14 rounded-2xl object-cover shadow-lg" />
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h1 className="text-4xl font-black leading-tight">Lumi</h1>

            <div className="flex items-center gap-2" ref={menuRef}>
              <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10`}>
                <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">{isOnline ? 'Cloud Sync' : 'Offline'}</span>
              </div>

              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
              >
                <MoreVertical size={16} className="text-zinc-300" />
              </button>

              {/* Dropdown Menu */}
              <div className={`absolute top-full right-0 mt-2 w-64 bg-[#111] border border-white/10 rounded-2xl p-3 shadow-2xl z-50 transition-all origin-top-right ${isMenuOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0 pointer-events-none'}`}>
                <div className="flex flex-col gap-3">
                  <div className="bg-zinc-900/50 rounded-xl p-3 border border-white/5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-8 h-8 bg-zinc-800 rounded-full flex items-center justify-center"><Monitor size={14} className="text-white" /></div>
                      <div>
                        <h3 className="text-xs font-bold">Local Storage</h3>
                        <p className="text-[9px] text-zinc-500">Device folders</p>
                      </div>
                    </div>
                    <button onClick={() => { onConnectFolder(); setIsMenuOpen(false); }} disabled={isProcessing} className="w-full py-2 rounded-lg font-bold bg-white/5 hover:bg-white/10 border border-white/5 text-[11px] flex items-center justify-center gap-2 transition-colors">
                      <UploadCloud size={14} className={brandText} />
                      {isProcessing && processStatus.includes('Folder') ? '...' : 'Select Folder'}
                    </button>
                  </div>

                  <div className="bg-zinc-900/50 rounded-xl p-3 border border-white/5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-8 h-8 bg-zinc-800 rounded-full flex items-center justify-center"><Cloud size={14} className={brandText} /></div>
                      <div>
                        <h3 className="text-xs font-bold">Google Drive</h3>
                        <p className="text-[9px] text-zinc-500">Cloud streaming</p>
                      </div>
                    </div>
                    <input
                      type="text"
                      placeholder="Paste folder link..."
                      value={driveUrl}
                      onChange={e => onDriveUrlChange(e.target.value)}
                      className="w-full bg-black/50 border border-zinc-800 rounded-lg px-3 py-2 mb-2 text-[10px] outline-none focus:border-cyan-500/50"
                    />
                    <button onClick={() => { onConnectDrive(); setIsMenuOpen(false); }} disabled={isProcessing} className={`w-full py-2 rounded-lg font-bold ${brandBg} text-black text-[11px] flex items-center justify-center transition-opacity hover:opacity-90`}>
                      {isProcessing && processStatus.includes('Drive') ? '...' : 'Connect'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>
          <p className="text-zinc-400 text-sm font-medium">Your Music Companion.</p>
        </div>
      </div>

      {localPlaylists.length > 0 && (
        <section className="mb-10">
          <h2 className="text-xl font-black mb-6 px-1">Local Playlists</h2>
          <div className="grid grid-cols-2 gap-3">
            {localPlaylists.map(pl => (
              <div key={pl.id} onClick={() => onOpenPlaylist(pl)} className="bg-zinc-900/50 hover:bg-zinc-800 rounded-2xl p-3 cursor-pointer transition-all group relative border border-white/5 active:scale-[0.97]">
                <button onClick={(e) => onDeletePlaylist(pl, e)} className="absolute top-3 right-3 bg-black/80 rounded-full p-2 opacity-70 active:opacity-100 transition-opacity z-10"><Trash2 size={16} /></button>
                <div className="aspect-square w-full rounded-xl overflow-hidden bg-zinc-800 mb-4 shadow-xl"><ArtThumb cover={pl.cover} songId={pl.id} defaultArts={defaultArts} alt={pl.name} /></div>
                <p className="font-bold text-sm truncate">{pl.name}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {drivePlaylists.length > 0 && (
        <section className="mb-10">
          <h2 className="text-xl font-black mb-6 px-1 flex items-center gap-2"><Cloud size={20} className={brandText}/> Drive Playlists</h2>
          <div className="grid grid-cols-2 gap-3">
            {drivePlaylists.map(pl => (
              <div key={pl.id} onClick={() => onOpenPlaylist(pl)} className="bg-zinc-900/50 hover:bg-zinc-800 rounded-2xl p-3 cursor-pointer transition-all group relative border border-white/5 active:scale-[0.97]">
                <button onClick={(e) => onDeletePlaylist(pl, e)} className="absolute top-3 right-3 bg-black/80 rounded-full p-2 opacity-70 active:opacity-100 transition-opacity z-10"><Trash2 size={16} /></button>
                <div className="aspect-square w-full rounded-xl overflow-hidden bg-zinc-800 mb-4 shadow-xl flex items-center justify-center relative">
                  <ArtThumb cover={pl.cover} songId={pl.id} defaultArts={defaultArts} alt={pl.name} />
                  {!pl.cover && <div className="absolute inset-0 flex items-center justify-center bg-black/20"><Cloud size={48} className="text-white/20" /></div>}
                </div>
                <p className="font-bold text-sm truncate">{pl.name}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
