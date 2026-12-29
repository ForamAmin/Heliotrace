import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, NavLink, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Starfield from "./Starfield";
import Home from "./Home";
import Station from "./Station";
import Glossary from "./Glossary";
import About from "./About";
import "./styles.css";
import Predict from "./Predict";



function Top() { const { pathname } = useLocation(); useEffect(() => { window.scrollTo(0, 0); }, [pathname]); return null; }

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Top /><Starfield />
    <nav><b>HelioTrace</b><div>
      <NavLink to="/">Home</NavLink><NavLink to="/station">Dashboard</NavLink>
      <NavLink to="/predict">Predict</NavLink>
      <NavLink to="/glossary">Glossary</NavLink><NavLink to="/about">About</NavLink>
    </div></nav>
    <Routes>
      <Route path="/" element={<Home />} /><Route path="/station" element={<Station />} />
      <Route path="/glossary" element={<Glossary />} /><Route path="/about" element={<About />} />
      <Route path="/predict" element={<Predict />} />
      <Route path="*" element={<Home />} />
    </Routes>
  </BrowserRouter>
);
