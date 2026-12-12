import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type Dispatch } from "react";
import { bagSprite } from "../art/bag";
import { standX, ZONES, type ZoneId } from "../art/interior";
import {
  blocked,
  MAP_MIN,
  mapLayout,
  mapPath,
  zoneAt,
  type Pt,
} from "../art/shopMap";
import { itemSprite } from "../art/items";
import { startMusic, stopMusic } from "../audio/music";
import { sfx } from "../audio/sfx";
import { BasketBar } from "../components/BasketBar";
import { Hud } from "../components/Hud";
import { PauseMenu } from "../components/PauseMenu";
import { ResultToast } from "../components/ResultToast";
import { RackMap, RackPanel } from "../components/RackPanel";
import { dirOf, STEP, type Dir, type Keeper } from "../components/keeper";
import { ShopFloor } from "../components/ShopFloor";
import { ShopMap } from "../components/ShopMap";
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
type Handoff = {
  key: number;
  level: 0 | 1 | 2 | 3;
  from: Point;
  to: Point;
  /** Seconds before it sets off (a bag handed back waits for the first to land). */
  delay?: number;
};

/** How often the game loop runs. 10 times a second is smooth enough for bars and clocks. */
const TICK_MS = 100;
const TOAST_MS = 3_500;
/** Walking: a short start-up plus time per art pixel of distance (a strip rack is 48 wide). */
const WALK_BASE_MS = 160;
const WALK_MS_PER_PX = 7;
/** Steering with the arrow keys (desktop): time per art pixel. */
const STEER_MS_PER_PX = 8;
/** One footstep sound per walk cycle of the sprite (260 ms), so sound and legs stay in step. */
const STEP_SOUND_MS = 260;
const ARROWS: Record<string, Dir> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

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

  // The shopkeeper walks between the customers and the racks. Walking takes
  // real (game) time, so a smart route matters when customers are waiting.
  // Phone: along the strip of the back wall. Desktop: the aisles of the map.
  const [mapSize, setMapSize] = useState(MAP_MIN);
  // Desktop: customers pay at the kasir on their way out, and the score
  // counts up when their coins land, not the moment the bag is handed over.
  const atCounterOwed = state.counter.reduce(
    (sum, c) => sum + Math.max(0, c.result?.total ?? 0),
    0,
  );
  const [paidIn, setPaidIn] = useState(() => score - atCounterOwed);
  // Start counting from the real score on a new scene or a restarted day.
  useEffect(() => {
    setPaidIn(score - atCounterOwed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desktop, state.day]);
  useEffect(() => {
    if (score < paidIn) setPaidIn(score - atCounterOwed);
  }, [score, paidIn, atCounterOwed]);
  const shownScore = desktop ? Math.min(score, paidIn) : score;
  const layout = mapLayout(mapSize.w, mapSize.h);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const spot = (id: ZoneId): Pt =>
    desktop ? layout.stand[id] : { x: standX(id), y: 0 };
  /** Which way they face once they're there: at the racks, towards the rack. */
  const restDir = (id: ZoneId | null, was: Dir): Dir =>
    id === null ? was : id !== "kasir" ? "up" : desktop ? "right" : "down";
  const [keeper, setKeeper] = useState<Keeper>(() => ({
    at: "kasir",
    pos: spot("kasir"),
    dir: restDir("kasir", "down"),
    moving: false,
    segMs: 0,
  }));
  const keeperRef = useRef(keeper);
  keeperRef.current = keeper;
  /** Where the shopkeeper really is, mid-walk too (the map reports it as they move). */
  const livePos = useRef<Pt>(keeper.pos);
  const walkTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(walkTimer.current), []);
  // A new scene (phone/desktop) or a resized map: stand at the same zone in it.
  useEffect(() => {
    clearTimeout(walkTimer.current);
    setKeeper((k) => {
      const at = k.at ?? "kasir";
      const pos = spot(at);
      livePos.current = pos;
      return {
        ...k,
        at,
        pos,
        dir: restDir(at, k.dir),
        moving: false,
        segMs: 0,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desktop, mapSize.w, mapSize.h]);
  const walkTo = (id: ZoneId, then?: () => void) => {
    const cur = keeperRef.current;
    if (cur.at === id && !cur.moving) {
      then?.();
      return;
    }
    clearTimeout(walkTimer.current);
    stopSteering(false);
    const to = spot(id);
    const from = desktop ? livePos.current : cur.pos;
    const legs = desktop ? mapPath(layout, from, to) : [to];
    const walkLeg = (i: number, from: Pt) => {
      const p = legs[i];
      if (!p) {
        setKeeper((k) => ({
          ...k,
          moving: false,
          dir: restDir(id, k.dir),
          segMs: 0,
        }));
        then?.();
        return;
      }
      const ms = Math.round(
        (i === 0 ? WALK_BASE_MS : 0) +
          (Math.abs(p.x - from.x) + Math.abs(p.y - from.y)) * WALK_MS_PER_PX,
      );
      setKeeper({
        at: id,
        pos: p,
        dir: dirOf(from, p),
        moving: true,
        segMs: ms,
      });
      walkTimer.current = setTimeout(() => walkLeg(i + 1, p), ms);
    };
    walkLeg(0, from);
  };

  // Desktop: hold the arrow keys to walk anywhere; furniture and walls block
  // you. Stop in front of a rack and it opens.
  const steer = useRef<{ held: Dir[]; raf: number; last: number }>({
    held: [],
    raf: 0,
    last: 0,
  });
  const stopSteering = (settle = true) => {
    const s = steer.current;
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    s.last = 0;
    if (!settle) return;
    const at = zoneAt(layoutRef.current, livePos.current);
    setKeeper((k) => ({
      ...k,
      at,
      pos: livePos.current,
      moving: false,
      segMs: 0,
      dir: restDir(at, k.dir),
    }));
  };
  const steerFrame = (t: number) => {
    const s = steer.current;
    const dir = s.held[s.held.length - 1];
    if (!dir || keys.current.state.paused) {
      s.held = [];
      stopSteering();
      return;
    }
    const dt = s.last ? Math.min(50, t - s.last) : 0;
    s.last = t;
    const l = layoutRef.current;
    const p = livePos.current;
    const v = dt / STEER_MS_PER_PX;
    const next = { x: p.x + STEP[dir].x * v, y: p.y + STEP[dir].y * v };
    if (!blocked(l, next)) livePos.current = next;
    setKeeper({
      at: zoneAt(l, livePos.current),
      pos: livePos.current,
      dir,
      moving: true,
      segMs: 0,
    });
    s.raf = requestAnimationFrame(steerFrame);
  };
  const steerKey = (dir: Dir, down: boolean) => {
    const s = steer.current;
    s.held = s.held.filter((d) => d !== dir);
    if (down) s.held.push(dir);
    // Let go of the last key: stop right here (don't wait for the next frame).
    if (!down && !s.held.length && s.raf) stopSteering();
    if (down && !s.raf) {
      clearTimeout(walkTimer.current);
      s.raf = requestAnimationFrame(steerFrame);
    }
  };
  useEffect(() => () => cancelAnimationFrame(steer.current.raf), []);
  const step = (dir: -1 | 1) => {
    const i = ZONES.findIndex(
      (z) => z.id === (keeperRef.current.at ?? "kasir"),
    );
    const next = ZONES[i + dir];
    if (next) walkTo(next.id);
  };
  // Music while the shop is open; it stops for the pause menu and at closing.
  const musicOn = !state.paused && !closed;
  useEffect(() => {
    if (!musicOn) return;
    startMusic();
    return stopMusic;
  }, [musicOn]);

  // Footsteps while walking, in time with the walk cycle.
  useEffect(() => {
    if (!keeper.moving || state.paused) return;
    sfx.step();
    const id = setInterval(sfx.step, STEP_SOUND_MS);
    return () => clearInterval(id);
  }, [keeper.moving, state.paused]);
  /** The rack the shopkeeper is standing at, if any. */
  const rack =
    !keeper.moving && keeper.at && keeper.at !== "kasir" ? keeper.at : null;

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
    steerKey: (dir: Dir, down: boolean) => void;
    desktop: boolean;
  }>({
    state,
    submit: () => {},
    select: () => {},
    serve: () => {},
    step: () => {},
    steerKey: () => {},
    desktop: false,
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const {
        state: s,
        serve,
        select,
        step,
        steerKey,
        desktop: wide,
      } = keys.current;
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
      } else if (ARROWS[e.key] && wide) {
        e.preventDefault();
        if (!e.repeat) steerKey(ARROWS[e.key], true);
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
    const onKeyUp = (e: KeyboardEvent) => {
      if (ARROWS[e.key]) keys.current.steerKey(ARROWS[e.key], false);
    };
    // Letting go of everything when the window loses focus, so no key sticks.
    const onBlur = () =>
      (Object.values(ARROWS) as Dir[]).forEach((d) =>
        keys.current.steerKey(d, false),
      );
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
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

  // A wrong bag: the customer frowns, grumbles and hands it back across the counter.
  const complainedAt = active?.complaint?.at;
  useEffect(() => {
    if (complainedAt === undefined) return;
    const back = DUR.fly * 1.4;
    const t = setTimeout(sfx.annoyed, back * 1000);
    const slot = document.querySelector(".customer-slot.active");
    const level = active ? bagLevel(active.basket) : 0;
    if (slot && bagRef.current)
      setHandoffs((h) => [
        ...h,
        {
          key: flightKey++,
          level,
          from: center(slot),
          to: center(bagRef.current!),
          delay: back,
        },
      ]);
    return () => clearTimeout(t);
    // Only a new complaint should send the bag back, not other changes to the customer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complainedAt]);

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
    keys.current = { state, submit, select, serve, step, steerKey, desktop };
  });

  // A customer who is still reacting can stand beside a full counter for a moment.
  const slots = Math.max(state.config.maxAtCounter, state.counter.length);

  const sceneProps = {
    keeper,
    counter: state.counter,
    slots,
    activeUid: state.activeUid,
    clock: state.clock,
    locked: state.paused,
    onSelect: select,
    onZone: (id: ZoneId) => walkTo(id),
  };
  const bubble = (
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
  );
  const work = (
    <div className="work">
      <AnimatePresence mode="wait" initial={false}>
        {rack ? (
          <RackPanel
            key={rack}
            category={rack}
            cols={desktop ? 4 : 3}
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
  );
  const basket = (
    <BasketBar
      owner={active?.order.customer}
      ownerUid={state.activeUid}
      basket={active?.basket ?? {}}
      locked={locked}
      compact
      bagRef={bagRef}
      onAdd={(id) => add(id)}
      onRemove={remove}
      onSubmit={serve}
    />
  );

  return (
    <div
      className={`store ${desktop ? "desktop" : ""} ${state.paused ? "paused" : ""}`}
    >
      <Hud
        day={state.day}
        timeLeft={timeLeft(state)}
        score={shownScore}
        canPause={!state.paused}
        onPause={() => dispatch({ type: "PAUSE" })}
      />
      {desktop ? (
        <div className="desk">
          <ShopMap
            {...sceneProps}
            paused={state.paused}
            onSize={setMapSize}
            onHint={() => {
              sfx.hint();
              dispatch({ type: "HINT" });
            }}
            onPaidIn={(n) => setPaidIn((p) => p + n)}
            onKeeperAt={(p) => {
              if (!steer.current.raf) livePos.current = p;
            }}
          />
          <div className="desk-side">
            {work}
            {basket}
          </div>
        </div>
      ) : (
        <>
          <ShopFloor {...sceneProps} />
          {bubble}
          {work}
          {basket}
        </>
      )}
      {desktop && (
        <p className="key-help hud-font">
          KLIK RAK ATAU ← ↑ → ↓ UNTUK JALAN · 1-3 PILIH · ENTER SERAHKAN · H
          TANYA · ESC JEDA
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
          transition={{
            duration: DUR.fly * 1.4,
            ease: EASE.organic,
            delay: h.delay ?? 0,
          }}
          onAnimationComplete={() =>
            setHandoffs((all) => all.filter((x) => x.key !== h.key))
          }
        />
      ))}
    </div>
  );
}
