const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const load = name => readFileSync(require.resolve('../' + name), 'utf8');
const Model = runInNewContext(load('geometry.js') + '\nModel', { translate: x => x, TextEncoder });
const Tones = runInNewContext(load('tones.js') + '\nTones');
const part = { type: 'panel', file: 'panel-01.stl' };
const s = { count: 6, diameter: 300, width: 15, depth: 14, fit: 0.25, height: 160,
  gap: 42, bore: 40, frame: 5, thin: 0.2, thick: 3, quality: 0.37, panels: {},
  pattern: { theme: 'photo', brightness: 0, contrast: 1 } };

test('a thinner wall lightens regular preview midtones and leaves the frame unchanged', () => {
  // A uniform grey swatch in place of a decoded photograph.
  const context = {
    fillRect() {},
    getImageData(x, y, width, height) {
      return { width, height, data: new Uint8ClampedArray(4 * width * height).fill(128) };
    },
    putImageData(im) { this.pixels = im.data; },
  };
  const Art = runInNewContext(load('patterns.js') + '\nArt', {
    document: { createElement: () => ({ getContext: () => context }) }, Model, Tones,
    ImageData: class { constructor(data) { this.data = data; } },
  });
  const profile = { reference: 1000, readings: [670, 420, 280, 168, 110, 72, 44, 30, 19, 11.5] };
  for (const filament of [null, profile]) for (const light of [true, false]) {
    let previous = 0, frame;
    for (const thin of [1.2, 0.8, 0.4, 0.2]) {
      Art.texture({ ...s, thin, filament }, 0, light, 41, 41);
      const i = (20 * 41 + 20) * 4, pixels = context.pixels;
      const brightness = pixels[i] + pixels[i + 1] + pixels[i + 2];
      assert.ok(brightness > previous);
      previous = brightness;
      frame ??= pixels[20 * 4];
      assert.equal(pixels[20 * 4], frame);
    }
  }
});

test('0.2 mm is the actual wall at white, with a full-thickness border', () => {
  const width = 51, height = 51, data = new Uint8Array(4 * width * height).fill(255);
  const { v } = Model.build(s, part, { width, height, data });
  const z = row => v[3 * (row * width + 25) + 2];
  assert.ok(Math.abs(z(25) - z(height) - s.thin) < 0.00002);
  assert.ok(Math.abs(z(0) - z(height) - s.thick) < 0.00002);
});

test('0.01 mm uses full STL spacing but bounded preview and slice grids', () => {
  const fine = { ...s, quality: 0.01 };
  const grid = Model.panelGrid(fine);
  assert.equal(grid.width, Math.ceil(Model.dims(fine).arc / fine.quality) + 1);
  assert.equal(grid.height, 16001);
  assert.ok(grid.bytes > 2 ** 32);
  const preview = Model.panelGrid(fine, Infinity);
  assert.ok(preview.reduced && preview.width * preview.height < 2010000);
  assert.equal(preview.bytes, grid.bytes);
  assert.equal(Model.panelGrid(s, Infinity).reduced, false);
});

test('streaming arbitrary strips produces the identical single STL with no internal walls', () => {
  const { width, height, bytes } = Model.panelGrid(s);
  function read(start, n) {
    const stride = n + 2, tones = new Float32Array(stride * height);
    for (let y = 0; y < height; y++) for (let x = 0; x < n; x++) {
      tones[y * stride + x + 1] = ((start + x + 17 * y) % 71) / 70;
    }
    return { width: n, height, stride, offset: 1, tones };
  }
  const whole = Model.stl(part, Model.build(s, part, read(0, width)));
  const chunks = [...Model.panelSTL(s, part, read, height * 38)];
  assert.ok(chunks.length > 2);
  assert.equal(whole.byteLength, bytes);
  assert.ok(Buffer.concat(chunks).equals(Buffer.from(whole)));
});
