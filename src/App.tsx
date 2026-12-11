import { MotionConfig } from "motion/react";
import { useEffect, useReducer, useState } from "react";
import { sfx } from "./audio/sfx";
import { initialState, reducer, scenarioById, shuffledScenarioIds } from "./game/state";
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
  const hash = useHash();

  const start = () => {
    sfx.start();
    dispatch({ type: "START", queue: shuffledScenarioIds(), now: Date.now() });
  };

  if (hash === "#gallery") return <Gallery />;

  return (
    <MotionConfig reducedMotion="user">
      <main className="app">
        {state.phase === "title" && <Title onStart={start} />}
        {(state.phase === "serving" || state.phase === "result") && <Store state={state} dispatch={dispatch} />}
        {state.phase === "summary" && (
          <Summary scenarios={state.queue.map(scenarioById)} results={state.results} onRestart={start} />
        )}
      </main>
    </MotionConfig>
  );
}
