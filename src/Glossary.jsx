import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useNasaImages } from "./api";

const TERMS = [
  ["Solar wind", "solar wind", "A constant stream of charged particles flowing outward from the Sun. Gusts can disturb Earth's magnetic field."],
  ["Plasma", "solar corona plasma", "Gas so energised that electrons break free from atoms. It conducts electricity and responds to magnetic fields."],
  ["Proton speed", "coronal mass ejection", "How fast the protons travel, in kilometres per second. Faster wind reaches Earth sooner."],
  ["Proton density", "sun corona eclipse", "The number of protons in one cubic centimetre of space."],
  ["Temperature", "solar flare", "A measure of how energetically the protons move randomly, given in kelvin. Thin plasma can be very hot yet hold little heat."],
  ["Aurora", "aurora from space station", "Light in the upper atmosphere, made when energetic particles strike its gases."],
];

function Term({ name, query, text }) {
  const [img] = useNasaImages(query);
  return (
    <article id={name.toLowerCase().replaceAll(" ", "-")}>
      {img && <figure><img src={img.src} alt={img.title} loading="lazy" /><figcaption>NASA: {img.title}</figcaption></figure>}
      <div><h2>{name}</h2><p>{text}</p></div>
    </article>
  );
}

export default function Glossary() {
  const { hash } = useLocation();
  useEffect(() => { document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash]);
  return (
  <main className="page"><h1>Glossary</h1>{TERMS.map(([n, q, t]) => <Term key={n} name={n} query={q} text={t} />)}</main>
);
}
