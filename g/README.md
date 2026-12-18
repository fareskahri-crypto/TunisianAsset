# Tunisian Asset — Modèles 3D · Visionneuse (paquet GitHub Pages)

Static multi-format 3D model viewer with the texture-library design.
No build step, no server-side code: plain HTML / CSS / JS + three.js
(vendored, offline-capable). The model database is one simple JSON file.
Interface: FR / EN, dark mode, custom cursor — same design system as the
texture library.

## Publish on GitHub Pages

1. Create a new repository on GitHub (for example `models-3d`).
2. Upload the **contents** of this folder to the repository root, so that
   `index.html` sits at the top level, next to `css/`, `js/`, `data/`,
   `models/` and `assets/`. Do not upload the wrapping folder itself.
   The `.nojekyll` file must be uploaded too (it is hidden on some systems).
   Files can be added with *Add file → Upload files* (drag & drop, folders
   included) or with git.
3. In the repository, go to **Settings → Pages**.
4. Under **Build and deployment**, set *Source* to **Deploy from a branch**,
   *Branch* to `main` (or your default branch) and the folder to `/ (root)`.
5. Save. After a minute or two the site is live at
   `https://<your-user>.github.io/<repo-name>/`.

Notes for this package:
- Every file stays under GitHub's 100 MB per-file limit (largest model is 42.5 MB).
- To open the site locally instead, run any static server from this folder
  (`python3 -m http.server 8000`) — `file://` does not work because browsers
  block `fetch()` on the `file://` protocol.

## How the viewer works

- The 3D viewport always shows **the most stable format** (`view_file`,
  usually the GLB). Formats are not previewed one by one — they are the
  **main selector**: check any combination of formats (GLB, FBX, OBJ, SKP,
  MAX, USDZ, DXF, DWG…) in the right panel, then press **Télécharger**.
  The button stays disabled until at least one format is checked; sizes
  and the polycount are shown next to it.
- Three preview modes (vertical tabs between the panels):
  **Ombré** (how it looks) · **Polygone** (density: fil / solide+fil /
  points) · **CAO** (the technical drawing — the DXF is rendered in the
  browser with pan, wheel-zoom, layer toggles).
- **Ray tracing** toggle (top-right icon): progressive path tracer
  (WebGL2) with a samples-per-pixel counter, GPU engine badge and a
  target-samples slider — like the texture library.
- Smooth damped camera: orbit, pan, wheel zoom, `Y`/`+` zoom in, `−`
  zoom out, double-click to focus on a point, `F` reset.
- Index view (grid), list view (table with filters + sort), search (`/`),
  menu (burger), model navigation (`←` `→` or prev/next).
- The **Fabricant** row and the **Voir la source** button link to the
  manufacturer's page (`manufacturer_url`), not to the file source.
- **Moodboards** (showroom 3D): press **Moodboard +** to add the current model
  (or create a board), then arrange the real 3D models on a vertical wall —
  drag between slots, rotate, scale, delete, pick more models with **+ Modèle**,
  change the wall finish, adjust light angle/intensity, toggle the wall grid,
  and **Export PNG** the board. Boards are named, managed from the
  **Moodboards →** manager, and saved in the browser (localStorage).

## Database — `data/models.json` (all assets are URLs)

This package is **code only — no 3D models, no images**. Every asset
(model files, thumbnails, drawings, logo) is loaded from a URL you host
(Google Drive, GitHub, your server…). Edit `data/models.json` to point at
your files:

```json
{
  "site":  { "brand": "…", "logo": "https://…/logo.png" },
  "models": [
    {
      "id": "chair-002",
      "title": "Chair — 002",
      "description": "…",
      "texture_set": "4K PBR",
      "manufacturer": "Fabricant Démo — Exemple",
      "manufacturer_url": "https://example.com",
      "view_file": "https://…/chair-002.glb",
      "thumb": "https://…/chair-002.png",
      "drawing": { "dxf": "https://…/x.dxf", "dwg": "https://…/x.dwg" },
      "polycount": 6368, "vertices": 5001, "meshes": 1,
      "files": {
        "GLB": { "path": "https://…/x.glb", "size": 25945680 },
        "OBJ": { "path": "https://…/x.obj", "mtl": "https://…/x.mtl",
                 "note": "OBJ + MTL + textures — host the whole folder" }
      }
    }
  ]
}
```

- **URLs everywhere**: `view_file`, every `files.<EXT>.path`, `thumb`,
  `drawing.dxf` / `drawing.dwg` and `site.logo` are full `https://` links.
  The first entry (`chair-002`) is the demo example; the other two
  (`armchair-002`, `lamp-001`) are the client models, **every file hosted
  on Google Drive** via direct download links. Add / replace models with
  the **Model DB editor**.
- **CORS**: the in-page 3D preview and the CAO drawing need a host that
  sends `Access-Control-Allow-Origin`. On GitHub Pages the site code
  itself is same-origin; assets loaded from OTHER hosts must send CORS.
  **Google Drive works** — the direct endpoint
  `drive.usercontent.google.com/download?id=…&export=download&confirm=t`
  (what the database and the editor use) sends `Access-Control-Allow-Origin: *`,
  so Drive links both download and render in the viewer. GitHub raw, S3,
  Cloudflare R2 or any CORS static host work the same way.
- `manufacturer` / `manufacturer_url` — who built the model and their page
  (the **Voir la source** button).
- `view_file` — the URL the viewport loads (GLB / GLTF / FBX / OBJ / STL / PLY).
- `thumb` — optional thumbnail URL; if a URL is dead the site shows a
  generated tile (never a broken image).
- `files.<EXT>.size` is optional — the app tries a HEAD request when missing.
- GitHub-hosted model files are limited to 100 MB each; host bigger files
  anywhere (Drive, R2, your server) and put the full https URL in `path`.

A separate **Model DB editor** package is provided (opens from `file://`,
no server needed) to edit this JSON with forms — add models, paste URLs
(Drive links are converted automatically), export — and drop the result
back into `data/models.json`.

## Keyboard

`←` `→` models · `/` search · `1–3` modes (Ombré / Polygone / CAO) ·
`Y`/`+` zoom in · `−` zoom out · `R` ray tracing · `F` reset camera · `Esc` close

## Credits

three.js r165 (MIT) · three-mesh-bvh (MIT) · three-gpu-pathtracer (MIT) ·
fflate (MIT) · GSAP (MIT) — vendored in `js/vendor/` so the site runs fully offline.

## Files

```
index.html                  ★ ALL site code in ONE editable file:
                              HTML + all CSS (<style>) + all JavaScript
                              (dxf · viewer · mb3d · app — one <script type="module">,
                              each module in its own marked section)
.nojekyll                   tells GitHub Pages to serve every file as-is
js/vendor/                  three.js + loaders + Draco + path tracer + GSAP
                            (the engine — never edit; resolved via the importmap)
data/models.json            the model database — all asset URLs live here
```

Model files, thumbnails and drawings are **not in this package** — they are
URLs inside `data/models.json` (see above). Want to change the UI? Edit
`index.html` only — everything of ours lives there.
