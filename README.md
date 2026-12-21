# Luma

**English** · [Türkçe](README.tr.md) · [Open Luma](https://e-caliskan.github.io/luma/)

Design a chandelier in your browser and export its parts as printable STL files. Build a shade from curved panels, assign a different photo to each lithophane, and rotate the assembled model to see how the images meet.

## Make a six-panel shade

1. Choose six panels for a full circle. Each panel covers 60°. Set the diameter and height in millimetres.
2. Pick a pattern or switch to lithophanes. Select a photo for each panel and check the seams in the 3D preview. Lower the preview quality if rotation feels slow.
3. Customize the hanging ornaments. Enter your printer’s build dimensions and allow for the bed margin. A 220 mm bed with a 3 mm margin on each side leaves 214 mm of usable width.
4. Save a JSON project to edit the design later. For printing, select the parts you need and download individual STLs or a ZIP archive.
5. Open the STLs in your slicer using millimetres. Check the orientation and layer preview before printing the entire set.

## Print settings

**Nozzle diameter** and **Minimum panel thickness** both start at 0.4 mm. The selected nozzle diameter (0.2, 0.4, 0.6 or 0.8 mm) sets the lower limit for panel thickness. A thickness set to the previous minimum follows the nozzle size. Higher custom values and thicknesses from saved projects are preserved.

**STL resolution** controls the spacing of surface samples. Adjust it in Print settings or the STL download dialog from 0.01 to 1 mm in 0.01 mm increments. The default is 0.5 mm. Smaller spacing produces larger files. Check the size per panel below the slider. For panels of 400 MB or more, use each panel’s download button in desktop Chrome or Edge to save it individually.

## Print a section of a panel

1. Open **Print settings → Panel test print** or select **Test print** while inspecting a single panel.
2. Choose a panel from the thumbnails. Drag the box, resize it by a corner, or enter dimensions in millimetres. **From left** and **From top** locate the box’s upper left corner. Width follows the panel arc.
3. Select **Download STL** to save just the selected region. The filename includes the panel number, size and position. Print the piece upright.

The sample keeps the panel’s curvature, artwork scale, wall settings and STL resolution. It includes only those parts of the original frame that fall inside the selection. Exporting a sample leaves the project unchanged.

## Lithophane preview

Enable **Lithophane** at the top right and click a panel name under **Visibility → Panels**. Turn **Light** off and rotate the panel to see the relief in profile. Turn it back on to see light pass through the same solid. The regular preview estimates light loss from local thickness. Thinner areas transmit more light in both views.

For very dense panels, **High** single-panel inspection and layer views use up to approximately two million surface samples. A message below the resolution slider indicates when this happens. STL export retains the selected spacing.

Click the relief in single-panel view to inspect wall thickness, the central ray's path through plastic and its estimated transmission. Oblique rays can travel a different distance from the wall thickness. The renderer traces three samples along the bulb axis. Individual and separated panels use a centered backlight. The assembled view uses the chandelier bulb position.

Light intensity, color and filament opacity in the lithophane settings affect the preview only. At 100% opacity the simulation uses the measured profile, or the default light loss model if no profile is active. Light paths longer than 4 mm are estimated from the last two readings. Scattering between printed layers is not modeled.

## Rotate and crop a photo

In **Panel designs → Edit panels**, select a panel with a photo. Use the arrows under the preview to rotate it 90° left or right. The adjacent buttons flip it horizontally or vertically. Use **Fine rotation** to straighten the horizon.

New photos default to **Fit**, which keeps the entire photo inside the visible opening, excluding the frame and post grooves. Different aspect ratios leave light margins on two sides. **Fill** crops the edges to remove the margins. Both buttons center the photo and reset zoom to 1× while preserving rotation. A panorama fills the combined openings of all panels.

Select **Crop** to see the full photo in color. Drag the frame or resize it from a corner. The frame keeps the opening’s aspect ratio. Select **Done** to return to the lithophane preview, where you can drag the photo or use the wheel to zoom up to 8×.

The last button in the toolbar resets orientation and framing while keeping tone settings and lettering. Select **Apply** to update the project. The project stores the photo and its settings separately, so you can recover cropped areas later.

## Adjust photo transitions

Select a photo in **Panel designs → Edit panels**. You can also adjust it under **Lithophane settings → Photo and STL** while inspecting a single photo panel. Changes affect the selected panel’s relief, layer sections and exported STL.

- **Gamma** adjusts midtone thickness. Values above 1.00 make midtones thinner and let more light through. Black and white retain their thickness limits.
- **Smart smoothing** reduces small thickness variations across neighboring points while preserving distinct edges. Start low to check how much detail you retain.

Older projects open with gamma 1.00 and smoothing 0%. Without a filament profile these values preserve the original geometry.

## Calibrate a filament

1. Go to **Panel designs → Filament calibration → Download test piece**. Print the 100 × 4 × 20 mm sample upright with the same filament and slicer settings as the panel. The ten 10 mm wide steps increase in thickness from 0.4 to 4.0 mm.
2. Fix the lamp and sensor in place and block stray light. Measure the unobstructed light, then slide the sample to measure through the center of each step. Use the same unit throughout. For percentages, enter 100 as the unobstructed reading. All readings must be positive and decrease as thickness increases.
3. Name the profile and select **Apply profile**. Luma uses the measured transmission to remap gray levels between your thickness limits on every panel. The profile is saved with the project. Use **Download profile** and **Open profile** to reuse it in another project. **Remove profile** restores the default mapping.

## Inspect photo panels by layer

Open a photo panel on its own and select **Layers** beside the part name. Layer height defaults to 0.12 mm. Drag the two handles on the right or enter layer numbers directly. The labels show height above the print bed. **Single layer** shows the selected upper layer from above. Use the mouse wheel over a handle or the arrow keys with a handle focused to step through individual layers.

The preview intersects the STL geometry at the midpoint of each layer. The last layer ends at the panel height. Wide ranges display a clipped solid below the active layer to keep memory usage bounded. This preview does not generate nozzle paths or infill patterns. Layer height affects the preview only.

## Two-piece vertical posts

Select an inner or outer post under **Visibility → Posts**. **Get both halves** downloads the matching pair of STLs in a ZIP. The adjacent download icon saves just the selected half. The full project archive includes every pair under `02-Posts`.

Under **Connectors → Post edges**, choose **Chamfer (30°)** or **Round** for the long edges. Chamfer height defaults to 1.6 mm. The angle is measured from the vertical print axis. For rounded edges, enter the diameter. For example, Ø 4 mm gives a 2 mm radius. Fully rounded edges may need support on the first layers. Enable **30° base chamfer** to join the arc to a straight slope near the bed. If the post profile limits the cut, the applied dimensions for both halves appear below the setting.

1. Print both halves horizontally in their STL orientations with the flat backs on the bed. Tabs and pockets face up. Start with the short samples from **Connectors → Download fit test**.
2. Dry-fit the inner tabs into the outer pockets. Check that the ends are flush and a panel slides freely into each side groove. Adjust **Fit clearance** and regenerate both halves if needed.
3. Separate the halves and apply a thin layer of adhesive to the flat mating surfaces. Keep glue out of the grooves and pin recesses. Press together and keep the ends aligned until the adhesive sets.

**Auto-split long posts** divides a post into equal lengths if it exceeds both bed dimensions after margins. Each section has its own matching pair. With concealed joints enabled, the export also includes a flat pin for each end-to-end joint.

## Concealed joints

**Connectors → Concealed joints** is on for new designs. Older projects keep their original flat ends until you enable it. After changing joint settings, export all mating parts with the same settings.

1. Choose **Download fit test**. Print two copies of the ring sample. Slide the ends together from above, seat the post across the seam and test the panel in its groove. Increase **Fit clearance** if tight or decrease it if loose.
2. Print both rings in their supplied STL orientations with the seats facing up. The dovetails start on the flat bed face. When assembling the top ring, slide the arms into the socket mount from above as you join the ends.
3. For end-to-end joints, insert 10 mm of each 20 mm flat pin into the end channel of each adjoining outer half. Seat the posts in the bottom ring, slide the panels down the grooves, then flip the top ring and fit it onto the posts.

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
| `photo-editor.js` | Photo rotation, flipping and cropping for individual panels |
| `tones.js`, `calibration.js` | Tone correction, smoothing and filament profiles |
| `lithophane.js`, `slicer.js` | Light transmission and layer sections |
| `preview.js`, `export.js` | 3D preview, STL and ZIP export |
| `panel-test.js` | Test print region selection |
| `vendor/` | Bundled dependencies and their licenses |
