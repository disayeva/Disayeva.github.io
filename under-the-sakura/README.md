# Durru Isayeva

A BSIT portfolio for Durru Isayeva, Class of 2030, featuring the original spring-garden game Under the Sakura. The site runs on plain HTML, CSS, JavaScript, and Canvas, with bundled artwork and no build step, external font request, or audio.

## Preview

1. Unzip the source package and open the `under-the-sakura` folder.
2. For a quick preview, open `index.html` in a browser. To reliably test journal persistence across pages, serve the folder over HTTP.
3. In a terminal inside the folder, run `python3 -m http.server 8000` and visit [localhost:8000](http://localhost:8000/).

In Free Roam, use WASD, arrow keys, or the direction pad. Interact at a landmark with Enter or the Interact button. Escape closes panels. In Guided Tour, scroll the Garden Stops list to walk forward or backward, or use the selector and Previous/Next buttons. Use **Open this stop** to view the activity or introduction. The journal saves three possible stamps in the current browser. Direct project pages are always available from Projects.

## Edit portfolio content

- Edit `data.js` for the biography, project details, illustrations, captions, video links, and repository URL. The same entries feed home previews, project pages, and the garden panels.
- `team` is the documented description of what the team made. `contribution` is Durru’s documented contribution. List confirmed tools or programming languages in `tools`. Empty fields stay out of the published layout.
- Put approved images in `assets/`. For an approved lead photo, set `art` and `caption`. Add gallery records of the form `{ src: "assets/photo.jpg", alt: "What appears in the image", caption: "Project context" }`.
- Add the public repository URL to `portfolio.repository` to activate the GitHub footer link.
- The three current lead visuals are original illustrations. The Hour of Code and EV3 Robotics entries include the team descriptions, Durru’s roles, and YouTube and Vimeo links from the supplied Team 46 reports. The Logic Gates team description, individual role, tools, and video are pending documentation. Project photos can be added through the gallery records.
- `world.js` defines the original pixel-art map, sprite, landmarks, and walkable paths. `game.js` handles navigation, activities, dialogue, and journal progress.

## Publish with GitHub Pages

1. Create an empty **public** repository in Durru’s GitHub account. Add its URL to `data.js`. Keep all five HTML files and their companion files at the repository root.
2. Track and commit real source changes. Push the main branch to the GitHub repository.
3. Open **Settings → Pages → Build and deployment**. Select **Deploy from a branch**, then **main** and **/ (root)**, and save. The Pages settings show the live URL once deployment finishes.
4. Open the deployed site on a phone and desktop. Test all project links and open the EV3 video in a normal browser. Journal progress is local to the deployed site’s origin.

## Assignment checklist

- [ ] **Public GitHub Pages URL.** Add the published URL here once the deployment is live.
- [ ] **Public repository with real development commits.** Add the repository URL here and verify the commit history is public.
- [ ] **Full AI development chat exported as Markdown.** Export the complete conversation from the chat client, save it as `AI-DEVELOPMENT-CHAT.md`, and include it with the assignment submission as required.

## Verification

The site was tested in Chrome at 375 px and 1440 px. Checks covered the title screen, keyboard and touch movement, pond collision, forward and reverse tour scrolling, reduced-motion travel, dialog focus and Escape, all three activities, saved journal stamps, and direct project links. YouTube’s public metadata endpoint resolved the supplied EV3 video as SITE 1101 Team Project 46. The portfolio preserves the supplied URL.
