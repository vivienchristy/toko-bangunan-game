import { useEffect, useState } from "react";
import { getAudio, onAudioChange, type AudioSettings } from "../audio/mixer";

/** The current sound settings, kept in sync across every panel showing them. */
export function useAudioSettings() {
  const [s, set] = useState<AudioSettings>(getAudio);
  useEffect(() => onAudioChange(set), []);
  return s;
}
