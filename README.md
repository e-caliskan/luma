# Luma

**English** · [Türkçe](README.tr.md) · [Open Luma](https://e-caliskan.github.io/luma/)

Design a chandelier in your browser and export its parts as printable STL files. Build a shade from curved panels, assign a different photo to each lithophane, and rotate the assembled model to see how the images meet.

## Make a six-panel shade

1. Choose six panels for a full circle. Each panel covers 60°. Set the diameter and height in millimetres.
2. Pick a pattern or switch to lithophanes. Select a photo for each panel and check the seams in the 3D preview. Lower the preview quality if rotation feels slow.
3. Customize the hanging ornaments. Enter your printer’s build dimensions and allow for the bed margin. A 220 mm bed with a 3 mm margin on each side leaves 214 mm of usable width.
4. Save a JSON project to edit the design later. For printing, select the parts you need and download individual STLs or a ZIP archive.
5. Open the STLs in your slicer using millimetres. Check the orientation and layer preview before printing the entire set.

## Run locally

The project is a static site. Its scripts, fonts and libraries are included, so no build step is required. With Git and Python 3 installed, run:

```sh
git clone https://github.com/e-caliskan/luma.git
cd luma
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000/) in a WebGL browser. On Windows, use `py` if the `python` command is unavailable.

## Code guide

| Files | Role |
| --- | --- |
| `index.html`, `style.css` | Interface and layout |
| `app.js`, `i18n.js` | Project controls, Turkish and English text |
| `geometry.js`, `patterns.js` | Parts and surface patterns |
| `preview.js`, `export.js` | 3D preview, STL and ZIP export |
| `vendor/` | Bundled dependencies and their licenses |
