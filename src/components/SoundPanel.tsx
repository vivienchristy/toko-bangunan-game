import { icon } from "../art/tiles";
import { setAudio } from "../audio/mixer";
import { useAudioSettings } from "../hooks/useAudioSettings";
import { sfx } from "../audio/sfx";
import { Sprite } from "./Sprite";

/** Music and effects volume, plus a switch to mute everything. */
export function SoundPanel() {
  const s = useAudioSettings();
  const slider = (key: "music" | "sfx", label: string) => (
    <label className="sound-row">
      <span className="sound-label hud-font">{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(s[key] * 100)}
        disabled={s.muted}
        onChange={(e) => setAudio({ [key]: Number(e.target.value) / 100 })}
        // A sample of the effects volume when you let go of the slider.
        onPointerUp={key === "sfx" ? () => sfx.coin() : undefined}
        aria-label={`Volume ${label.toLowerCase()}`}
      />
      <span className="sound-value hud-font">
        {s.muted ? "–" : Math.round(s[key] * 100)}
      </span>
    </label>
  );
  return (
    <div className="sound-panel">
      {slider("music", "MUSIK")}
      {slider("sfx", "EFEK")}
      <button
        className={`px-btn ${s.muted ? "primary" : ""}`}
        onClick={() => setAudio({ muted: !s.muted })}
      >
        <Sprite sprite={icon(s.muted ? "soundOff" : "soundOn")} scale={2} />
        {s.muted ? "NYALAKAN SUARA" : "MATIKAN SUARA"}
      </button>
    </div>
  );
}
