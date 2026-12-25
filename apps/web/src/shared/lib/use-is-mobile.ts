import { useEffect, useState } from 'react';

const mobile = '(max-width: 767px)';

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(mobile).matches);
  useEffect(() => {
    const media = window.matchMedia(mobile);
    const update = () => setIsMobile(media.matches);
    media.addEventListener('change', update);
    update();
    return () => media.removeEventListener('change', update);
  }, []);
  return isMobile;
}
