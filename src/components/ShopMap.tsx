import { motion } from "motion/react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { avatarSprite, type AvatarId } from "../art/customers";
import type { ZoneId } from "../art/interior";
import {
  mapFloor,
  mapLayout,
  mapPath,
  mapProp,
  mapSizeFor,
  type MapLayout,
  type Pt,
  type PropId,
} from "../art/shopMap";
import { staffSheet, STAFF_SIZE } from "../art/staff";
import { icon } from "../art/tiles";
import { walkerLegs, WALKER } from "../art/walker";
import { sfx } from "../audio/sfx";
import { CATEGORIES } from "../game/labels";
import { expressionOf, LOW_PATIENCE } from "../game/mood";
import { isWaiting, patienceLeft, type Customer } from "../game/state";
import type { CategoryId, Reaction } from "../game/types";
import { useSize } from "../hooks/useWidth";
import { CustomerSlot } from "./CustomerSlot";
import { MapBubble } from "./MapBubble";
import { keeperClass, type Keeper } from "./keeper";

type Props = {
  keeper: Keeper;
  counter: Customer[];
  slots: number;
  activeUid: number | null;
  clock: number;
  locked: boolean;
  paused: boolean;
  onSelect: (uid: number) => void;
  onZone: (id: ZoneId) => void;
  /** The shop's size in art pixels, once it's known (it fills the space it's given). */
  onSize: (size: { w: number; h: number }) => void;
  /** Where the shopkeeper really is right now, mid-walk included. */
  onKeeperAt: (p: Pt) => void;
  /** A customer's money has landed in the till (the score counts up then). */
  onPaidIn: (amount: number) => void;
  onHint: () => void;
};

const titleOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!.title;
/** What clicking a piece of furniture does: walk to that rack, or to the customers. */
const ZONE_OF: Partial<Record<PropId, ZoneId>> = {
  pipa: "pipa",
  paku: "paku",
  semen: "semen",
  listrik: "listrik",
  cat: "cat",
  etalase: "kasir",
};
/** Customers walk a little slower than the shopkeeper. */
const CUSTOMER_MS_PER_PX = 10;
/** Height of a walking customer: bust on top of legs. */
const BUST = 21;
const WALKER_H = BUST + WALKER.h - 3;

type Leaving = {
  uid: number;
  avatar: AvatarId;
  expr: Reaction;
  from: Pt;
  /** What they pay at the kasir; 0 if they left without being served. */
  paid: number;
};
type Stop = { p: Pt; pay?: boolean };
/** How long paying at the kasir takes. */
const PAY_MS = 1100;

/**
 * A customer who's done, walking out from behind the counter at its right end
 * (the shopkeeper serves from the left). Served customers go to the kasir and
 * pay the owner first; unserved ones head straight out of the door.
 */
