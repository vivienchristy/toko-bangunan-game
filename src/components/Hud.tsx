import { useState } from "react";
import { icon } from "../art/tiles";
import { isMuted, setMuted } from "../audio/sfx";
import { formatClock } from "../game/rush";
import { useCountUp } from "../motion/useCountUp";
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
  const [muted, setMutedState] = useState(isMuted());
  const toggle = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };

  return (
    <header className="hud hud-font">
      <button className="hud-icon" onClick={onPause} disabled={!canPause} aria-label="Jeda">
        <Sprite sprite={icon("pause")} scale={2} />
      </button>
      <span className="hud-pill">HARI {day}</span>
      <span className={`hud-clock ${hurry ? "hurry" : ""} ${closed ? "closed" : ""}`} aria-label="Sisa waktu buka">
        <Sprite sprite={icon("clock")} scale={2} />
        {closed ? "TUTUP" : formatClock(timeLeft)}
      </span>
      <span className="hud-score">
        <Sprite sprite={icon("coin")} scale={2} />
        {shown}
      </span>
      <button className="hud-icon" onClick={toggle} aria-label={muted ? "Nyalakan suara" : "Matikan suara"}>
        <Sprite sprite={icon(muted ? "soundOff" : "soundOn")} scale={2} />
      </button>
    </header>
  );
}
