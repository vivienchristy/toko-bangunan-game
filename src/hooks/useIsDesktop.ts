import { useEffect, useState } from "react";

/** Wide and tall enough to lay the shop out around the counter instead of the phone's tabs. */
const QUERY = "(min-width: 1024px) and (min-height: 640px)";

export function useIsDesktop() {
  const [desktop, setDesktop] = useState(() => window.matchMedia(QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const on = () => setDesktop(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desktop;
}
