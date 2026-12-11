import { useEffect, useState } from 'react';

export interface ViewportOrientationState {
  isLandscape: boolean;
  isCompactHeight: boolean;
  width: number;
  height: number;
}

function measureOrientation(): ViewportOrientationState {
  if (typeof window === 'undefined') {
    return { isLandscape: true, isCompactHeight: false, width: 1280, height: 720 };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const mediaLandscape = window.matchMedia?.('(orientation: landscape)').matches ?? width > height;
  const isLandscape = width > height || mediaLandscape;
  const isCompactHeight = height <= 500;
  return { isLandscape, isCompactHeight, width, height };
}

export function useOrientation(): ViewportOrientationState {
  const [state, setState] = useState<ViewportOrientationState>(measureOrientation);

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setState((prev) => {
          const next = measureOrientation();
          if (
            prev.isLandscape === next.isLandscape &&
            prev.isCompactHeight === next.isCompactHeight &&
            prev.width === next.width &&
            prev.height === next.height
          ) {
            return prev;
          }
          return next;
        });
      });
    };

    const mql = window.matchMedia?.('(orientation: landscape)');
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    mql?.addEventListener?.('change', sync);
    window.screen?.orientation?.addEventListener?.('change', sync);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      mql?.removeEventListener?.('change', sync);
      window.screen?.orientation?.removeEventListener?.('change', sync);
    };
  }, []);

  return state;
}
