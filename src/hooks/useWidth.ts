import { useEffect, useState, type RefObject } from "react";

/** The element's current size in CSS pixels, kept up to date as it resizes. */
export function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    read();
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** The element's current width in CSS pixels. */
export const useWidth = (ref: RefObject<HTMLElement | null>) => useSize(ref).w;
