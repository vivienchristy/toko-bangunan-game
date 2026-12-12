import { useEffect, useRef, useState } from "react";
import { icon } from "../art/tiles";
import { sfx } from "../audio/sfx";
import { OPEN_S, Shopfront } from "../components/Shopfront";
import { Sprite } from "../components/Sprite";
import { formatClock } from "../game/rush";
import { dayPreview, type Stats } from "../game/save";
import type { GameState } from "../game/state";

type Props = {
  savedDay: GameState | null;
  stats: Stats;
  onNewDay: () => void;
  onContinue: () => void;
  desktop: boolean;
};

/** Home: the shop seen from the street. Opening the day rolls the gate open and walks you in. */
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
  const [opening, setOpening] = useState<null | (() => void)>(null);
  // Go in once, when the zoom ends, or on a timer if the animation can't run (e.g. a background tab).
  const entered = useRef(false);
  const goIn = () => {
    if (entered.current || !opening) return;
    entered.current = true;
    opening();
  };
  const goInRef = useRef(goIn);
  goInRef.current = goIn;
  useEffect(() => {
    if (!opening) return;
    const t = setTimeout(() => goInRef.current(), OPEN_S * 1000 + 150);
    return () => clearTimeout(t);
  }, [opening]);

  const enter = (go: () => void) => {
    if (opening) return;
    sfx.gate();
    setOpening(() => go);
  };
  const newDay = () =>
    preview && !confirmNew ? setConfirmNew(true) : enter(onNewDay);

  // Game-cover title: big extruded letters, with what the game is about under it.
  const logo = (
    <div className={`game-logo ${opening ? "leaving" : ""}`}>
      <h1 className="logo-title hud-font">
        <span className="logo-kicker">TOKO</span>
        <span className="logo-main">BANGUNAN</span>
      </h1>
      <p className="logo-desc">
        Jadi penjaga toko bangunan! Pahami maunya pelanggan, ambil barang yang
        tepat dari rak, dan serahkan sebelum mereka kesal.
      </p>
    </div>
  );

  return (
    <section className={`title front-page ${desktop ? "desktop" : ""}`}>
      <div className="front-stage">
        {!desktop && logo}
        <Shopfront
          variant={desktop ? 2 : 1}
          opening={!!opening}
          onEntered={goIn}
        >
          {desktop && logo}
        </Shopfront>
      </div>

      <div className="front-panel">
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
              <span className="record-label hud-font">PELANGGAN SENANG</span>
              <span className="record-value hud-font">
                {stats.happyCustomers}/{stats.customersServed}
              </span>
            </div>
          </div>
        )}

        <div className="title-actions">
          {preview && (
            <button
              className="px-btn primary big blink"
              onClick={() => enter(onContinue)}
              disabled={!!opening}
            >
              ▸ LANJUTKAN HARI
              <span className="btn-sub">
                Sisa {formatClock(preview.timeLeft)} · {preview.score} koin
              </span>
            </button>
          )}
          <button
            className={`px-btn big ${preview ? (confirmNew ? "danger" : "") : "primary blink"}`}
            onClick={newDay}
            disabled={!!opening}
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
