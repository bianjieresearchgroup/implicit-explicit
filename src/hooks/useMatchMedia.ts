import { useState, useEffect } from 'react';

const useMatchMedia = (mediaQueryString: string) => {
  const [matches, setMatches] = useState<boolean>(false);

  useEffect(() => {
    const mql = window.matchMedia(mediaQueryString);
    setMatches(mql.matches);

    const updateMatches = (e: MediaQueryListEvent) => {
      setMatches(e.matches);
    };

    mql.addEventListener('change', updateMatches);

    return () => {
      mql.removeEventListener('change', updateMatches);
    };
  }, [mediaQueryString]);

  return matches;
};

export { useMatchMedia };
