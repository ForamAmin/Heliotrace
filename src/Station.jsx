import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useSolarWind, motion } from "./api";
import "./station.css";

const METRICS = {
  speed: { name: "Speed", unit: "km/s", term: "proton-speed", help: "How fast the protons travel." },
  density: { name: "Density", unit: "protons/cm³", term: "proton-density", help: "Protons in one cubic centimetre." },
  temperature: { name: "Temperature", unit: "K", term: "temperature", help: "How energetically protons move randomly." },
  pressure: { name: "Dynamic pressure", unit: "nPa", help: "How hard the wind pushes. Calculated from speed and density." },
  flux: { name: "Proton flux", unit: "million/cm²/s", help: "Protons crossing each square centimetre every second. Calculated." },
  arrival: { name: "Arrival time", unit: "minutes", help: "Estimated time to cover the last 1.5 million km." },
};
const BANDS = [["Slow (under 400)", (v) => v < 400], ["Moderate (400 to 500)", (v) => v >= 400 && v <= 500], ["Fast (over 500)", (v) => v > 500]];

const derive = (r) => ({ ...r, pressure: 1.6726e-6 * r.density * r.speed ** 2, flux: (r.density * r.speed) / 10, arrival: 1.5e6 / r.speed / 60 });
const clock = (t, zone = "Asia/Kolkata") => new Date(t).toLocaleTimeString("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" });
const num = (v) => v.toLocaleString("en-US", { maximumFractionDigits: v < 100 ? 2 : 0 });
const speedWord = (v) => (v < 400 ? "Slow" : v <= 500 ? "Moderate" : "Fast");
const densityWord = (v) => (v < 3 ? "Thin" : v <= 10 ? "Normal" : "Dense");
const angle = (side, vx) => (side == null || vx == null ? "no data" : `${((Math.atan2(side, -vx) * 180) / Math.PI).toFixed(1)}°`);

// SVG half-circle dial, 200 to 900 km/s. pathLength=100 lets the dash work as a percentage.
const DIAL = "M 20 110 A 90 90 0 0 1 200 110";
function Gauge({ speed, change, active, onClick }) {
  const pct = Math.max(0, Math.min(100, ((speed - 200) / 700) * 100));
  return (
    <button className="card" aria-pressed={active} onClick={onClick}>
      <span>Speed · {speedWord(speed)}</span>
      <svg viewBox="0 0 220 135" role="img" aria-label={`${num(speed)} km/s`}>
        <path d={DIAL} pathLength="100" className="dial" />
        <path d={DIAL} pathLength="100" className="fill" strokeDasharray={`${pct} 100`} />
        <text x="110" y="100" className="value">{num(speed)}</text>
        <text x="110" y="118">km/s</text>
        <text x="20" y="130">200</text><text x="200" y="130">900</text>
      </svg>
      <small>{change === null ? "" : `${change >= 0 ? "▲" : "▼"} ${num(Math.abs(change))} in 1 h`}</small>
    </button>
  );
}

function Stream({ speed, density }) {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current, g = c.getContext("2d");
    c.width = c.clientWidth; c.height = c.clientHeight;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ps = Array.from({ length: Math.min(600, Math.round(40 + density * 20)) }, () => ({ x: Math.random() * c.width, y: Math.random() * c.height }));
    let id;
    const draw = () => {
      const v = still || motion.stopped ? 0 : speed / 150;
      g.clearRect(0, 0, c.width, c.height); g.fillStyle = "#ffb347";
      for (const p of ps) { p.x = (p.x + v) % c.width; g.fillRect(p.x, p.y, speed / 50, 1.5); }
      id = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, [speed, density]);
  return <canvas ref={ref} className="stream" role="img" aria-label="Particle view of the solar wind" />;
}

