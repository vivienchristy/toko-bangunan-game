import { motion } from "motion/react";
import { useState } from "react";
import { icon } from "../art/tiles";
import { DUR, EASE } from "../motion/tokens";
import { SoundPanel } from "./SoundPanel";
import { Sprite } from "./Sprite";

type Props = {
  /** e.g. "SISA 1:35" */
  status: string;
  score: number;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
};

export function PauseMenu({
  status,
  score,
  onResume,
  onRestart,
  onQuit,
}: Props) {
  // Restarting throws the day away, so it takes a second tap to confirm.
  const [confirmRestart, setConfirmRestart] = useState(false);

  return (
    <motion.div
      className="pause-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: DUR.tap * 2 }}
    >
      <motion.div
        className="pause-card"
        role="dialog"
        aria-label="Menu jeda"
        initial={{ scale: 0.85, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ duration: DUR.enter, ease: EASE.snap }}
      >
        <h2 className="pause-title hud-font">ISTIRAHAT DULU</h2>
        <p className="pause-status hud-font">
          {status}
          <span className="pause-coins">
            <Sprite sprite={icon("coin")} scale={2} />
            {score}
          </span>
        </p>

        <button className="px-btn primary big" onClick={onResume} autoFocus>
          ▸ LANJUTKAN
        </button>
        <button
          className={`px-btn big ${confirmRestart ? "danger" : ""}`}
          onClick={() =>
            confirmRestart ? onRestart() : setConfirmRestart(true)
          }
        >
          {confirmRestart ? "YAKIN? PROGRES HILANG" : "ULANGI HARI"}
        </button>
        <button className="px-btn big" onClick={onQuit}>
          KELUAR KE MENU
        </button>

        <SoundPanel />

        <p className="pause-note">
          Waktu dan kesabaran pelanggan berhenti selama istirahat. Progres
          tersimpan otomatis.
        </p>
      </motion.div>
    </motion.div>
  );
}
