import { useEffect, useRef, useState } from "react";

// Fades its children in when they scroll into view.
export default function Reveal({ children, className = "" }) {
  const ref = useRef();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); watch.disconnect(); } }, { threshold: 0.2 });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${seen ? "seen" : ""} ${className}`}>{children}</div>;
}