function Walker({
  who,
  layout,
  art,
  paused,
  onPaid,
  onGone,
}: {
  who: Leaving;
  layout: MapLayout;
  art: number;
  paused: boolean;
  onPaid: () => void;
  onGone: () => void;
}) {
  const [route] = useState<Stop[]>(() => {
    const e = layout.props.etalase;
    const side = { x: e.x + e.w + 6, y: who.from.y };
    const out = (from: Pt): Stop[] =>
      [...mapPath(layout, from, layout.door), layout.street].map((p) => ({
        p,
      }));
    if (who.paid <= 0) return [{ p: side }, ...out(side)];
    const toKasir: Stop[] = mapPath(layout, side, layout.pay).map((p) => ({
      p,
    }));
    toKasir[toKasir.length - 1] = { p: layout.pay, pay: true };
    return [{ p: side }, ...toKasir, ...out(layout.pay)];
  });
  const [leg, setLeg] = useState(0);
  const [paying, setPaying] = useState(false);
  // The parent re-renders every game tick; keep the timers from restarting with it.
  const cb = useRef({ onPaid, onGone });
  cb.current = { onPaid, onGone };
  const [prev, setPrev] = useState(who.from);
  const stop = route[leg];
  const ms = stop
    ? (Math.abs(stop.p.x - prev.x) + Math.abs(stop.p.y - prev.y)) *
      CUSTOMER_MS_PER_PX
    : 0;
  useEffect(() => {
    if (!stop) {
      cb.current.onGone();
      return;
    }
    if (paused) return;
    if (paying) {
      const t = setTimeout(() => {
        setPaying(false);
        setLeg((n) => n + 1);
      }, PAY_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setPrev(stop.p);
      if (stop.pay) {
        setPaying(true);
        cb.current.onPaid();
      } else setLeg((n) => n + 1);
    }, ms);
    return () => clearTimeout(t);
  }, [stop, ms, paused, paying]);

  const at = stop?.p ?? prev;
  const px = (n: number) => n * art;
  return (
    <motion.div
      className={`walker ${paying ? "paying" : ""}`}
      style={{
        width: px(WALKER.w),
        height: px(WALKER_H),
        zIndex: Math.round(Math.max(at.y, prev.y)) + 1,
      }}
      initial={{
        x: px(who.from.x - WALKER.w / 2),
        y: px(who.from.y - WALKER_H),
      }}
      animate={{
        x: px(at.x - WALKER.w / 2),
        y: px(at.y - WALKER_H),
        opacity: leg >= route.length - 1 ? 0 : 1,
      }}
      transition={{
        duration: paused || paying ? 0 : ms / 1000,
        ease: "linear",
      }}
    >
      <img
        className="walker-bust"
        src={avatarSprite(who.avatar, who.expr).src}
        alt=""
        style={{ width: px(BUST) }}
      />
      <span className="walker-legs">
        <img
          className="step-a"
          src={walkerLegs(`${who.avatar}:0`).src}
          alt=""
        />
        <img
          className="step-b"
          src={walkerLegs(`${who.avatar}:1`).src}
          alt=""
        />
      </span>
      {/* Paying: a note goes over the desk to the owner, and the amount pops up. */}
      {paying && (
        <>
          <motion.img
            className="pay-money"
            src={icon("coin").src}
            alt=""
            style={{ width: px(7) }}
            initial={{ y: px(14), opacity: 1, scale: 1 }}
            animate={{ y: px(-6), opacity: [1, 1, 0], scale: [1, 1.2, 0.8] }}
            transition={{ duration: 0.45, ease: "easeOut" }}
          />
          <motion.span
            className="pay-amount hud-font"
            initial={{ y: 0, opacity: 0 }}
            animate={{ y: px(-10), opacity: [0, 1, 1, 0] }}
            transition={{
              duration: PAY_MS / 1000,
              times: [0, 0.2, 0.75, 1],
              delay: 0.15,
            }}
          >
            +{who.paid}
          </motion.span>
        </>
      )}
    </motion.div>
  );
}

/**
 * The shop from above, for big screens: racks left and right, the kasir at
 * the back, customers waiting at the counter in the middle, and the
 * shopkeeper walking the aisles between them. It grows to fill its area.
 */
