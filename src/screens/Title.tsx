import { motion } from "motion/react";
import { useState } from "react";
import { AVATAR_IDS, avatarSprite } from "../art/customers";
import { itemSprite } from "../art/items";
import { icon, tileBg } from "../art/tiles";
import { Sprite } from "../components/Sprite";
import { formatClock } from "../game/rush";
import { dayPreview, type Stats } from "../game/save";
import type { GameState } from "../game/state";
import { DUR, EASE } from "../motion/tokens";

const DISPLAY = ["semen", "cat-tembok", "kran-1/2", "lampu", "kuas"];
/** The desktop shop window: one plank per row, a mix of every department. */
const WINDOW = [
  ["pipa-3/4", "knee-1/2", "tee-1/2", "kran-1/2", "stopkran-1/2", "lem"],
  ["semen", "pasir", "bata", "keramik", "cat-tembok", "roller"],
  ["kuas", "paku", "engsel", "kabel", "saklar", "lampu"],
];

type Props = {
  savedDay: GameState | null;
  stats: Stats;
  onNewDay: () => void;
  onContinue: () => void;
  desktop: boolean;
};

export function Title({
  savedDay,
  stats,
  onNewDay,
  onContinue,
  desktop,
}: Props) {
  const preview = savedDay ? dayPreview(savedDay) : null;
  const firstTime = stats.daysPlayed === 0 && !savedDay;
  // Starting over discards the saved day, so it takes a second tap to confirm.
  const [confirmNew, setConfirmNew] = useState(false);
  const newDay = () =>
    preview && !confirmNew ? setConfirmNew(true) : onNewDay();

  return (
    <section
      className={`title ${desktop ? "desktop" : ""}`}
      style={tileBg("wall")}
    >
      <div className="awning" style={tileBg("awning")} />

      <div className="title-hero">
        <motion.div
          className="title-sign"
          style={tileBg("plank", 3)}
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: DUR.enter * 1.5, ease: EASE.snap }}
        >
          <span className="hud-font">TOKO</span>
          <span className="hud-font">BANGUNAN</span>
        </motion.div>

        <p className="title-tag">
          Pahami maunya pelanggan, siapkan barangnya, jangan ada yang kelupaan.
        </p>

        {desktop ? (
          <div className="shop-window" style={tileBg("shelfBack")}>
            {WINDOW.map((row, r) => (
              <div className="window-row" key={r}>
                <div className="plank" style={tileBg("plank")} />
                {row.map((id) => (
                  <Sprite key={id} sprite={itemSprite(id)} scale={3} />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="title-display">
            <div className="title-shelf">
              {DISPLAY.map((id) => (
                <Sprite key={id} sprite={itemSprite(id)} scale={3} />
              ))}
            </div>
            <div className="plank" style={tileBg("plank")} />
          </div>
        )}

        <div className="title-crowd">
          {(desktop ? AVATAR_IDS : (["darto", "sri", "joko"] as const)).map(
            (id, i) => (
              <motion.div
                key={id}
                className="bob"
                style={{ animationDelay: `${i * 0.3}s` }}
                initial={{ x: -200 }}
                animate={{ x: 0 }}
                transition={{
                  duration: DUR.enter * 2,
                  ease: EASE.reveal,
                  delay: 0.2 + i * 0.12,
                }}
              >
                <Sprite
                  sprite={avatarSprite(id, "happy")}
                  scale={desktop ? 4 : 3}
                />
              </motion.div>
            ),
          )}
        </div>
      </div>

      <div className="title-panel">
        {stats.daysPlayed === 0 ? (
          <ol className="how-to">
            <li>
              <span className="how-num hud-font">1</span>Ketuk pelanggan,
              dengarkan maunya
            </li>
            <li>
              <span className="how-num hud-font">2</span>Ambil barang dari rak
            </li>
            <li>
              <span className="how-num hud-font">3</span>Serahkan sebelum mereka
              kesal dan pergi
            </li>
          </ol>
        ) : (
          <div className="records">
            <div className="record">
              <span className="record-label hud-font">REKOR</span>
              <span className="record-value hud-font">
                <Sprite sprite={icon("coin")} scale={2} />
                {stats.bestScore}
              </span>
            </div>
            <div className="record">
              <span className="record-label hud-font">HARI</span>
              <span className="record-value hud-font">{stats.daysPlayed}</span>
            </div>
            <div className="record">
              <span className="record-label hud-font">SENANG</span>
              <span className="record-value hud-font">
                {stats.happyCustomers}/{stats.customersServed}
              </span>
            </div>
          </div>
        )}

        <div className="title-actions">
          {preview && (
            <button className="px-btn primary big blink" onClick={onContinue}>
              ▸ LANJUTKAN HARI
              <span className="btn-sub">
                Sisa {formatClock(preview.timeLeft)} · {preview.score} koin
              </span>
            </button>
          )}
          <button
            className={`px-btn big ${preview ? (confirmNew ? "danger" : "") : "primary blink"}`}
            onClick={newDay}
          >
            {preview
              ? confirmNew
                ? "YAKIN? HARI TERSIMPAN HILANG"
                : "MULAI HARI BARU"
              : firstTime
                ? "▸ BUKA TOKO"
                : "▸ BUKA TOKO LAGI"}
          </button>
        </div>
        <p className="title-foot hud-font">
          M2 · semua aset dibuat dengan kode
        </p>
      </div>
    </section>
  );
}
