import { useState, useEffect } from 'react';

export type Breakpoint = 'mobile' | 'tablet' | 'desktop';

const BREAKPOINTS = { mobile: 0, tablet: 640, desktop: 1024 };

export function useBreakpoint(): Breakpoint {
  const [bp, setBp] = useState<Breakpoint>(() => {
    if (typeof window === 'undefined') return 'desktop';
    const w = window.innerWidth;
    if (w >= BREAKPOINTS.desktop) return 'desktop';
    if (w >= BREAKPOINTS.tablet) return 'tablet';
    return 'mobile';
  });

  useEffect(() => {
    const handler = () => {
      const w = window.innerWidth;
      setBp(w >= BREAKPOINTS.desktop ? 'desktop' : w >= BREAKPOINTS.tablet ? 'tablet' : 'mobile');
    };
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  return bp;
}

export function useIsMobile() {
  return useBreakpoint() === 'mobile';
}