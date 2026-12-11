import { animate } from "motion";
import { useEffect, useRef, useState } from "react";
import { DUR, EASE } from "./tokens";

/** A number that counts from its previous value (or `from`) to `target`. */
export function useCountUp(target: number, from?: number) {
  const [value, setValue] = useState(from ?? target);
  const prev = useRef(from ?? target);

  useEffect(() => {
    const controls = animate(prev.current, target, {
      duration: DUR.count,
      ease: EASE.reveal,
      onUpdate: (v) => setValue(Math.round(v)),
    });
    prev.current = target;
    return () => controls.stop();
  }, [target]);

  return value;
}