export function ShopMap({
  keeper,
  counter,
  slots,
  activeUid,
  clock,
  locked,
  paused,
  onSelect,
  onZone,
  onSize,
  onKeeperAt,
  onPaidIn,
  onHint,
}: Props) {
  const viewRef = useRef<HTMLDivElement>(null);
  const view = useSize(viewRef);
  const size = mapSizeFor(view.w, view.h);
  const layout = mapLayout(size.w, size.h);
  const art = view.w > 0 ? Math.min(view.w / size.w, view.h / size.h) : 0;
  const px = (n: number) => n * art;

  useEffect(() => {
    if (art > 0) onSize(size);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h, art > 0]);

  // Customers who just left the counter walk out of the shop.
  const [leaving, setLeaving] = useState<Leaving[]>([]);

  // Paying in: the owner takes the money, then the coins fly up to the score,
  // which counts up only when they land.
  const ownerRef = useRef<HTMLDivElement>(null);
  const [coins, setCoins] = useState<
    { uid: number; amount: number; from: Pt; to: Pt }[]
  >([]);
  const paidInRef = useRef(onPaidIn);
  paidInRef.current = onPaidIn;
  const paid = (uid: number, amount: number) => {
    sfx.till();
    setTimeout(() => {
      const owner = ownerRef.current?.getBoundingClientRect();
      const score = document
        .querySelector(".hud-score")
        ?.getBoundingClientRect();
      if (!owner || !score) return paidInRef.current(amount);
      const mid = (r: DOMRect) => ({
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
      });
      setCoins((c) => [
        ...c,
        {
          uid,
          amount,
          from: mid(owner),
          to: { x: score.left + 14, y: mid(score).y },
        },
      ]);
    }, 420);
  };
  const seen = useRef(new Map<number, Leaving>());
  const slotPoint = (i: number): Pt => ({
    x: layout.queue.x + ((i + 0.5) * layout.queue.w) / slots,
    y: layout.queue.feetY,
  });
  useLayoutEffect(() => {
    const now = new Set(counter.map((c) => c.uid));
    const gone = [...seen.current.values()].filter((w) => !now.has(w.uid));
    if (gone.length) setLeaving((l) => [...l, ...gone]);
    seen.current = new Map(
      counter.map((c, i) => [
        c.uid,
        {
          uid: c.uid,
          avatar: c.order.avatar,
          expr: expressionOf(c, clock),
          paid: Math.max(0, c.result?.total ?? 0),
          from: slotPoint(i),
        },
      ]),
    );
    // Every tick too, so a leaving customer keeps the face they made last.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counter, clock]);

  const legs = { duration: keeper.segMs / 1000, ease: "linear" as const };
  const { props } = layout;

  // The served customer's request pops up over their head, and pops again
  // each time the shopkeeper walks up to the counter.
  const active = counter.find((c) => c.uid === activeUid && isWaiting(c));
  const activeSlot = counter.findIndex((c) => c.uid === active?.uid);
  const slotX = (i: number) =>
    layout.queue.x + ((i + 0.5) * layout.queue.w) / slots;
  const atCounter = keeper.at === "kasir" && !keeper.moving;
  const [visits, setVisits] = useState(0);
  useEffect(() => {
    if (atCounter) setVisits((n) => n + 1);
  }, [atCounter]);
  /** What the shopkeeper is close to (or heading for): it gets a marker. */
  const near = keeper.at;
  // Standing in front of the counter would hide the customers: show the shopkeeper see-through there.
  const e = props.etalase;
  const overCustomers =
    keeper.pos.x > e.x - 4 &&
    keeper.pos.x < e.x + e.w + 4 &&
    keeper.pos.y > e.y &&
    keeper.pos.y < e.y + e.h + 30;

  return (
    <div className="map-view" ref={viewRef}>
      {art > 0 && (
        <div
          className="map-stage"
          style={
            {
              width: px(size.w),
              height: px(size.h),
              ["--art" as string]: `${art}px`,
            } as CSSProperties
          }
        >
          <img
            className="floor-layer"
            src={mapFloor(`${size.w}x${size.h}`).src}
            alt=""
          />

          {/* The owner minds the kasir. */}
          <div
            ref={ownerRef}
            className="staff idle map-owner"
            style={{
              left: px(layout.owner.x - STAFF_SIZE.w / 2),
              top: px(layout.owner.y - STAFF_SIZE.h),
              width: px(STAFF_SIZE.w),
              height: px(STAFF_SIZE.h),
              zIndex: layout.owner.y,
              backgroundImage: `url("${staffSheet("owner").src}")`,
            }}
          />

          {(Object.keys(props) as PropId[]).map((id) => {
            const b = props[id];
            const zone = ZONE_OF[id];
            const style = {
              left: px(b.x),
              top: px(b.y),
              width: px(b.w),
              height: px(b.h),
              zIndex: b.y + b.h,
            };
            const img = <img src={mapProp(id).src} alt="" />;
            if (!zone)
              return (
                <div key={id} className={`map-prop prop-${id}`} style={style}>
                  {img}
                  {id === "kasir" && (
                    <span className="zone-sign hud-font dept-kasir">KASIR</span>
                  )}
                </div>
              );
            const isRack = zone !== "kasir";
            return (
              <button
                key={id}
                className={`map-prop map-zone prop-${id} ${near === zone ? "near" : ""} ${near === zone && !keeper.moving ? "here" : ""}`}
                style={style}
                onClick={() => onZone(zone)}
                aria-label={
                  isRack
                    ? `Ke rak ${titleOf(zone as CategoryId)}`
                    : "Ke pelanggan"
                }
              >
                {img}
                {isRack && (
                  <span className={`zone-sign hud-font dept-${zone}`}>
                    {titleOf(zone as CategoryId)}
                  </span>
                )}
                {/* "You can use this": shown when near it, or when the mouse is over it. */}
                <span className="zone-arrow" aria-hidden>
                  ▼
                </span>
              </button>
            );
          })}

          {/* Customers wait behind the counter, facing us. */}
          <div
            className="till-customers map-customers"
            style={{
              left: px(layout.queue.x),
              width: px(layout.queue.w),
              top: px(layout.queue.feetY - 36),
              height: px(38),
              zIndex: layout.queue.feetY,
              gridTemplateColumns: `repeat(${slots}, 1fr)`,
            }}
          >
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
          </div>

          {leaving.map((w) => (
            <Walker
              key={w.uid}
              who={w}
              layout={layout}
              art={art}
              paused={paused}
              onPaid={() => paid(w.uid, w.paid)}
              onGone={() => setLeaving((l) => l.filter((x) => x.uid !== w.uid))}
            />
          ))}

          {/* Other customers: "…" while they wait, a red "!" when they're running out of patience. */}
          {counter.map((c, i) => {
            if (!isWaiting(c) || c.uid === active?.uid) return null;
            const hurry = patienceLeft(c, clock) < LOW_PATIENCE;
            return (
              <span
                key={c.uid}
                className={`wait-bubble hud-font ${hurry ? "hurry" : ""}`}
                style={{
                  left: px(slotX(i) + 6),
                  top: px(layout.queue.feetY - 24),
                }}
                aria-hidden
              >
                {hurry ? "!" : "…"}
              </span>
            );
          })}

          {active && (
            <MapBubble
              customer={active}
              x={px(slotX(activeSlot))}
              y={px(layout.queue.feetY - 37)}
              stageW={px(size.w)}
              popKey={`${active.uid}:${visits}:${active.complaint?.at ?? 0}`}
              onHint={onHint}
            />
          )}

          {/* The shopkeeper (you). */}
          <motion.div
            className={`keeper ${overCustomers ? "see-through" : ""}`}
            style={{
              width: px(STAFF_SIZE.w),
              height: px(STAFF_SIZE.h),
              zIndex: Math.round(keeper.pos.y) + 1,
            }}
            initial={false}
            animate={{
              x: px(keeper.pos.x - STAFF_SIZE.w / 2),
              y: px(keeper.pos.y - STAFF_SIZE.h),
            }}
            transition={legs}
            onUpdate={(v) => {
              if (typeof v.x === "number" && typeof v.y === "number")
                onKeeperAt({
                  x: v.x / art + STAFF_SIZE.w / 2,
                  y: v.y / art + STAFF_SIZE.h,
                });
            }}
          >
            <div
              className={`keeper-sprite ${keeperClass(keeper)}`}
              style={{ backgroundImage: `url("${staffSheet("boy").src}")` }}
            />
          </motion.div>
        </div>
      )}

      {coins.map((c) => (
        <motion.img
          key={c.uid}
          className="sprite flying"
          src={icon("coin").src}
          width={24}
          height={24}
          alt=""
          initial={{ x: c.from.x - 12, y: c.from.y - 12, scale: 1.4 }}
          animate={{
            x: c.to.x - 12,
            y: [c.from.y - 12, Math.min(c.from.y, c.to.y) - 60, c.to.y - 12],
            scale: [1.4, 1.6, 0.9],
          }}
          transition={{ duration: 0.7, ease: "easeInOut" }}
          onAnimationComplete={() => {
            sfx.coin();
            paidInRef.current(c.amount);
            setCoins((all) => all.filter((x) => x.uid !== c.uid));
          }}
        />
      ))}
    </div>
  );
}
