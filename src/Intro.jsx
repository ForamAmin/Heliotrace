import { useEffect, useLayoutEffect, useState } from "react";

const LINES = [["THE", "SUN"], ["IS", "BREATHING"], ["ON", "US"]];
const TOTAL = 6;          // number of words
const LEAVE = TOTAL + 1;  // words fade out
const END = LEAVE + 1;    // page appears
let played = false;

export default function Intro() {
  const [step, setStep] = useState(() =>
    played || matchMedia("(prefers-reduced-motion: reduce)").matches ? END : 0
  );
  const done = step === END;

  useLayoutEffect(() => {
    document.body.classList.toggle("intro-on", !done);
    return () => document.body.classList.remove("intro-on");
  }, [done]);

  useEffect(() => {
    if (done) { played = true; return; }
    let wait = 900;                  // pause between words
    if (step === 0) wait = 500;      // black screen
    if (step === TOTAL) wait = 1200; // full line rests
    if (step === LEAVE) wait = 600;  // fade out
    const id = setTimeout(() => setStep(step + 1), wait);
    return () => clearTimeout(id);
  }, [step, done]);

  if (done) return null;

  const darkness = step === LEAVE ? 0 : 1 - (Math.min(step, TOTAL) / TOTAL) * 0.75;
  let count = 0;

  return (
    <div className="intro" style={{ background: `rgba(0,0,0,${darkness})` }}>
      <p className={step === LEAVE ? "leaving" : ""}>
        {LINES.map((line) => (
          <span className="line" key={line.join()}>
            {line.map((word) => {
              const on = count++ < step;
              return <span key={word} className={on ? "word on" : "word"}>{word}</span>;
            })}
          </span>
        ))}
      </p>
      <button onClick={() => setStep(END)}>Skip intro</button>
    </div>
  );
}