# Durru Isayeva · Under the Sakura

A static, accessible portfolio and garden game built with separate HTML, CSS, and vanilla JavaScript files. The garden is drawn in Canvas and reuses the portfolio's editable project data from `data.js`.

## Preview

From the repository root, run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://localhost:8000/under-the-sakura/](http://localhost:8000/under-the-sakura/) for the portfolio, or [http://localhost:8000/under-the-sakura/garden.html](http://localhost:8000/under-the-sakura/garden.html) for the game.

## Play

- Use **Free Roam** with arrow keys, **WASD**, or the on-screen direction buttons. Walk near a garden stop to reveal its interaction cue.
- Choose **Guided Tour** to travel by scrolling, the stop selector, or **Previous** and **Next**.
- Open a stop to read the project details and try its activity: explore all four AND-gate inputs, sequence the paper boat, or use **Start** and **Reset** on the EV3 track.
- Earned journal stamps persist in this browser. Project detail pages link directly to their matching garden stop.
- The soundtrack is optional and starts only when you press Play. Reduced-motion preferences are respected.
- The bridge remains walkable across the pond; the pond and surrounding garden retain their collision boundaries.

## Edit the portfolio

- `data.js` is the shared source for the biography, education, achievements, coursework skills, spoken languages, projects, tools, artwork, and video links. `../js/config.js` is the single source for the Starlight Path beacon content and the programming languages and Beyond the code entries rendered on About.
- `site.js` renders Home, About, Projects, and project detail pages from that data. Project details and garden stop panels share the team descriptions, individual contributions, tools, and available video links.
- `world.js` draws the garden and defines its paths and pond/bridge collision. `game.js` handles Free Roam, Guided Tour, activities, and saved stamps. `soundtrack.js` controls the optional audio.
- `assets/sakura.jpg` is the original garden artwork; `assets/logic.jpg`, `assets/code.jpg`, and `assets/ev3.jpg` are project illustrations. The supplied coursework photographs are `assets/logic-coursework.png`, `assets/code-coursework.png`, and `assets/ev3-coursework.jpg`, referenced by each project's `gallery` data.
- `play.html` remains available as the separate legacy ADA Escape game; the portfolio's **Play** navigation opens Under the Sakura.

## Publish

The site uses relative asset paths and has no build step. Configure GitHub Pages to deploy the `main` branch from `/(root)`; see the repository [README](../README.md) for preview and publishing instructions.
