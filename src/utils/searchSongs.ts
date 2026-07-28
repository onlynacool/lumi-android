import type { LumiSong } from '../types';

export function searchSongs(songs: LumiSong[], search: string) {
  const query = search.trim().toLowerCase();
  if (!query) return songs;
  return songs.filter(song => [song.title, song.artist, song.album, song.format]
    .some(value => (value ?? '').toLowerCase().includes(query)));
}
