import { MotionConfig } from "motion/react";
import { useEffect, useReducer, useState } from "react";
import { sfx } from "./audio/sfx";
import { clearDay, loadDay, loadStats, recordDay, saveDay, saveStats } from "./game/save";
import { initialState, newDay, reducer } from "./game/state";
import { Gallery } from "./screens/Gallery";
import { Store } from "./screens/Store";
import { Summary } from "./screens/Summary";
import { Title } from "./screens/Title";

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

  // Save the day after every change while it is being played.
  useEffect(() => {
    if (state.phase === "serving" || state.phase === "result") saveDay(state, Date.now());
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
      state.results,
      state.queue.map((o) => o.id),
    );
    if (r.changed) {
      saveStats(r.stats);
      setStats(r.stats);
      setNewBest(r.newBest);
    }
  }, [state.phase, state.dayId, state.results, state.queue]);

  const start = () => {
    sfx.start();
    setNewBest(false);
    dispatch({ type: "START", queue: newDay(loadStats().lastRequests), now: Date.now() });
  };

  const continueDay = () => {
    const day = loadDay(Date.now());
    if (!day) return setSavedDay(null);
    sfx.start();
    dispatch({ type: "LOAD", state: day });
  };

  if (hash === "#gallery") return <Gallery />;

  // While a day is being played its number is the next one; on the summary it is already recorded.
  const dayNumber = stats.daysPlayed + (state.phase === "summary" ? 0 : 1);

  return (
    <MotionConfig reducedMotion="user">
      <main className="app">
        {state.phase === "title" && (
          <Title savedDay={savedDay} stats={stats} onNewDay={start} onContinue={continueDay} />
        )}
        {(state.phase === "serving" || state.phase === "result") && (
          <Store state={state} dispatch={dispatch} day={dayNumber} onRestart={start} />
        )}
        {state.phase === "summary" && (
          <Summary
            scenarios={state.queue}
            results={state.results}
            day={dayNumber}
            bestScore={stats.bestScore}
            newBest={newBest}
            onRestart={start}
            onMenu={() => dispatch({ type: "QUIT" })}
          />
        )}
      </main>
    </MotionConfig>
  );
}
