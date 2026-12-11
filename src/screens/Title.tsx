import { motion } from "motion/react";
import { avatarSprite } from "../art/customers";
import { itemSprite } from "../art/items";
import { tileBg } from "../art/tiles";
import { Sprite } from "../components/Sprite";
import { DUR, EASE } from "../motion/tokens";

const DISPLAY = ["pipa-3/4", "knee-1/2", "kran-1/2", "lem", "seal"];

export function Title({ onStart }: { onStart: () => void }) {
  return (
    <section className="title" style={tileBg("wall")}>
      <div className="awning" style={tileBg("awning")} />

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

      <p className="title-tag">Pahami maunya pelanggan, siapkan barangnya, jangan ada yang kelupaan.</p>

      <div className="title-display">
        <div className="title-shelf">
          {DISPLAY.map((id) => (
            <Sprite key={id} sprite={itemSprite(id)} scale={3} />
          ))}
        </div>
        <div className="plank" style={tileBg("plank")} />
      </div>

      <div className="title-crowd">
        {(["darto", "sri", "joko"] as const).map((id, i) => (
          <motion.div
            key={id}
            className="bob"
            style={{ animationDelay: `${i * 0.3}s` }}
            initial={{ x: -200 }}
            animate={{ x: 0 }}
            transition={{ duration: DUR.enter * 2, ease: EASE.reveal, delay: 0.2 + i * 0.12 }}
          >
            <Sprite sprite={avatarSprite(id, "happy")} scale={3} />
          </motion.div>
        ))}
      </div>

      <ol className="how-to">
        <li>
          <span className="how-num hud-font">1</span>Dengarkan maunya pelanggan
        </li>
        <li>
          <span className="how-num hud-font">2</span>Ambil barang dari rak
        </li>
        <li>
          <span className="how-num hud-font">3</span>Serahkan, plus yang suka kelupaan
        </li>
      </ol>

      <button className="px-btn primary big blink" onClick={onStart}>
        ▸ BUKA TOKO
      </button>
      <p className="title-foot hud-font">M1 · semua aset dibuat dengan kode</p>
    </section>
  );
}
