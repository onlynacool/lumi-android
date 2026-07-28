import { getDefaultArt } from '../../utils/artwork';

type Props = { cover: string | null; songId?: string; defaultArts: string[]; className?: string; alt?: string };

export default function ArtThumb({ cover, songId, defaultArts, className = 'w-full h-full', alt = '' }: Props) {
  const fallback = getDefaultArt(songId, defaultArts);
  return <img src={cover || fallback} alt={alt} className={`object-cover ${className}`} onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallback; }} />;
}
