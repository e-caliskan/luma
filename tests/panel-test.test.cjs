const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const load = file => readFileSync(require.resolve('../' + file), 'utf8');
const Model = runInNewContext(load('geometry.js') + '\nModel', { translate: x => x, TextEncoder });
const s = {
  count: 6, diameter: 300, width: 15, depth: 14, fit: 0.25, height: 160,
  gap: 42, bore: 40, frame: 5, thin: 0.4, thick: 3, quality: 0.5,
};
const panel = { type: 'panel', file: 'panel-03-test.stl', id: 3 };
const d = Model.dims(s);
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.00004, a + ' != ' + b);
const radius = (mesh, i) => Math.hypot(mesh.v[3 * i], mesh.v[3 * i + 2]);
const sample = (x, y) => ((x * 23 + y * 57) % 101) / 100;
function read(x, y, width, height) {
  const stride = width + 4, offset = stride + 2;
  const tones = new Float32Array(stride * (height + 2));
  for (let row = 0; row < height; row++) for (let col = 0; col < width; col++)
    tones[offset + row * stride + col] = sample(x + col, y + row);
  return { width, height, stride, offset, tones };
}

test('off-centre test print preserves the parent relief, top origin, radius and dimensions', () => {
  const area = { x: 24.7, y: 97.1, width: 27.3, height: 18.2 };
  const crop = Model.cropGrid(s, area);
  const { width: w, height: h, source, x, y } = crop;
  const full = Model.build(s, panel, read(0, 0, source.width, source.height));
  const mesh = Model.build(s, { ...panel, crop }, read(x.first, y.first, w, h));
  for (let row = 1; row < h - 1; row++) for (let col = 1; col < w - 1; col++) {
    const i = (h - 1 - row) * w + col;
    const j = (source.height - 1 - row - y.first) * source.width + x.first + col;
    near(radius(mesh, i), radius(full, j));
    near(mesh.v[3 * i + 1] + (s.height - area.height) / 2 - area.y, full.v[3 * j + 1]);
  }
  const first = w * h;
  near(radius(mesh, first), d.r - s.thick / 2);
  near(-2 * d.r * Math.atan2(mesh.v[3 * first], mesh.v[3 * first + 2]), area.width);
  near(Model.printSize(panel, mesh)[2], area.height);
});

test('only the original frame is thick, including when the selection touches the bottom right', () => {
  for (const [x, y, corner] of [[0, 0, 'top'], [d.arc - 35, 125, 'bottom'], [40, 25, 'none']]) {
    const crop = Model.cropGrid(s, { x, y, width: 35, height: 35 });
    const { width: w, height: h } = crop;
    const mesh = Model.build(s, { ...panel, crop }, { width: w, height: h, data: new Uint8Array(4 * w * h).fill(255) });
    const depth = (i, j) => radius(mesh, j * w + i) - (d.r - s.thick / 2);
    near(depth(0, 20), corner === 'top' ? s.thick : s.thin);
    near(depth(w - 1, 20), corner === 'bottom' ? s.thick : s.thin);
    near(depth(30, 0), corner === 'bottom' ? s.thick : s.thin);
    near(depth(30, h - 1), corner === 'top' ? s.thick : s.thin);
  }
});

// Check the actual binary STL, including shared edges across strip boundaries.
function checkSTL(bytes, crop) {
  const data = Buffer.from(bytes);
  assert.equal(data.readUInt32LE(80), crop.triangles);
  assert.equal(data.length, crop.bytes);
  const edges = new Set();
  let low = Infinity, high = -Infinity;
  for (let i = 84; i < data.length; i += 50) {
    const vec = pos => [0, 4, 8].map(k => data.readFloatLE(i + pos * 12 + k));
    near(Math.hypot(...vec(0)), 1);
    const tri = [vec(1), vec(2), vec(3)];
    for (let j = 0; j < 3; j++) {
      const a = tri[j], b = tri[(j + 1) % 3];
      assert.ok(a.every(v => Number.isFinite(v) && v >= 0));
      low = Math.min(low, a[2]);
      high = Math.max(high, a[2]);
      const edge = a + '/' + b;
      assert.ok(!edges.has(edge));
      if (!edges.delete(b + '/' + a)) edges.add(edge);
    }
  }
  assert.equal(edges.size, 0);
  assert.equal(low, 0);
  near(high, crop.y.length);
}

test('both compact and streamed STL close irregular cut sides without internal walls', () => {
  for (const area of [
    { x: 23.3, y: 48.9, width: 16.8, height: 12.6 },
    { x: d.arc - 9, y: 0, width: 9, height: 1 },
    { x: 0, y: 60, width: 1, height: 4 },
  ]) {
    const crop = Model.cropGrid(s, area);
    const part = { ...panel, crop };
    const columns = (start, n) => read(crop.x.first + start, crop.y.first, n, crop.height);
    const mesh = Model.build(s, part, columns(0, crop.width));
    checkSTL(Model.stl(part, mesh), crop);
    const chunks = [...Model.panelSTL(s, part, columns, crop.height * 2)];
    checkSTL(Buffer.concat(chunks), crop);
  }
});

test('a small region of an ultra-fine panel is exported at full resolution', () => {
  const fine = { ...s, quality: 0.01 };
  const area = { x: 20, y: 100, width: 5, height: 8 };
  const crop = Model.cropGrid(fine, area);
  assert.ok(crop.source.bytes > 2 ** 32 && crop.bytes < 42e6);
  assert.equal(crop.height, 801);
  assert.ok(crop.x.step <= 0.01);
  for (const invalid of [{ x: -1 }, { y: 159 }, { width: NaN }, { height: 0 }, { width: d.arc }])
    assert.throws(() => Model.cropGrid(s, { ...area, ...invalid }), /Invalid panel crop/);
});

test('sampling a photo keeps the smoothing neighbours on all four sides of the selection', () => {
  const Tones = runInNewContext(load('tones.js') + '\nTones');
  const document = { createElement() {
    let left = 0, top = 0;
    return { getContext: () => ({
      fillRect() {},
      translate(x, y) { left = -x; top = -y; },
      getImageData(x, y, width, height) {
        const data = new Uint8ClampedArray(width * height * 4);
        for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
          const k = 4 * (j * width + i);
          data.fill(255 * sample(left + x + i, top + y + j), k, k + 4);
        }
        return { width, height, data };
      },
    }) };
  } };
  const Art = runInNewContext(load('patterns.js') + '\nArt', { Model, Tones, document });
  const state = { ...s, panels: { 2: { theme: 'photo', gamma: 1.4, smoothing: 75, brightness: 0, contrast: 1 } } };
  const full = Model.panelGrid(s);
  const im = Art.map(state, 2, full.width, full.height);
  const section = Art.map(state, 2, full.width, full.height, false, 122, 37, 204, 25);
  for (let j = 0; j < section.height; j++) for (let i = 0; i < section.width; i++)
    assert.equal(section.tones[section.offset + j * section.stride + i], im.tones[(204 + j) * im.width + 122 + i]);
  const fine = Art.map(state, 2, 15001, 16001, false, 9200, 37, 11200, 25);
  assert.equal(fine.tones.length, (37 + 40) * (25 + 40));
});
