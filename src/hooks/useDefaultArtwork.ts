import { useEffect, useState } from 'react';

export function useDefaultArtwork() {
  const [defaultArts, setDefaultArts] = useState<string[]>(['/logo.png']);

  useEffect(() => {
    let cancelled = false;

    const discover = async () => {
      const found: string[] = [];
      const extensions = ['gif', 'png', 'jpg', 'jpeg', 'webp'];

      // Capacitor serves public/ as normal web assets. Probe the numbered Lumi
      // artwork files so Android keeps the same deterministic fallback-art system.
      for (let i = 1; i <= 100; i += 1) {
        let match: string | null = null;
        for (const ext of extensions) {
          const path = `/default album/default-art-${i}.${ext}`;
          try {
            const response = await fetch(path, { method: 'HEAD' });
            if (response.ok) {
              match = path;
              break;
            }
          } catch {}
        }
        if (!match) break;
        found.push(match);
      }

      if (!cancelled && found.length > 0) setDefaultArts(found);
    };

    void discover();
    return () => { cancelled = true; };
  }, []);

  return defaultArts;
}
