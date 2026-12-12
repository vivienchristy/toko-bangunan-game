import { MotionConfig } from "motion/react";
import { useEffect, useReducer, useRef, useState } from "react";
import { sfx } from "./audio/sfx";
import {
  clearDay,
  loadDay,
  loadStats,
  recordDay,
  saveDay,
  saveStats,
} from "./game/save";
import { initialState, newDay, reducer } from "./game/state";
import { Gallery } from "./screens/Gallery";
import { Store } from "./screens/Store";
import { Summary } from "./screens/Summary";
import { Title } from "./screens/Title";
import { useIsDesktop } from "./hooks/useIsDesktop";

function useHash() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return hash;
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [savedDay, setSavedDay] = useState(() => loadDay(Date.now()));
  const [stats, setStats] = useState(loadStats);
  const [newBest, setNewBest] = useState(false);
  const hash = useHash();
  const desktop = useIsDesktop();

  // Save the day while it is being played: at most once a second (the game loop ticks
  // ten times a second), and right away when it pauses, e.g. as the phone locks.
  const lastSave = useRef(0);
  useEffect(() => {
    if (state.phase !== "open") return;
    const now = Date.now();
    if (state.paused || now - lastSave.current >= 1000) {
      saveDay(state);
      lastSave.current = now;
    }
  }, [state]);

  // Back on the title screen: look for a day to continue.
  useEffect(() => {
    if (state.phase === "title") setSavedDay(loadDay(Date.now()));
  }, [state.phase]);

  // Day finished: drop the saved day and add it to the records (once, even if this runs twice).
  useEffect(() => {
    if (state.phase !== "summary") return;
    clearDay();
    const r = recordDay(
      loadStats(),
      state.dayId,
      state.log.map((e) => e.result),
      state.log.map((e) => e.order.id),
    );
    if (r.changed) {
      saveStats(r.stats);
      setStats(r.stats);
      setNewBest(r.newBest);
    }
  }, [state.phase, state.dayId, state.log]);

  const start = () => {
    sfx.start();
    setNewBest(false);
    const current = loadStats();
    const day = current.daysPlayed + 1;
    dispatch({
      type: "START",
      plan: newDay(day, current.lastRequests),
      day,
      now: Date.now(),
    });
  };

  const continueDay = () => {
    const day = loadDay(Date.now());
    if (!day) return setSavedDay(null);
    sfx.start();
    dispatch({ type: "LOAD", state: day });
  };

  if (hash === "#gallery") return <Gallery />;

  return (
    <MotionConfig reducedMotion="user">
      <main className={`app ${desktop ? "wide" : ""}`}>
        {state.phase === "title" && (
          <Title
            savedDay={savedDay}
            stats={stats}
            onNewDay={start}
            onContinue={continueDay}
            desktop={desktop}
          />
        )}
        {state.phase === "open" && (
          <Store state={state} dispatch={dispatch} onRestart={start} />
        )}
        {state.phase === "summary" && (
          <Summary
            log={state.log}
            day={state.day}
            bestScore={stats.bestScore}
            newBest={newBest}
            desktop={desktop}
            onRestart={start}
            onMenu={() => dispatch({ type: "QUIT" })}
          />
        )}
      </main>
    </MotionConfig>
  );
}
