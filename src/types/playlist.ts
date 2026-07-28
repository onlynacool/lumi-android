export interface Playlist {
  id: string;
  name: string;
  folderUri: string;
  cover: string | null; // user-uploaded cover, data:image base64
  createdAt: number;
  type?: 'local' | 'drive';
}
