import { GOOGLE_DRIVE_API_KEY } from '../../driveConfig';
import type { LumiSong } from '../../types';

export async function fetchDriveFolder(folderId: string) {
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${folderId}?key=${GOOGLE_DRIVE_API_KEY}`, {
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  });
  const data = await response.json();
  if (data.error) throw new Error(data.error.message);
  return data;
}

export async function fetchAllDriveFiles(folderId: string) {
  let allFiles: any[] = [];
  let nextPageToken = '';
  do {
    const url = `https://www.googleapis.com/drive/v3/files?q='${folderId}'+in+parents+and+trashed=false&fields=nextPageToken,files(id,name,mimeType,modifiedTime,size)&pageSize=1000&key=${GOOGLE_DRIVE_API_KEY}${nextPageToken ? `&pageToken=${nextPageToken}` : ''}`;
    const response = await fetch(url, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });
    const data = await response.json();
    if (data.error) throw new Error(data.error.message);
    allFiles = [...allFiles, ...(data.files ?? [])];
    nextPageToken = data.nextPageToken || '';
  } while (nextPageToken);
  return allFiles;
}

export function driveFilesToSongs(files: any[], album: string): LumiSong[] {
  return files.filter(file => file.mimeType?.startsWith('audio/')).map(file => ({
    id: file.id,
    uri: `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media&key=${GOOGLE_DRIVE_API_KEY}`,
    title: file.name.replace(/\.[^/.]+$/, ''),
    artist: 'Lumi ~ cloud stream', album, cover: null, durationMs: 0,
    dateModified: new Date(file.modifiedTime).getTime(),
    format: file.name.split('.').pop() || 'mp3', isRemote: true
  }));
}
