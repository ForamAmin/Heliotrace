import { useEffect, useRef } from "react";
import { motion } from "./api";

const DEPTH = 1000;      // how far away the farthest star is
const TRAVEL = 0.35;     // distance flown per scrolled pixel (lower = slower)
const EASE = 0.06;       // how gently the camera catches up (lower = smoother)

// Stars stay put in 3D space; scrolling moves the camera forward through them.
export default function Starfield() {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current, g = c.getContext("2d");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stars = Array.from({ length: 1200 }, () => ({
      x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random() * DEPTH,
    }));
    let id, camera = window.scrollY * TRAVEL;
    const draw = () => {
      if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
      if (!still && !motion.stopped) camera += (window.scrollY * TRAVEL - camera) * EASE;
      g.clearRect(0, 0, c.width, c.height);
      for (const s of stars) {
        const z = ((((s.z - camera) % DEPTH) + DEPTH) % DEPTH) + 1;
        const scale = 250 / z; // closer stars spread out and grow
        const x = c.width / 2 + s.x * c.width * scale;
        const y = c.height / 2 + s.y * c.height * scale;
        g.fillStyle = `rgba(235,242,255,${Math.min(1, 1.3 - z / DEPTH)})`;
        g.beginPath(); g.arc(x, y, Math.min(0.5 + scale * 1.3, 3.4), 0, Math.PI * 2); g.fill();
      }
      id = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, []);
  return <canvas ref={ref} className="stars" aria-hidden="true" />;
}