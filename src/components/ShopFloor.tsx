import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  FEET_Y,
  FLOOR_H,
  FLOOR_W,
  floorSprite,
  standX,
  ZONES,
  zoneCenter,
  zoneOf,
  type ZoneId,
} from "../art/interior";
import { staffSheet, STAFF_SIZE } from "../art/staff";
import { CATEGORIES } from "../game/labels";
import { isWaiting, type Customer } from "../game/state";
import { useWidth } from "../hooks/useWidth";
import { CustomerSlot } from "./CustomerSlot";

/** On a phone the shop is wider than the screen: this many CSS pixels per art pixel. */
const PHONE_ART_PX = 3;
/** On a desktop the shop fits the width, but takes at most this share of the screen height. */
const DESKTOP_MAX_H = 0.25;

export type Keeper = {
  /** Where the shopkeeper is, or is walking to. */
  at: ZoneId;
  /** Walking, and how long this walk takes. */
  walkMs: number;
  moving: boolean;
  facing: "left" | "right";
};

type Props = {
  desktop: boolean;
  keeper: Keeper;
  counter: Customer[];
  slots: number;
  activeUid: number | null;
  clock: number;
  locked: boolean;
  onSelect: (uid: number) => void;
  onZone: (id: ZoneId) => void;
};

const SIGN: Record<ZoneId, string> = {
  ...Object.fromEntries(CATEGORIES.map((c) => [c.id, c.title])),
  kasir: "KASIR",
} as Record<ZoneId, string>;

/**
 * The shop floor: the departments along the back wall, the till in the middle
 * with customers behind it, and the shopkeeper walking between them. On a
 * phone the camera follows the shopkeeper; on a desktop the whole shop fits.
 */
export function ShopFloor({
  desktop,
  keeper,
  counter,
  slots,
  activeUid,
  clock,
  locked,
  onSelect,
  onZone,
}: Props) {
  const viewRef = useRef<HTMLDivElement>(null);
  const viewW = useWidth(viewRef);
  const [viewH, setViewH] = useState(() => window.innerHeight);
  useEffect(() => {
    const onResize = () => setViewH(window.innerHeight);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const art = desktop
    ? Math.min(viewW / FLOOR_W, (viewH * DESKTOP_MAX_H) / FLOOR_H)
    : PHONE_ART_PX;
  const stripW = FLOOR_W * art;

  // Camera: keep the shopkeeper in the middle, but never show past the walls.
  const keeperX = standX(keeper.at);
  const camX = desktop
    ? (viewW - stripW) / 2
    : Math.min(
        0,
        Math.max(viewW - stripW, viewW / 2 - zoneCenter(keeper.at) * art),
      );
  const glide = {
    duration: keeper.walkMs / 1000,
    ease: [0.45, 0, 0.55, 1] as const,
  };

  const px = (n: number) => n * art;
  const kasir = zoneOf("kasir");

  return (
    <div
      className="floor-view"
      ref={viewRef}
      style={{ height: px(FLOOR_H) || undefined }}
    >
      {viewW > 0 && (
        <motion.div
          className="floor-strip"
          style={
            {
              width: stripW,
              height: px(FLOOR_H),
              ["--art" as string]: `${art}px`,
            } as CSSProperties
          }
          initial={false}
          animate={{ x: camX }}
          transition={glide}
        >
          <img className="floor-layer" src={floorSprite("back").src} alt="" />

          {/* Each department is a big button: tap it and the shopkeeper walks over. */}
          {ZONES.map((z) => (
            <button
              key={z.id}
              className={`zone zone-${z.id} ${keeper.at === z.id ? "here" : ""}`}
              style={{ left: px(z.x), width: px(z.w) }}
              onClick={() => onZone(z.id)}
              aria-label={
                z.id === "kasir" ? "Ke kasir" : `Ke rak ${SIGN[z.id]}`
              }
            >
              <span className={`zone-sign hud-font dept-${z.id}`}>
                {SIGN[z.id]}
              </span>
            </button>
          ))}

          {/* Customers stand behind the till, facing us. */}
          <div
            className="till-customers"
            style={{
              left: px(kasir.x + 10),
              width: px(kasir.w - 20),
              gridTemplateColumns: `repeat(${slots}, 1fr)`,
            }}
          >
            <AnimatePresence>
              {counter.map((c) => (
                <CustomerSlot
                  key={c.uid}
                  c={c}
                  active={c.uid === activeUid && isWaiting(c)}
                  clock={clock}
                  locked={locked}
                  onSelect={onSelect}
                />
              ))}
            </AnimatePresence>
          </div>

          <img
            className="floor-layer front"
            src={floorSprite("front").src}
            alt=""
          />

          {/* The shopkeeper (you). */}
          <motion.div
            className={`keeper ${keeper.moving ? "walking" : keeper.at === "kasir" ? "at-till" : "at-rack"} face-${keeper.facing}`}
            style={{
              width: px(STAFF_SIZE.w),
              height: px(STAFF_SIZE.h),
              top: px(FEET_Y - STAFF_SIZE.h),
              backgroundImage: `url("${staffSheet("boy").src}")`,
            }}
            initial={false}
            animate={{ x: px(keeperX - STAFF_SIZE.w / 2) }}
            transition={glide}
          />
        </motion.div>
      )}
    </div>
  );
}
