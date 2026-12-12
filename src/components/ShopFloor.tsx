import { AnimatePresence, motion } from "motion/react";
import { useRef, type CSSProperties } from "react";
import {
  FEET_Y,
  FLOOR_H,
  FLOOR_W,
  floorSprite,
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
import { keeperClass, type Keeper } from "./keeper";

/** The shop is wider than a phone screen: this many CSS pixels per art pixel. */
const ART_PX = 3;

type Props = {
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
 * phone (the desktop has `ShopMap`), so the camera follows the shopkeeper.
 */
export function ShopFloor({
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
  const art = ART_PX;
  const stripW = FLOOR_W * art;

  // Camera: keep the shopkeeper in the middle, but never show past the walls.
  const camX = Math.min(
    0,
    Math.max(
      viewW - stripW,
      viewW / 2 - zoneCenter(keeper.at ?? "kasir") * art,
    ),
  );
  const camera = {
    duration: 0.2 + keeper.segMs / 1000,
    ease: [0.45, 0, 0.55, 1] as const,
  };
  const legs = { duration: keeper.segMs / 1000, ease: "linear" as const };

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
          transition={camera}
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
            className="keeper"
            style={{
              width: px(STAFF_SIZE.w),
              height: px(STAFF_SIZE.h),
              top: px(FEET_Y - STAFF_SIZE.h),
            }}
            initial={false}
            animate={{ x: px(keeper.pos.x - STAFF_SIZE.w / 2) }}
            transition={legs}
          >
            <div
              className={`keeper-sprite ${keeperClass(keeper)}`}
              style={{ backgroundImage: `url("${staffSheet("boy").src}")` }}
            />
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
