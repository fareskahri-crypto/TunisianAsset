# Tunisian Asset — Modèles 3D · Visionneuse (paquet GitHub Pages)

Static multi-format 3D model viewer with the texture-library design.
No build step, no server-side code: plain HTML / CSS / JS + three.js
(vendored, offline-capable). **Nothing is bundled — no 3D model, no
image, no thumbnail.** Every model, every format, even the logo URL
lives in `data/models.json` and is added by you via the **Model DB
editor**. Interface: FR / EN, dark mode, custom cursor — same design
system as the texture library.

## Publish on GitHub Pages

1. Create a new repository on GitHub (for example `models-3d`).
2. Upload the **contents** of this folder to the repository root, so that
   `index.html` sits at the top level, next to `js/` and `data/`. Do not
   upload the wrapping folder itself.
   The `.nojekyll` file must be uploaded too (it is hidden on some systems).
   Files can be added with *Add file → Upload files* (drag & drop, folders
   included) or with git.
3. In the repository, go to **Settings → Pages**.
4. Under **Build and deployment**, set *Source* to **Deploy from a branch**,
   *Branch* to `main` (or your default branch) and the folder to `/ (root)`.
5. Save. After a minute or two the site is live at
   `https://<your-user>.github.io/<repo-name>/`.

Notes for this package:
- Nothing is bundled (no model, no image) — the repo stays tiny (< 1 MB);
  every model is a URL, so to change the catalogue you only edit
  `data/models.json` (via the Model DB editor), never the repo files.
- To open the site locally instead, run any static server from this folder
  (`python3 -m http.server 8000`) — `file://` does not work because browsers
  block `fetch()` on the `file://` protocol.

## The 3D view is FIXED — formats are for download

The viewport always shows **`view_file`** (the format you choose, e.g.
your OBJ). Clicking a format pill only ticks the formats you want to
**download** — it never swaps or reloads the 3D model. Any format you
add in the editor becomes a pill (GLB, FBX, OBJ, SKP, MAX, USDZ, STL,
PLY, DXF, DWG…).

## Add YOUR models (links only — the site ships empty)

1. Open the **Model DB editor** package (double-click `index.html`) — it
   ships with the website's database as the **★ Original**: saving it asks
   for confirmation and keeps the last 4 backups, and you can **branch**
   freely to experiment without ever touching the original.
2. `+ Add model` → title, description, manufacturer…
3. **Formats**: one row per format. Paste the full URL of each file
   (`view_file` = the one the viewer renders). Google Drive share links
   are converted to direct download links automatically.
4. **Download models.json** → upload it to the repo at `data/models.json`.

The site boots into a clean empty state (brand title + a hint) and the
list, search, moodboards and theme all stay fully usable until you add
models — and if a link dies later, the site never freezes.

**Logo**: `site.logo` (and `site.favicon`) in the database — paste your
logo URL in the editor; until then the built-in inline TA mark is used.

Rules of thumb for links:

- **view_file must render in the browser** → the host must send CORS
  headers. GitHub raw, S3, Cloudflare R2 or any CORS static host work.
  **Google Drive is download-only**: it may refuse browser fetches of
  the file (anti-bot), so the in-page 3D preview and the CAD tab can be
  blocked even for small files. Use Drive links for download formats,
  and put the file you want *viewed* on GitHub raw / S3 / R2.
- Download-only formats (FBX, SKP, MAX, USDZ, DWG) work from any host,
  including Drive — the Model DB editor labels each link accordingly.
- OBJ: fill the companion `.mtl` URL, and host obj + mtl + textures in
  the same folder.
- On GitHub Pages everything the site itself serves is same-origin
  (CORS-free); only the remote model URLs need CORS hosts.

## How the viewer works

- **Ombré** — the real-time render (fixed on `view_file`).
- **Polygone** — density view, solid only.
- **CAO** — the technical drawing: the DXF is rendered in the browser
  with pan, wheel-zoom and layer toggles. The layer list is **off by
  default** — press **Calques** to show/hide it.
- **Ray tracing** (top-right icon): progressive path tracer in a real
  studio — ground plane with soft contact shadows, a **steerable SUN**
  (hover the viewport: **Soleil · Dir.** rotates the sun, **Haut.**
  raises or lowers it), and a background that follows the site theme.
- Smooth damped camera: orbit, pan, wheel zoom, `Y`/`+` zoom in, `−`
  zoom out, double-click to focus on a point, `F` reset.
- **The grid icon (cursor OPEN) opens the INDEX** — the grid of all
  models, exactly like the texture site. The table **Liste** is in the
  menu (03). Both close with ✕ or `Esc`.
- Search (`/`), menu (burger), model navigation (`←` `→` or prev/next).
- **Moodboards** (showroom 3D): add models to a vertical 3D wall —
  drag, rotate, scale, delete, wall finishes, light — and **Studio
  d'Export**: the texture site's export, with **8 styles** (Flat-Lay
  Tactile · Planche Éditoriale · Planche Concept · Sélections ·
  Shopping List · Palette Card · Simulation Showroom · Dashboard
  REAGLE), **7 ratios** (4:3 · 3:4 · 1:1 · A4 · A3), **300/600 DPI**,
  optional PNG background, custom title, live preview, **PNG + PDF**.

## Keyboard

`←` `→` models · `/` search · `1–3` modes (Ombré / Polygone / CAO) ·
`Y`/`+` zoom in · `−` zoom out · `R` ray tracing · `F` reset camera · `Esc` close

## Credits

three.js r165 (MIT) · three-mesh-bvh (MIT) · three-gpu-pathtracer (MIT) ·
fflate (MIT) · GSAP (MIT) — vendored in `js/vendor/` so the site runs fully offline.

## Files

```
index.html                  ★ ALL site code in ONE editable file
.nojekyll                   tells GitHub Pages to serve every file as-is
js/vendor/                  three.js + loaders + Draco + path tracer + GSAP
data/models.json            the model database — every model is a URL here
```
