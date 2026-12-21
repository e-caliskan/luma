const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const load = (file, name) => runInNewContext(readFileSync(require.resolve('../' + file), 'utf8') + '\n' + name);
const Art = load('patterns.js', 'Art');
const editor = load('photo-editor.js', 'PhotoEditor');
const doc = { count: 6, height: 160 };
const d = { arc: 217.4, frame: 6, groove: 4 };
const photo = { ...editor.defaults, src: 'landscape', theme: 'photo' };
Art.images.set(photo.src, { width: 1200, height: 800 });
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);

test('fit keeps all four photo corners inside the visible frame after rotation', () => {
  Art.images.set('portrait', { width: 1086, height: 1448 });
  for (const frame of [2, 5, 10]) for (const turns of [0, 1, 2, 3])
    for (const tilt of [-45, -11.3, 0, 22, 45]) {
      const p = { ...photo, src: 'portrait', turns, tilt };
      const l = Art.photoLayout(doc, p, { ...d, frame });
      close(l.span, d.arc - 2 * (frame + d.groove));
      close(l.spanH, doc.height - 2 * frame);
      close(l.width / l.height, turns % 2 ? 4 / 3 : 3 / 4);
      close(Math.max(l.boundsW / l.span, l.boundsH / l.spanH), 1);
      for (const u of [-1, 1]) for (const v of [-1, 1]) {
        const x = u * l.width / 2, y = v * l.height / 2;
        assert.ok(Math.abs(l.cos * x - l.sin * y - l.cx) <= l.span / 2 + 1e-8);
        assert.ok(Math.abs(l.sin * x + l.cos * y - l.cy) <= l.spanH / 2 + 1e-8);
      }
    }
});

test('fit and fill restore the base framing without losing rotation or tone settings', () => {
  const p = { ...photo, turns: 3, tilt: 6, flipY: true, gamma: 1.3 };
  for (const placement of ['cover', 'contain']) {
    const edited = { ...p, zoom: 3, x: 90, y: -15 };
    editor.transform(edited, placement);
    assert.deepEqual(edited, { ...p, placement });
  }
});

test('fill and panorama pan across visible openings, excluding the frame and grooves', () => {
  for (const wrap of [true, false]) {
    const p = { ...photo, placement: 'cover', zoom: 1.65, x: 46, y: -83, wrap };
    const l = Art.photoLayout(doc, p, d);
    const span = (d.arc - 2 * (d.frame + d.groove)) * (wrap ? doc.count : 1);
    const h = doc.height - 2 * d.frame;
    const scale = Math.max(span / 1200, h / 800) * p.zoom;
    close(l.cx + (l.width - span) / 2, (1200 * scale - span) * (0.5 + p.x / 200));
    close(l.cy + (l.height - h) / 2, (800 * scale - h) * (0.5 + p.y / 200));
  }
});

test('rotated crop corners stay on the image at the pan and zoom limits', () => {
  for (const turns of [0, 1, 2, 3]) for (const tilt of [-45, -18.4, 0, 13.7, 45])
    for (const wrap of [false, true]) for (const zoom of [1, 1.12, 8])
      for (const x of [-100, 100]) for (const y of [-100, 100]) {
        const l = Art.photoLayout(doc, { ...photo, placement: wrap ? 'contain' : 'cover', turns, tilt, wrap, zoom, x, y }, d);
        const pos = Art.photoPosition(l, l.cx, l.cy);
        if (l.extraX > 1e-8) close(pos.x, x);
        if (l.extraY > 1e-8) close(pos.y, y);
        for (const u of [-1, 1]) for (const v of [-1, 1]) {
          const px = l.cx + u * l.span / 2, py = l.cy + v * l.spanH / 2;
          assert.ok(Math.abs(px * l.cos + py * l.sin) <= l.width / 2 + 1e-8);
          assert.ok(Math.abs(py * l.cos - px * l.sin) <= l.height / 2 + 1e-8);
        }
      }
});

test('flips mirror the current framing, even after a quarter turn and a tilt', () => {
  const p = { ...photo, tilt: 16.5, zoom: 2.37, x: -55, y: 37 };
  editor.transform(p, 'right');
  const original = { ...p };
  const l = Art.photoLayout(doc, p, d);
  for (const axis of ['flipX', 'flipY']) {
    editor.transform(p, axis);
    const flipped = Art.photoLayout(doc, p, d);
    close(flipped.cx, axis === 'flipX' ? -l.cx : l.cx);
    close(flipped.cy, axis === 'flipY' ? -l.cy : l.cy);
    editor.transform(p, axis);
    assert.deepEqual(p, original);
  }
  editor.transform(p, 'flipX');
  const mirrored = { ...p };
  for (let i = 0; i < 4; i++) editor.transform(p, 'right');
  assert.deepEqual(p, mirrored);
  editor.transform(p, 'left');
  editor.transform(p, 'right');
  assert.deepEqual(p, mirrored);
});

test('reset leaves the photo, tones, panorama and panel lettering intact', () => {
  const original = { ...photo, gamma: 1.4, text: 'Luma', wrap: true };
  const p = { ...original, turns: 3, tilt: -12, flipX: true, flipY: true, x: 19, y: 22, zoom: 7.5 };
  editor.transform(p, 'reset');
  assert.deepEqual(p, original);
});
