export function getDefaultArt(id: string | undefined, list: string[]) {
  if (!id || list.length === 0) return list[0] || '/logo.png';
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return list[Math.abs(hash) % list.length];
}
