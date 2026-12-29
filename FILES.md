# What each file does

| File | Purpose |
|---|---|
| index.html | The one HTML page; loads fonts and React |
| package.json | Dependencies and run commands |
| vite.config.js | Lets Vite understand React |
| vercel.json | Stops 404s when refreshing a route on Vercel |
| .gitignore | Keeps node_modules and build output out of Git |
| README.md | How to run and deploy |
| src/main.jsx | Entry point: navbar, routes, scroll-to-top |
| src/Home.jsx | Home page: hero, live speed, journey, speed slider |
| src/Orb.jsx | Rotating Sun and Moon |
| src/Intro.jsx | Word-by-word opening |
| src/Reveal.jsx | Fade-in on scroll |
| src/Station.jsx | Dashboard: readouts, particle stream, chart |
| src/Glossary.jsx | Terms with NASA images |
| src/About.jsx | Project explanation and links |
| src/Starfield.jsx | Background star journey; tune TRAVEL and EASE |
| src/api.js | Fetches NOAA data and NASA images, caches them |
| src/styles.css | All styling |

package-lock.json records exact versions; node_modules is created by npm install.
