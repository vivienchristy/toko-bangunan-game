import { motion } from "motion/react";
import { useEffect, useRef, useState, type Dispatch } from "react";
import { itemSprite } from "../art/items";
import { sfx } from "../audio/sfx";
import { BasketBar } from "../components/BasketBar";
import { Hud } from "../components/Hud";
import { ResultPanel } from "../components/ResultPanel";
import { Scene } from "../components/Scene";
import { Shelf } from "../components/Shelf";
import { scenarioById, type Action, type GameState } from "../game/state";
import { DUR, EASE } from "../motion/tokens";

type Point = { x: number; y: number };
type Flight = { key: number; itemId: string; from: Point; to: Point };

let flightKey = 0;
const center = (el: Element): Point => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/** The serving + result phases: one store scene, with the result sliding up over the shelf. */
export function Store({ state, dispatch }: { state: GameState; dispatch: Dispatch<Action> }) {
  const scenario = scenarioById(state.queue[state.index]);
  const result = state.phase === "result" ? state.results[state.results.length - 1] : null;
  const score = state.results.reduce((s, r) => s + r.total, 0);

  const [pending, setPending] = useState(false);
  const [flights, setFlights] = useState<Flight[]>([]);
  const stripRef = useRef<HTMLDivElement>(null);
  const locked = pending || result !== null;

  useEffect(() => {
    if (result) sfx[result.reaction]();
  }, [result]);

  const add = (itemId: string, from?: Element) => {
    if (locked) return;
    sfx.tap();
    dispatch({ type: "ADD", itemId });
    if (from && stripRef.current) {
      const flight = { key: flightKey++, itemId, from: center(from), to: center(stripRef.current) };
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
    const now = Date.now();
    setPending(true);
    sfx.handover();
    // Motion moment 4: a short beat before the customer reacts.
    setTimeout(() => {
      setPending(false);
      dispatch({ type: "SUBMIT", now });
    }, DUR.beat * 1000);
  };

  return (
    <div className="store">
      <Hud position={state.index + 1} count={state.queue.length} score={score} />
      <Scene
        scenario={scenario}
        reaction={result?.reaction ?? null}
        pending={pending}
        usedHint={state.usedHint}
        onHint={() => {
          sfx.hint();
          dispatch({ type: "HINT" });
        }}
      />
      <div className="work">
        <Shelf basket={state.basket} locked={locked} onAdd={add} />
        <BasketBar
          basket={state.basket}
          locked={locked}
          stripRef={stripRef}
          onAdd={(id) => add(id)}
          onRemove={remove}
          onSubmit={submit}
        />
        {result && (
          <ResultPanel
            key={state.index}
            scenario={scenario}
            result={result}
            isLast={state.index === state.queue.length - 1}
            onNext={() => dispatch({ type: "NEXT", now: Date.now() })}
          />
        )}
      </div>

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
            sfx.drop();
            setFlights((all) => all.filter((x) => x.key !== f.key));
          }}
        />
      ))}
    </div>
  );
}
