import { useEffect, useState } from 'react';

// The current time, refreshed every `ms`. null until the page is running in a browser,
// so the pre-rendered HTML and the first browser render match.
export function useNow(ms = 1000) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
