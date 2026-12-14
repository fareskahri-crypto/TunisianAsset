# Tunisian Asset — Texture Library (final package)

3D PBR texture library + mood board studio, split into light, editable files.
One ZIP, no bundled texture images: every map lives inside `data/*.json` as a
URL link (data-URI or any `https://…` link you paste in the manager).
The only image files are the icons in `assets/img/`.

## Run

```bash
python3 serve.py          # http://localhost:8000
```

- Site:   <http://localhost:8000/index.html>
- JSON manager: <http://localhost:8000/tools/asset-manager.html>

The site must be served over HTTP (it reads the JSON with `fetch`). If the
page is opened directly from disk, the loader stays up and tells the user to
start `serve.py`.

## Files

```
index.html                  app shell — light HTML, no embedded assets
serve.py                    local server + save/delete API (data/ only)
css/style.css               all styles (unchanged UI from the demo)
js/app.js                   library logic — loads data/ JSON, only maps with a URL
js/moodboard.js             3D wall editor + export studio (8 styles)
js/vendor/                  three.js r159, GSAP 3.15 (MIT)
data/manifest.json          categories index
data/wood|stone|metal|fabric.json   materials + map URLs (data-URIs)
assets/img/                 logo.png · list-ico.png · favicon.png  (only images)
tools/asset-manager.html    local JSON manager (REAGLE-style dashboard)
```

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

## Asset manager (`tools/asset-manager.html`)

Recommended: open it through `serve.py` — edits save straight back into
`data/` (POST `/api/save`, file deletion via `/api/delete`; both are
restricted to `data/*.json`).
Offline mode also works: open the HTML directly, « Connect files » to pick
`manifest.json` + the category files, then save via the downloaded JSON
files.

- **Materials** — plus / modify / delete on a full-page form: names FR/EN,
  descriptions, rating, popularity, tiling, provider, and every PBR map
  (URL field + local upload + preview + clear).
- **Categories** — create / edit (icon, cover image, names, description);
  a category left without an image reuses the last uploaded texture.
- **Deletion** — always 3 confirmations; the third asks a small math
  question (e.g. 7 + 5) before anything is removed.

## Mood board

Open from the site detail panel (“Save to moodboard” / “Moodboards”).
Click an item on the wall: a mini-slider appears beside it to set its
distance from the wall (stack items without intersections; value in
metres, auto-saved). Export studio offers 8 styles: Flat-Lay, Éditoriale,
Concept, Sélections, Shopping List, Palette Card — plus the two new ones:
**07 · Simulation** (warm paper studio, cut-out strata, wood panel) and
**08 · Dashboard REAGLE** (monochrome app-window mockup). PNG and PDF up
to A3 · 600 DPI.
