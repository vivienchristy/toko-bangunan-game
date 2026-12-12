import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import {
  facadeSprite,
  frontLayout,
  type Box,
  type FrontVariant,
} from "../art/shopfront";
import { staffSheet } from "../art/staff";

type Props = {
  variant: FrontVariant;
  /** The shop's folding gate slides open, then we walk in through the door. */
  opening: boolean;
  onEntered: () => void;
  /** Drawn over the building (the game title on desktop). */
  children?: ReactNode;
};

/** How long the whole opening takes: gate, staff walking in, then the zoom through the door. */
export const OPEN_S = 2.1;

/** Toko Bintang Utama Lestari from the street. */
export function Shopfront({ variant, opening, onEntered, children }: Props) {
  const L = frontLayout(variant);
  const at = (b: Box): CSSProperties => ({
    left: `${(b.x / L.w) * 100}%`,
    top: `${(b.y / L.h) * 100}%`,
    width: `${(b.w / L.w) * 100}%`,
    height: `${(b.h / L.h) * 100}%`,
  });
  const door = L.doorShop;
  const doorCenter = `${((door.x + door.w / 2) / L.w) * 100}% ${((door.y + door.h / 2) / L.h) * 100}%`;

  return (
    <motion.div
      className="front"
      style={{
        aspectRatio: `${L.w} / ${L.h}`,
        transformOrigin: doorCenter,
        ["--sign" as string]: L.signShop.w / L.w,
      }}
      animate={
        opening
          ? { scale: [1, 1, 2.2], opacity: [1, 1, 0] }
          : { scale: 1, opacity: 1 }
      }
      transition={
        opening
          ? { duration: OPEN_S, times: [0, 0.62, 1], ease: "easeIn" }
          : { duration: 0 }
      }
      onAnimationComplete={() => opening && onEntered()}
    >
      <img
        className="front-art"
        src={facadeSprite(`${variant}`).src}
        alt="Toko Bintang Utama Lestari"
      />

      {/* The folding gate across the shop door, in two halves. */}
      <div className="gate-frame" style={at(door)}>
        {(["left", "right"] as const).map((side) => (
          <motion.div
            key={side}
            className={`gate gate-${side}`}
            initial={false}
            animate={{ scaleX: opening ? 0.06 : 1 }}
            transition={{ duration: 0.7, ease: [0.45, 0, 0.55, 1] }}
          />
        ))}
      </div>

      {/* Staff waiting outside; when the gate opens they walk in through the door. */}
      {L.staff.map((p, i) => {
        const dx =
          ((door.x + door.w / 2 - (p.box.x + p.box.w / 2)) / p.box.w) * 100;
        return (
          <motion.div
            key={p.id}
            className={`staff ${opening ? "walking" : "idle"}`}
            style={{
              ...at(p.box),
              backgroundImage: `url("${staffSheet(p.id).src}")`,
              animationDelay: `${i * 0.25}s`,
            }}
            initial={false}
            animate={
              opening
                ? { x: `${dx * 0.7}%`, y: "-22%", scale: 0.8, opacity: 0 }
                : { x: 0, y: 0, scale: 1, opacity: 1 }
            }
            transition={
              opening
                ? {
                    duration: 0.9,
                    delay: 0.4 + i * 0.12,
                    ease: "easeIn",
                    opacity: { duration: 0.3, delay: 1.0 + i * 0.12 },
                  }
                : { duration: 0 }
            }
          />
        );
      })}

      <div className="front-sign shop" style={at(L.signShop)}>
        <span className="sign-toko">TOKO</span>
        <span className="sign-name">BINTANG UTAMA LESTARI</span>
        <span className="sign-sub">
          BAHAN BANGUNAN · ALAT LISTRIK · SANITARY
        </span>
      </div>
      {L.signStore && (
        <div className="front-sign store" style={at(L.signStore)}>
          <span className="sign-name">BAHAN BANGUNAN</span>
          <span className="sign-sub">SEMEN · PASIR · BESI · KERAMIK</span>
        </div>
      )}

      {L.props.map((p, i) => (
        <img
          key={i}
          className={`front-prop ${p.sway ? "sway" : ""}`}
          src={p.sprite.src}
          alt=""
          style={{ ...at(p.box), animationDelay: `${i * 0.4}s` }}
        />
      ))}

      {children}
    </motion.div>
  );
}
