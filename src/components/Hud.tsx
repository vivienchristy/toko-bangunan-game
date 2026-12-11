import { useState } from "react";
import { icon } from "../art/tiles";
import { isMuted, setMuted } from "../audio/sfx";
import { useCountUp } from "../motion/useCountUp";
import { Sprite } from "./Sprite";

type Props = {
  day: number;
  position: number;
  count: number;
  score: number;
  canPause: boolean;
  onPause: () => void;
};

export function Hud({ day, position, count, score, canPause, onPause }: Props) {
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
      <span className="hud-count">
        PELANGGAN {position}/{count}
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
