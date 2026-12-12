import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type Dispatch } from "react";
import { bagSprite } from "../art/bag";
import { itemSprite } from "../art/items";
import { sfx } from "../audio/sfx";
import { BasketBar } from "../components/BasketBar";
import { Counter } from "../components/Counter";
import { Hud } from "../components/Hud";
import { PauseMenu } from "../components/PauseMenu";
import { ResultToast } from "../components/ResultToast";
import { Shelf } from "../components/Shelf";
import { ShopWall } from "../components/ShopWall";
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
  }>({
    state,
    submit: () => {},
    select: () => {},
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { state: s, submit, select } = keys.current;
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
        submit();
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

  const select = (uid: number) => {
    if (uid === state.activeUid) return;
    sfx.tap();
    dispatch({ type: "SELECT", uid });
  };

  useEffect(() => {
    keys.current = { state, submit, select };
  });

  // A customer who is still reacting can stand beside a full counter for a moment.
  const slots = Math.max(state.config.maxAtCounter, state.counter.length);
  const activeSlot = Math.max(
    0,
    state.counter.findIndex((c) => c.uid === active?.uid),
  );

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
      {desktop ? (
        <div className="shop-floor">
          <div className="wall-left">
            <ShopWall
              category="pipa"
              cols={2}
              basket={active?.basket ?? {}}
              locked={locked}
              onAdd={add}
            />
          </div>
          <div className="wall-back">
            <ShopWall
              category="semen"
              cols={3}
              basket={active?.basket ?? {}}
              locked={locked}
              onAdd={add}
            />
            <ShopWall
              category="cat"
              cols={3}
              basket={active?.basket ?? {}}
              locked={locked}
              onAdd={add}
            />
          </div>
          <div className="wall-right">
            <ShopWall
              category="listrik"
              cols={3}
              basket={active?.basket ?? {}}
              locked={locked}
              onAdd={add}
            />
            <ShopWall
              category="paku"
              cols={3}
              basket={active?.basket ?? {}}
              locked={locked}
              onAdd={add}
            />
          </div>
          <div className="shop-center">
            <Counter
              counter={state.counter}
              slots={slots}
              activeUid={state.activeUid}
              clock={state.clock}
              locked={state.paused}
              onSelect={select}
            />
            <SpeechBubble
              customer={active}
              slot={activeSlot}
              slots={slots}
              closed={closed}
              onHint={() => {
                sfx.hint();
                dispatch({ type: "HINT" });
              }}
            />

            <AnimatePresence>
              {toast && <ResultToast key={toast.key} entry={toast.entry} />}
            </AnimatePresence>
          </div>
          <div className="shop-till">
            <BasketBar
              owner={active?.order.customer}
              basket={active?.basket ?? {}}
              locked={locked}
              ownerUid={state.activeUid}
              compact={!desktop}
              bagRef={bagRef}
              onAdd={(id) => add(id)}
              onRemove={remove}
              onSubmit={submit}
            />
            <p className="key-help hud-font">
              1-3 PILIH · ENTER SERAHKAN · H TANYA · ESC JEDA
            </p>
          </div>
        </div>
      ) : (
        <>
          <Counter
            counter={state.counter}
            slots={slots}
            activeUid={state.activeUid}
            clock={state.clock}
            locked={state.paused}
            onSelect={select}
          />
          <SpeechBubble
            customer={active}
            slot={activeSlot}
            slots={slots}
            closed={closed}
            onHint={() => {
              sfx.hint();
              dispatch({ type: "HINT" });
            }}
          />
          <div className="work">
            <Shelf basket={active?.basket ?? {}} locked={locked} onAdd={add} />
            <BasketBar
              owner={active?.order.customer}
              basket={active?.basket ?? {}}
              locked={locked}
              ownerUid={state.activeUid}
              compact={!desktop}
              bagRef={bagRef}
              onAdd={(id) => add(id)}
              onRemove={remove}
              onSubmit={submit}
            />
            <AnimatePresence>
              {toast && <ResultToast key={toast.key} entry={toast.entry} />}
            </AnimatePresence>
          </div>
        </>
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
