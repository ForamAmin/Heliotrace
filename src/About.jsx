export default function About() {
  return (
  <main className="page"><h1>About HelioTrace</h1>
    <p>HelioTrace reads NOAA's near-real-time solar wind feed, checks it every three minutes and draws the past day. Data can be delayed or have gaps, so it is not a forecasting or safety tool.</p>
    <h2>Links</h2>
    <p><a href="https://www.swpc.noaa.gov/products/real-time-solar-wind">NOAA real-time solar wind</a></p>
    <p><a href="https://images.nasa.gov">NASA Image and Video Library</a></p>
    <p>Earth textures from <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a>, via three.js examples.</p>
  </main>
);
}
