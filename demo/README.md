# Tunisian Asset — Texture Library

3D PBR texture library + mood board studio. This is a **static site**: plain
HTML, CSS and JavaScript, with the texture data in JSON files. It needs no
server, no build step and no dependencies to install, so it runs directly on
GitHub Pages.

Every map lives inside `data/*.json` as a URL (a data URI, or any `https://…`
link). The only image files are the icons in `assets/img/`.

## Publish on GitHub Pages

1. Create a new repository on GitHub (for example `tunisian-asset`).
2. Upload the **contents** of this folder to the repository root, so that
   `index.html` sits at the top level of the repo, next to `css/`, `js/`,
   `data/` and `assets/`. Do not upload the wrapping folder itself.
   The `.nojekyll` file must be uploaded too (it is hidden on some systems).
3. In the repository, go to **Settings → Pages**.
4. Under **Build and deployment**, set *Source* to **Deploy from a branch**,
   *Branch* to `main` (or your default branch) and the folder to `/ (root)`.
5. Save. After a minute the site is live at
   `https://<your-user>.github.io/<repo-name>/`.

The site must be opened through its web address. Opening `index.html` straight
from disk (`file://`) will not load the data, because the browser blocks the
`fetch()` calls that read the JSON files.

## Run locally (optional)

Any static web server works. For example, from the project folder:

```bash
python3 -m http.server 8000
```

then open <http://localhost:8000/>. This is only needed for previewing changes
before you push them; GitHub Pages does not need it.

## Files

```
index.html                  app shell — light HTML, no embedded assets
.nojekyll                   tells GitHub Pages to serve every file as-is
css/style.css               all styles
js/app.js                   library logic — loads data/ JSON, only maps with a URL
js/moodboard.js             3D wall editor + export studio (8 styles)
js/vendor/                  three.js r159, GSAP 3.15 (MIT)
data/manifest.json          categories index
data/wood|stone|metal|fabric.json   materials + map URLs (data-URIs)
assets/img/                 logo.png · list-ico.png · favicon.png  (only images)
```

## Editing the library

There is no separate manager tool any more. Edit the files directly:

- on GitHub, open a file in `data/` and click the pencil icon, then commit; or
- locally, edit the JSON in any text editor, then commit and push.

Keep each file valid JSON (a trailing comma or a missing quote will stop the
library from loading). Commit changes to `main` and GitHub Pages republishes
the site automatically within a minute or two.

## JSON format

`data/manifest.json` — `{ categories: [ { id, file, name:{fr,en}, icon?, image?, description? } ] }`

Each category file:

```json
{
  "id": "wood",
  "name": { "fr": "Wood", "en": "Wood" },
  "materials": [
    {
      "id": "001",
      "name": { "fr": "…", "en": "…" },
      "description": { "fr": "…", "en": "…" },
      "maps": {
        "basecolor": "data:image/jpeg;base64,… | https://… | (omit if none)",
        "normal": "…", "roughness": "…", "metalness": "…", "height": "…",
        "opacity": "…", "ao": "…", "emissive": "…", "thumb": "…"
      },
      "rating": 4.7, "popularity": "high",
      "tiling": "2.0 × 2.0 m", "provider": "…", "provider_url": "https://…"
    }
  ]
}
```

Only maps whose URL exists are loaded — leave a map out (or empty) and the
app never requests it.


## Mood board

Open from the site detail panel (“Save to moodboard” / “Moodboards”).
Click an item on the wall: a mini-slider appears beside it to set its
distance from the wall (stack items without intersections; value in
metres, auto-saved). Export studio offers 8 styles: Flat-Lay, Éditoriale,
Concept, Sélections, Shopping List, Palette Card — plus the two new ones:
**07 · Simulation** (warm paper studio, cut-out strata, wood panel) and
**08 · Dashboard REAGLE** (monochrome app-window mockup). PNG and PDF up
to A3 · 600 DPI.