function Chart({ data, k, height }) {
  return (
    <div className="chart" style={{ height }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid stroke="#1d2c4f" />
          <XAxis dataKey="time" type="number" domain={["dataMin", "dataMax"]} tickFormatter={(t) => clock(t)} stroke="#9db0d6" />
          <YAxis stroke="#9db0d6" width={70} domain={["auto", "auto"]} tickFormatter={num} />
          <Tooltip contentStyle={{ background: "#0c1530", border: 0 }} formatter={num} labelFormatter={(t) => clock(t) + " IST"} />
          <Line dataKey={k} name={METRICS[k].unit} stroke="#ffb347" dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function Station() {
  const { rows, error, checked, refresh } = useSolarWind();
  const [metric, setMetric] = useState("speed");
  const [hours, setHours] = useState(24);
  const [stopped, setStopped] = useState(motion.stopped);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [tab, setTab] = useState("Overview");

  useEffect(() => { document.body.classList.add("quiet"); return () => document.body.classList.remove("quiet"); }, []);

  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);

  const toggleMotion = () => {
    motion.stopped = !stopped;
    document.body.classList.toggle("still", !stopped);
    setStopped(!stopped);
  };
  const fetchNow = async () => {
    const before = rows.at(-1)?.time ?? 0;
    setBusy(true); setNote("");
    const newest = await refresh();
    setBusy(false); setNow(Date.now());
    setNote(newest === null ? "Fetch failed. Try again." : newest > before ? "Updated" : "No newer reading yet");
  };

  const buttons = (
    <div className="controls">
      <button onClick={fetchNow} disabled={busy}>{busy ? "Fetching…" : "Fetch now"}</button>
      <button onClick={toggleMotion} aria-pressed={stopped}>{stopped ? "Resume motion" : "Stop motion"}</button>
      <span role="status">{note}</span>
    </div>
  );

  if (!rows.length) return <main className="page"><h1>Dashboard</h1>{buttons}<p>{error ? `Could not load data: ${error}` : checked ? "No usable readings in the feed." : "Contacting NOAA…"}</p></main>;

  const all = rows.map(derive);
  const last = all.at(-1);
  const data = all.filter((r) => r.time >= last.time - hours * 3600000);
  const hourAgo = all.findLast((r) => r.time <= last.time - 3600000);
  const change = (k) => (hourAgo ? last[k] - hourAgo[k] : null);
  const late = now - last.time > 900000;
  const d = change("speed");
  const trend = d === null ? "" : Math.abs(d) < 20 ? "; speed steady over the past hour" : `; speed ${d > 0 ? "rising" : "falling"} over the past hour`;
  const values = data.map((r) => r[metric]);

  const download = () => {
    const keys = ["speed", "density", "temperature", "pressure", "flux"];
    const csv = [["time_utc", ...keys].join(","), ...data.map((r) => [new Date(r.time).toISOString(), ...keys.map((k) => r[k])].join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "heliotrace.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const card = (k) => {
    const c = change(k);
    return (
      <button className="card" key={k} aria-pressed={k === metric} onClick={() => setMetric(k)}>
        <span>{METRICS[k].name}{k === "speed" && ` · ${speedWord(last.speed)}`}{k === "density" && ` · ${densityWord(last.density)}`}</span>
        <p><strong>{num(last[k])}</strong> {METRICS[k].unit}</p>
        <small>{c === null ? "" : `${c >= 0 ? "▲" : "▼"} ${num(Math.abs(c))} in 1 h`}</small>
      </button>
    );
  };
  const ranges = (
    <div className="controls">
      {[1, 6, 24].map((h) => <button key={h} aria-pressed={h === hours} onClick={() => setHours(h)}>{h} h</button>)}
    </div>
  );

  return (
    <main className="page station">
      <header className="top">
        <div>
          <h1>Dashboard</h1>
          <p><span className={late || error ? "dot late" : "dot"} />{error ? "Refresh failed, showing older data" : late ? "Data delayed" : "Receiving"} from {last.source} at {clock(last.time)} IST ({clock(last.time, "UTC")} UTC)</p>
        </div>
        {buttons}
      </header>

      <div className="tabs">
        {["Overview", "Trends", "Data"].map((t) => <button key={t} aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>)}
      </div>

      {tab === "Overview" && <>
        <p className="summary">{speedWord(last.speed)}, {densityWord(last.density).toLowerCase()} wind{trend}.</p>
        <div className="cards">
          <Gauge speed={last.speed} change={change("speed")} active={metric === "speed"} onClick={() => setMetric("speed")} />
          {["density", "temperature"].map(card)}
        </div>
        <div className="cards slim">{["pressure", "flux", "arrival"].map(card)}</div>
        <Stream speed={last.speed} density={last.density} />
        <section className="panel">
          <div className="top"><h2>{METRICS[metric].name}</h2>{ranges}</div>
          <Chart data={data} k={metric} height="18rem" />
          <p>Lowest {num(Math.min(...values))}, average {num(values.reduce((a, b) => a + b, 0) / values.length)}, highest {num(Math.max(...values))} {METRICS[metric].unit}</p>
        </section>
        <details className="panel">
          <summary>What do these mean?</summary>
          {Object.entries(METRICS).map(([k, m]) => <p key={k}><b>{m.name}:</b> {m.help} {m.term && <Link to={`/glossary#${m.term}`}>Learn more</Link>}</p>)}
          <p>Flow drift from the Sun–Earth line: sideways {angle(last.vy, last.vx)}, up or down {angle(last.vz, last.vx)}.</p>
        </details>
      </>}

      {tab === "Trends" && <>
        {ranges}
        <div className="trends">
          {["speed", "density", "temperature"].map((k) => <section className="panel" key={k}><h2>{METRICS[k].name}</h2><Chart data={data} k={k} height="12rem" /></section>)}
          <section className="panel">
            <h2>Speed breakdown</h2>
            {BANDS.map(([label, test]) => {
              const pct = Math.round((data.filter((r) => test(r.speed)).length / data.length) * 100);
              return <div className="band" key={label}><span>{label}</span><meter min="0" max="100" value={pct} /><span>{pct}%</span></div>;
            })}
            <p>Simple guides, not an official storm warning.</p>
          </section>
        </div>
      </>}

      {tab === "Data" && <section className="panel">
        <div className="top"><h2>Recent readings</h2><div className="controls"><button onClick={download}>Download CSV</button></div></div>
        {ranges}
        <div className="scroll">
          <table>
            <thead><tr><th>IST</th><th>km/s</th><th>p/cm³</th><th>K</th><th>nPa</th></tr></thead>
            <tbody>{data.slice(-20).reverse().map((r) => <tr key={r.time}><td>{clock(r.time)}</td><td>{num(r.speed)}</td><td>{num(r.density)}</td><td>{num(r.temperature)}</td><td>{num(r.pressure)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>}
    </main>
  );
}