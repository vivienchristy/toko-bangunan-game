import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type Dispatch } from "react";
import { bagSprite } from "../art/bag";
import { standX, ZONES, type ZoneId } from "../art/interior";
import { itemSprite } from "../art/items";
import { sfx } from "../audio/sfx";
import { BasketBar } from "../components/BasketBar";
import { Hud } from "../components/Hud";
import { PauseMenu } from "../components/PauseMenu";
import { ResultToast } from "../components/ResultToast";
import { RackMap, RackPanel } from "../components/RackPanel";
import { ShopFloor, type Keeper } from "../components/ShopFloor";
import { SpeechBubble } from "../components/SpeechBubble";
import { useIsDesktop } from "../hooks/useIsDesktop";
import { bagLevel, isBulky } from "../game/bag";
import { formatClock } from "../game/rush";
import {
  activeCustomer,
  BEAT_MS,
  dayScore,
  isClosed,
  timeLeft,
  type Action,
  type GameState,
  type LogEntry,
} from "../game/state";
import { DUR, EASE } from "../motion/tokens";

type Point = { x: number; y: number };
type Flight = { key: number; itemId: string; from: Point; to: Point };
/** A tied kresek travelling from the till to the customer who bought it. */
type Handoff = { key: number; level: 0 | 1 | 2 | 3; from: Point; to: Point };

/** How often the game loop runs. 10 times a second is smooth enough for bars and clocks. */
const TICK_MS = 100;
const TOAST_MS = 3_500;
/** Walking: a short start-up plus time per art pixel of distance (a rack is 48 wide). */
const WALK_BASE_MS = 160;
const WALK_MS_PER_PX = 7;

let flightKey = 0;
const center = (el: Element): Point => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

type Props = {
  state: GameState;
  dispatch: Dispatch<Action>;
  onRestart: () => void;
};

