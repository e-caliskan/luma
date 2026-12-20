# Luma

**English** · [Türkçe](README.tr.md) · [Open Luma](https://e-caliskan.github.io/luma/)

Design a chandelier in your browser and export its parts as printable STL files. Build a shade from curved panels, assign a different photo to each lithophane, and rotate the assembled model to see how the images meet.

## Make a six-panel shade

1. Choose six panels for a full circle. Each panel covers 60°. Set the diameter and height in millimetres.
2. Pick a pattern or switch to lithophanes. Select a photo for each panel and check the seams in the 3D preview. Lower the preview quality if rotation feels slow.
3. Customize the hanging ornaments. Enter your printer’s build dimensions and allow for the bed margin. A 220 mm bed with a 3 mm margin on each side leaves 214 mm of usable width.
4. Save a JSON project to edit the design later. For printing, select the parts you need and download individual STLs or a ZIP archive.
5. Open the STLs in your slicer using millimetres. Check the orientation and layer preview before printing the entire set.

## Lithophane preview

Enable **Lithophane** at the top right and click a panel name under **Visibility → Panels**. Turn **Light** off and rotate the panel to see the relief in profile. Turn it back on to see light pass through the same solid. **High** quality in single-panel inspection uses the full STL triangle mesh. Other quality levels and multi-panel views limit the triangle count for performance.

Click the relief in single-panel view to inspect wall thickness, the central ray's path through plastic and its estimated transmission. Oblique rays can travel a different distance from the wall thickness. The renderer traces three samples along the bulb axis. Individual and separated panels use a centered backlight. The assembled view uses the chandelier bulb position.

Use the settings icon next to **Lithophane** to adjust light intensity, light color and filament opacity. Percentages are relative to the defaults. The absorption model is approximate, without calibration for a specific filament or scattering between printed layers. Simulation controls leave the STL and project file unchanged.

## Inspect photo panels by layer

Open a photo panel on its own and select **Layers** beside the part name. Layer height defaults to 0.12 mm. Drag the two handles on the right or enter layer numbers directly. The labels show height above the print bed. **Single layer** shows the selected upper layer from above. Use the mouse wheel over a handle or the arrow keys with a handle focused to step through individual layers.

The preview intersects the STL geometry at the midpoint of each layer. The last layer ends at the panel height. Wide ranges display a clipped solid below the active layer to keep memory usage bounded. This preview does not generate nozzle paths or infill patterns. Layer height affects the preview only.

## Concealed joints

**Connectors → Concealed joints** is on for new designs. Older projects keep their original flat ends until you enable it. After changing joint settings, export all mating parts with the same settings.

1. Choose **Download fit test**. Print two copies of the ring sample. Slide the ends together from above, seat the post across the seam and test the panel in its groove. Increase **Fit clearance** if tight or decrease it if loose.
2. Print both rings in their supplied STL orientations with the seats facing up. The dovetails start on the flat bed face. When assembling the top ring, slide the arms into the socket mount from above as you join the ends.
3. For split posts, slide each 20 mm pin 10 mm into each section. Seat the posts in the bottom ring, slide the panels down the grooves, then flip the top ring and fit it onto the posts.

These joints align the parts. Dry-fit before bonding. The prototype has not been physically tested for load capacity or heat resistance. Do not rely on these joints alone for suspension.

Run `node --test tests/*.test.cjs` in the project directory to check geometry, lithophanes and layer sections.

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
