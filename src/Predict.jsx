import { useEffect, useState } from "react";
import Orb from "./Orb";
import { predict } from "./predictModel";
import "./predict.css";

const level = (v) => (v < 400 ? "slow" : v < 500 ? "moderate" : "fast");

function useCountUp(target) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let frame;
    const start = performance.now();
    const tick = (t) => {
      const p = Math.min(Math.max((t - start) / 600, 0), 1);
      setValue(target * (1 - (1 - p) ** 3));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return Math.round(value);
}

function Result({ data, flash }) {
  const speed = useCountUp(data.predicted);
  const diff = Math.round(data.predicted) - Math.round(data.current);
  const change = diff === 0 ? "Same as" : `${diff > 0 ? "Up" : "Down"} ${Math.abs(diff)} km/s from`;
  const width = Math.min(Math.max(((data.predicted - 250) / 550) * 100, 2), 100);

  return (
    <div className="result">
      <p className={flash ? "value flash" : "value"}>
        <span>{speed}</span> km/s, {level(data.predicted)}
      </p>
      <p>{change} the last full hour ({Math.round(data.current)} km/s)</p>
      <div className="bar"><i style={{ "--w": `${width}%` }} /></div>
      <div className="scale">
        <span style={{ left: "0%" }}>250</span>
        <span style={{ left: "27.3%" }}>400</span>
        <span style={{ left: "45.5%" }}>500</span>
        <span style={{ right: 0 }}>800+</span>
      </div>
      <p className="note">
        Typical error: about {Math.round(data.meta.test_mae)} km/s. Experimental estimate.
      </p>
    </div>
  );
}

export default function Predict() {
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.body.classList.add("predict-page");
    return () => document.body.classList.remove("predict-page");
  }, []);

  async function onClick() {
    setBusy(true);
    setError("");
    try {
      // short minimum wait so the loading state does not flicker
      const [next] = await Promise.all([predict(), new Promise((r) => setTimeout(r, 600))]);
      setFlash(!!data && Math.round(data.predicted) !== Math.round(next.predicted));
      setData(next);
    } catch (e) {
      setError(e.message);
      setData(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="predict">
      <h1>How fast will the solar wind be in the next hour?</h1>
      <p>
        The Sun constantly blows out charged particles. This estimates their speed,
        measured in space just before they reach Earth.
      </p>
      <div className="space" role="img" aria-label="Solar wind flowing from the Sun to Earth, not to scale">
        <Orb type="sun" />
        <div className="wind" style={{ "--time": `${1200 / (data?.predicted ?? 400)}s` }}>
          {Array.from({ length: 18 }, (_, i) => (
            <i key={i} style={{ top: `${(i * 37) % 100}%`, "--delay": (i * 0.618) % 1 }} />
          ))}
        </div>
        <Orb type="earth" />
      </div>
      <p className="note">Sizes and distances are not to scale.</p>

      <button className="go" onClick={onClick} disabled={busy}>
        {busy ? <><i className="spin" /> Running model...</> : "Predict"}
      </button>

      <section className={busy ? "card loading" : "card"} aria-live="polite" aria-busy={busy}>
        {busy ? (
          <div className="skeleton"><i /><i /><i /><i /></div>
        ) : error ? (
          <p>Could not predict: {error}. Please try again later.</p>
        ) : data ? (
          <Result data={data} flash={flash} />
        ) : (
          <p>Press Predict to see the estimate.</p>
        )}
      </section>
    </main>
  );
}