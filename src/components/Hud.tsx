import { useEffect, useRef, useState } from "react";
import { icon } from "../art/tiles";

import { formatClock } from "../game/rush";
import { useCountUp } from "../motion/useCountUp";
import { useAudioSettings } from "../hooks/useAudioSettings";
import { SoundPanel } from "./SoundPanel";
import { Sprite } from "./Sprite";

type Props = {
  day: number;
  /** Open-shop time left, in ms. 0 = closed to new customers. */
  timeLeft: number;
  score: number;
  canPause: boolean;
  onPause: () => void;
};

export function Hud({ day, timeLeft, score, canPause, onPause }: Props) {
  const closed = timeLeft <= 0;
  const hurry = !closed && timeLeft <= 30_000;
  const shown = useCountUp(score);
  const { muted } = useAudioSettings();
  // The speaker opens a small sound panel; a click anywhere else closes it.
  const [open, setOpen] = useState(false);
  const soundRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!soundRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <header className="hud hud-font">
      <button
        className="hud-icon"
        onClick={onPause}
        disabled={!canPause}
        aria-label="Jeda"
      >
        <Sprite sprite={icon("pause")} scale={2} />
      </button>
      <span className="hud-pill">HARI {day}</span>
      <span
        className={`hud-clock ${hurry ? "hurry" : ""} ${closed ? "closed" : ""}`}
        aria-label="Sisa waktu buka"
      >
        <Sprite sprite={icon("clock")} scale={2} />
        {closed ? "TUTUP" : formatClock(timeLeft)}
      </span>
      <span className="hud-score">
        <Sprite sprite={icon("coin")} scale={2} />
        {shown}
      </span>
      <div className="hud-sound" ref={soundRef}>
        <button
          className="hud-icon"
          onClick={() => setOpen(!open)}
          aria-label="Pengaturan suara"
          aria-expanded={open}
        >
          <Sprite sprite={icon(muted ? "soundOff" : "soundOn")} scale={2} />
        </button>
        {open && (
          <div className="sound-pop" role="dialog" aria-label="Suara">
            <SoundPanel />
          </div>
        )}
      </div>
    </header>
  );
}
