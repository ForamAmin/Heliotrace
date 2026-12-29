import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useNasaImages, useSolarWind } from "./api";
import Orb from "./Orb";
import Intro from "./Intro";
import Reveal from "./Reveal";

const STOPS = [
  ["The corona lets go", "The Sun's outer atmosphere is so hot that particles escape its gravity.", "plasma"],
  ["Across the dark", "They race outward as the solar wind, carrying the Sun's magnetic field.", "solar-wind"],
  ["Meeting Earth's shield", "Our magnetic field turns most of the stream aside.", "proton-speed"],
  ["The sky answers", "Some energy gets in, and the polar skies can glow.", "aurora"],
];

export default function Home() {
  const images = useNasaImages("solar dynamics observatory sun");
  const { rows } = useSolarWind();
  const [i, setI] = useState(0);
  const [speed, setSpeed] = useState(450);

  useEffect(() => {
    const id = setInterval(() => setI((n) => n + 1), 6000);
    return () => clearInterval(id);
  }, []);

  const img = images.length ? images[i % images.length] : null;
  const now = rows.at(-1);
  const hours = 150e6 / speed / 3600;

  return (
    <main>
      <Intro />
      <header className="hero" style={img && { backgroundImage: `linear-gradient(90deg,#050a18 20%,transparent 75%),url("${img.src}")` }}>
        <h1>The Sun is breathing on us.</h1>
        <p>HelioTrace follows the solar wind, the stream of charged particles flowing from the Sun toward Earth.</p>
        <Link className="button" to="/station">Explore live data</Link>
        {img && <small>Image: NASA, {img.title}</small>}
      </header>

      <Reveal className="cosmos">
        <Orb type="sun" />
        <div className="reading">
          <h2>Right now, upstream of Earth</h2>
          <p className="big">{now ? `${Math.round(now.speed)} km/s` : "Listening…"}</p>
          <p>Latest solar wind speed</p>
        </div>
        <Orb type="earth" />
        <Link className="button" to="/station">Open dashboard</Link>
      </Reveal>

      <div className="journey">
        <h2>Follow one gust</h2>
        {STOPS.map(([title, text, term]) => (
          <Reveal key={term} className="stop">
            <h3>{title}</h3><p>{text}</p>
            <Link to={`/glossary#${term}`}>What does this mean?</Link>
          </Reveal>
        ))}
      </div>

      <Reveal className="race">
        <h2>Race the wind</h2>
        <label htmlFor="speed">Pick a speed: {speed} km/s</label>
        <input id="speed" type="range" min="250" max="900" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
        <p className="big">{hours.toFixed(0)} hours</p>
        <p>Approximate travel time from the Sun to Earth at a steady {speed} km/s.</p>
        <div className="track" aria-hidden="true"><span style={{ animationDuration: `${hours / 15}s` }} /></div>
        {now && <button onClick={() => setSpeed(Math.round(now.speed))}>Use the live speed</button>}
      </Reveal>

      <Reveal className="ending">
        <h2>How this station works</h2>
        <p>Where the numbers come from, how often they refresh and where they can fail.</p>
        <Link to="/about">Read about HelioTrace</Link>
      </Reveal>
    </main>
  );
}
