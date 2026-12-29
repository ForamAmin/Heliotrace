import * as ort from "onnxruntime-web";

ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;

const NOAA = "https://services.swpc.noaa.gov/json/rtsw/";
const HOUR = 3600000;
const WIND = { speed: "proton_speed", density: "proton_density", temperature: "proton_temperature" };
const MAG = { bt: "bt", bz: "bz_gsm" };

async function addHourly(file, fields, out) {
  const res = await fetch(NOAA + file);
  if (!res.ok) throw new Error("NOAA feed unavailable");
  for (const r of await res.json()) {
    if (!r.active) continue;
    let t = r.time_tag;
    if (typeof t === "string" && !t.endsWith("Z")) t += "Z";
    const h = Math.floor(new Date(t).getTime() / HOUR);
    for (const [name, key] of Object.entries(fields)) {
      const v = r[key];
      if (v == null || v <= -999) continue; // missing (bz can be negative)
      ((out[name] ??= {})[h] ??= []).push(v);
    }
  }
}

export async function predict() {
  const meta = await (await fetch("/meta.json")).json();
  const raw = {};
  await Promise.all([
    addHourly("rtsw_wind_1m.json", WIND, raw),
    addHourly("rtsw_mag_1m.json", MAG, raw),
  ]);
  const now = Math.floor(Date.now() / HOUR) - 1; // last complete hour

  const get = (name, lag) => {
    const v = raw[name]?.[now - lag];
    if (!v) throw new Error(`Missing ${name}, ${lag}h back`);
    return v.reduce((a, b) => a + b, 0) / v.length;
  };
  const series = (name, n) => Array.from({ length: n }, (_, i) => get(name, i));

  const x = meta.features.map((f) => {
    const [name, kind] = f.split("_");
    if (kind.startsWith("lag")) return get(name, Number(kind.slice(3)));
    if (kind === "change6") return get(name, 0) - get(name, 6);
    const s = series(name, 12); // std12, same as pandas
    const mean = s.reduce((a, b) => a + b, 0) / 12;
    return Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / 11);
  });

  const session = await ort.InferenceSession.create("/model.onnx");
  const input = new ort.Tensor("float32", Float32Array.from(x), [1, x.length]);
  const out = await session.run({ [session.inputNames[0]]: input });
  const current = get("speed", 0);
  return { current, predicted: current + out[session.outputNames[0]].data[0], meta };
}