/** The open shop: customers at the counter, the shelf, and the basket of whoever is being served. */
export function Store({ state, dispatch, onRestart }: Props) {
  const active = activeCustomer(state);
  const score = dayScore(state);
  const closed = isClosed(state);

  const [flights, setFlights] = useState<Flight[]>([]);
  const [toast, setToast] = useState<{ key: number; entry: LogEntry } | null>(
    null,
  );
  const [handoffs, setHandoffs] = useState<Handoff[]>([]);
  const bagRef = useRef<HTMLDivElement>(null);
  const locked = !active || state.paused;
  const desktop = useIsDesktop();

  // The shopkeeper walks between the till and the racks. Walking takes real
  // (game) time, so a smart route matters when customers are waiting.
  const [keeper, setKeeper] = useState<Keeper>({
    at: "kasir",
    walkMs: 0,
    moving: false,
    facing: "right",
  });
  const keeperRef = useRef(keeper);
  keeperRef.current = keeper;
  const walkTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(walkTimer.current), []);
  const walkTo = (id: ZoneId, then?: () => void) => {
    const cur = keeperRef.current;
    if (cur.at === id && !cur.moving) {
      then?.();
      return;
    }
    clearTimeout(walkTimer.current);
    const dist = Math.abs(standX(id) - standX(cur.at));
    const walkMs = Math.round(WALK_BASE_MS + dist * WALK_MS_PER_PX);
    sfx.tap();
    setKeeper({
      at: id,
      walkMs,
      moving: true,
      facing: standX(id) < standX(cur.at) ? "left" : "right",
    });
    walkTimer.current = setTimeout(() => {
      setKeeper((k) => ({ ...k, moving: false }));
      then?.();
    }, walkMs);
  };
  const step = (dir: -1 | 1) => {
    const i = ZONES.findIndex((z) => z.id === keeperRef.current.at);
    const next = ZONES[i + dir];
    if (next) walkTo(next.id);
  };
  /** The rack the shopkeeper is standing at, if any. */
  const rack = !keeper.moving && keeper.at !== "kasir" ? keeper.at : null;

  // The game loop: tell the reducer what time it is, many times a second.
  useEffect(() => {
    const id = setInterval(
      () => dispatch({ type: "TICK", now: Date.now() }),
      TICK_MS,
    );
    return () => clearInterval(id);
  }, [dispatch]);

  // Auto-pause when the player switches apps or tabs, so customers never wait unseen.
  useEffect(() => {
    const onHide = () =>
      document.visibilityState === "hidden" && dispatch({ type: "PAUSE" });
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [dispatch]);

  // A bell when someone new steps up to the counter.
  const lastUid = useRef(state.nextUid);
  useEffect(() => {
    if (state.nextUid > lastUid.current) sfx.bell();
    lastUid.current = state.nextUid;
  }, [state.nextUid]);

  // When a customer is done: after the "..." beat, their reaction sound and a toast.
  const logLength = useRef(state.log.length);
  useEffect(() => {
    if (state.log.length <= logLength.current) {
      logLength.current = state.log.length;
      return;
    }
    const entry = state.log[state.log.length - 1];
    const key = state.log.length;
    logLength.current = key;
    const show = setTimeout(
      () => {
        sfx[entry.result?.reaction ?? "annoyed"]();
        if (entry.result && entry.result.total > 0) setTimeout(sfx.coin, 250);
        setToast({ key, entry });
      },
      entry.result ? BEAT_MS : 0,
    );
    return () => clearTimeout(show);
  }, [state.log]);

  useEffect(() => {
    if (!toast) return;
    const hide = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(hide);
  }, [toast]);

  // Keyboard shortcuts (handy on desktop): 1-3 pick a customer, Enter hands over, H asks for a hint, Esc pauses.
  const keys = useRef<{
    state: GameState;
    submit: () => void;
    select: (uid: number) => void;
    serve: () => void;
    step: (dir: -1 | 1) => void;
  }>({
    state,
    submit: () => {},
    select: () => {},
    serve: () => {},
    step: () => {},
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { state: s, serve, select, step } = keys.current;
      if (e.key === "Escape") {
        dispatch(
          s.paused ? { type: "RESUME", now: Date.now() } : { type: "PAUSE" },
        );
        return;
      }
      if (s.paused || e.metaKey || e.ctrlKey || e.altKey) return;
      // Enter on a focused button already clicks it; don't also hand over.
      const onButton =
        e.target instanceof Element &&
        e.target.closest("button, input, textarea");
      if (e.key === "Enter" && !onButton) {
        e.preventDefault();
        serve();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        step(e.key === "ArrowLeft" ? -1 : 1);
      } else if (e.key >= "1" && e.key <= "3") {
        const c = s.counter[Number(e.key) - 1];
        if (c) select(c.uid);
      } else if (
        e.key.toLowerCase() === "h" &&
        activeCustomer(s) &&
        !activeCustomer(s)!.usedHint
      ) {
        sfx.hint();
        dispatch({ type: "HINT" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch]);

  const add = (itemId: string, from?: Element) => {
    if (locked) return;
    sfx.tap();
    dispatch({ type: "ADD", itemId });
    if (from && bagRef.current) {
      const flight = {
        key: flightKey++,
        itemId,
        from: center(from),
        to: center(bagRef.current),
      };
      setFlights((f) => [...f, flight]);
    }
  };

  const remove = (itemId: string) => {
    if (locked) return;
    sfx.remove();
    dispatch({ type: "REMOVE", itemId });
  };

  const submit = () => {
    if (locked) return;
    sfx.handover();
    sfx.tie();
    // Motion moment: the bag is tied and slides over to the customer.
    const slot = document.querySelector(".customer-slot.active");
    if (
      bagRef.current &&
      slot &&
      active &&
      Object.keys(active.basket).length > 0
    ) {
      const handoff = {
        key: flightKey++,
        level: bagLevel(active.basket),
        from: center(bagRef.current),
        to: center(slot),
      };
      setHandoffs((h) => [...h, handoff]);
    }
    dispatch({ type: "SUBMIT" });
  };

  /** Hand over: walk back to the till first if we're at a rack. */
  const serve = () => {
    if (locked) return;
    walkTo("kasir", () => keys.current.submit());
  };

  const select = (uid: number) => {
    if (uid === state.activeUid) return;
    sfx.tap();
    dispatch({ type: "SELECT", uid });
  };

  useEffect(() => {
    keys.current = { state, submit, select, serve, step };
  });

  // A customer who is still reacting can stand beside a full counter for a moment.
  const slots = Math.max(state.config.maxAtCounter, state.counter.length);

  return (
    <div
      className={`store ${desktop ? "desktop" : ""} ${state.paused ? "paused" : ""}`}
    >
      <Hud
        day={state.day}
        timeLeft={timeLeft(state)}
        score={score}
        canPause={!state.paused}
        onPause={() => dispatch({ type: "PAUSE" })}
      />
      <ShopFloor
        desktop={desktop}
        keeper={keeper}
        counter={state.counter}
        slots={slots}
        activeUid={state.activeUid}
        clock={state.clock}
        locked={state.paused}
        onSelect={select}
        onZone={(id) => walkTo(id)}
      />
      <SpeechBubble
        customer={active}
        slot={0}
        slots={1}
        closed={closed}
        onHint={() => {
          sfx.hint();
          dispatch({ type: "HINT" });
        }}
      />
      <div className="work">
        <AnimatePresence mode="wait" initial={false}>
          {rack ? (
            <RackPanel
              key={rack}
              category={rack}
              cols={desktop ? 7 : 3}
              basket={active?.basket ?? {}}
              locked={locked}
              onAdd={add}
              onBack={() => walkTo("kasir")}
              onWalk={(id) => walkTo(id)}
            />
          ) : (
            <RackMap key="map" desktop={desktop} onWalk={(id) => walkTo(id)} />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {toast && <ResultToast key={toast.key} entry={toast.entry} />}
        </AnimatePresence>
      </div>
      <BasketBar
        owner={active?.order.customer}
        ownerUid={state.activeUid}
        basket={active?.basket ?? {}}
        locked={locked}
        compact={!desktop}
        bagRef={bagRef}
        onAdd={(id) => add(id)}
        onRemove={remove}
        onSubmit={serve}
      />
      {desktop && (
        <p className="key-help hud-font">
          ← → JALAN · 1-3 PILIH · ENTER SERAHKAN · H TANYA · ESC JEDA
        </p>
      )}

      <AnimatePresence>
        {state.paused && (
          <PauseMenu
            status={
              closed ? "TOKO TUTUP" : `SISA ${formatClock(timeLeft(state))}`
            }
            score={score}
            onResume={() => dispatch({ type: "RESUME", now: Date.now() })}
            onRestart={onRestart}
            onQuit={() => dispatch({ type: "QUIT" })}
          />
        )}
      </AnimatePresence>

      {/* Motion moment 2: the item flies from the shelf into the basket. */}
      {flights.map((f) => (
        <motion.img
          key={f.key}
          className="sprite flying"
          src={itemSprite(f.itemId).src}
          width={48}
          height={48}
          alt=""
          initial={{ x: f.from.x - 24, y: f.from.y - 24, scale: 1 }}
          animate={{
            x: f.to.x - 24,
            y: [f.from.y - 24, Math.min(f.from.y, f.to.y) - 90, f.to.y - 24],
            scale: [1, 1.1, 0.6],
          }}
          transition={{ duration: DUR.fly, ease: EASE.organic }}
          onAnimationComplete={() => {
            if (isBulky(f.itemId)) sfx.thud();
            else sfx.kresek();
            setFlights((all) => all.filter((x) => x.key !== f.key));
          }}
        />
      ))}
      {handoffs.map((h) => (
        <motion.img
          key={h.key}
          className="sprite flying"
          src={bagSprite(`${h.level}:tied`).src}
          width={84}
          height={90}
          alt=""
          initial={{
            x: h.from.x - 42,
            y: h.from.y - 45,
            scale: 1,
            rotate: 0,
            opacity: 1,
          }}
          animate={{
            x: h.to.x - 42,
            y: [h.from.y - 45, Math.min(h.from.y, h.to.y) - 120, h.to.y - 30],
            scale: [1, 1.05, 0.55],
            rotate: [0, -8, 6],
            opacity: [1, 1, 0],
          }}
          transition={{ duration: DUR.fly * 1.4, ease: EASE.organic }}
          onAnimationComplete={() =>
            setHandoffs((all) => all.filter((x) => x.key !== h.key))
          }
        />
      ))}
    </div>
  );
}
