import { useEffect, useState } from "react";

const WIND = "https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json";

let windCache = { rows: [], error: "", checked: null };
const imageCache = {};
export const motion = { stopped: false }; // read by every animation loop

export function useSolarWind() {
  const [state, set] = useState(windCache);
  useEffect(() => { windCache = state; }, [state]);
  useEffect(() => {
    const load = (window.loadWind = async () => {
      try {
        const res = await fetch(WIND, { cache: "no-store" });
        if (!res.ok) throw new Error(`NOAA replied ${res.status}`);
        const rows = (await res.json())
          .filter((r) => r.active && r.proton_speed !== null && r.proton_density !== null && r.proton_temperature !== null)
          .map((r) => ({ time: Date.parse(r.time_tag + "Z"), speed: r.proton_speed, density: r.proton_density, temperature: r.proton_temperature, source: r.source, vx: r.proton_vx_gsm, vy: r.proton_vy_gsm, vz: r.proton_vz_gsm }))
          .sort((a, b) => a.time - b.time);
        set({ rows, error: "", checked: Date.now() });
        return rows.at(-1)?.time ?? 0;
      } catch (e) {
        set((s) => ({ ...s, error: e.message, checked: Date.now() }));
        return null;
      }
    });
    load();
    const id = setInterval(load, 180000); // every 3 minutes
    return () => clearInterval(id);
  }, []);
  return { ...state, refresh: () => window.loadWind() };
}

// NASA Image and Video Library: no API key needed.
export function useNasaImages(query) {
  const [images, set] = useState(imageCache[query] || []);
  useEffect(() => {
    if (imageCache[query]) return;
    fetch(`https://images-api.nasa.gov/search?media_type=image&q=${encodeURIComponent(query)}`)
      .then((r) => r.json())
      .then((d) => set(imageCache[query] = d.collection.items.filter((i) => i.links?.[0]).slice(0, 6)
        .map((i) => ({ src: i.links[0].href, title: i.data[0].title }))))
      .catch(() => set([]));
  }, [query]);
  return images;
}