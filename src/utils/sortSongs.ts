import type { LumiSong } from '../types';

export type SongSortOrder = { field: 'name' | 'date'; direction: 'asc' | 'desc' };

export function sortSongs(songs: LumiSong[], order: SongSortOrder) {
  return [...songs].sort((a, b) => {
    if (order.field === 'name') {
      const aName = a.title.toLowerCase();
      const bName = b.title.toLowerCase();
      return order.direction === 'asc' ? aName.localeCompare(bName) : bName.localeCompare(aName);
    }
    const aDate = a.dateModified || 0;
    const bDate = b.dateModified || 0;
    return order.direction === 'asc' ? aDate - bDate : bDate - aDate;
  });
}
