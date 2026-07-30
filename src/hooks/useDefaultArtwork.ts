import { useEffect, useState } from 'react';

export interface DefaultArtPool {
  static: string[];
  animated: string[];
}

export function useDefaultArtwork() {
  const [defaultArts, setDefaultArts] = useState<DefaultArtPool>({
    static: ['/logo.png'],
    animated: ['/logo.png'],
  });

  useEffect(() => {
    let cancelled = false;

    const discover = async () => {
      const staticFound: string[] = [];
      const animatedFound: string[] = [];
      const extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

      for (let i = 1; i <= 100; i += 1) {
        let matchedAtLeastOne = false;
        for (const ext of extensions) {
          const path = `/default album/default-art-${i}.${ext}`;
          try {
            const response = await fetch(path, { method: 'HEAD' });
            if (response.ok) {
              matchedAtLeastOne = true;
              if (ext === 'gif') {
                animatedFound.push(path);
              } else {
                staticFound.push(path);
              }
            }
          } catch {}
        }
        if (!matchedAtLeastOne) break;
      }

      if (!cancelled) {
        setDefaultArts({
          static: staticFound.length > 0 ? staticFound : ['/logo.png'],
          animated: animatedFound.length > 0 ? animatedFound : (staticFound.length > 0 ? staticFound : ['/logo.png']),
        });
      }
    };

    void discover();
    return () => { cancelled = true; };
  }, []);

  return defaultArts;
}
