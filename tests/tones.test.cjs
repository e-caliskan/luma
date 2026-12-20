const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const load = name => readFileSync(require.resolve('../' + name), 'utf8');
const Tones = runInNewContext(load('tones.js') + '\nTones');
const Model = runInNewContext(load('geometry.js') + '\nModel', { translate: x => x, TextEncoder });
const profile = { name: 'Test PLA', reference: 1000, readings: [670, 420, 280, 168, 110, 72, 44, 30, 19, 11.5] };
const state = { count: 6, diameter: 300, width: 15, depth: 14, fit: 0.25,
  height: 160, gap: 42, bore: 40, frame: 5, thin: 0.8, thick: 3 };
const photo = { theme: 'photo' };
function image(width, height, grey) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const value = grey(i % width, Math.floor(i / width));
    data.set([value, value, value, 255], i * 4);
  }
  return { data, width, height };
}
function near(a, b) {
  assert.ok(Math.abs(a - b) < 0.00005, `${a} differs from ${b}`);
}

test('old projects and neutral controls preserve the original pixels and loss law', () => {
  const im = image(3, 2, x => x * 80);
  assert.equal(Tones.process(im, state, photo, 3), im);
  assert.equal(Tones.process(im, state, { ...photo, gamma: 1, smoothing: 0 }, 3), im);
  assert.equal(Tones.process(im, state, { theme: 'sky', gamma: 2, smoothing: 100 }, 3), im);
  for (const mm of [0, 0.8, 2.65, 4, 7.25]) near(Tones.loss(Tones.curve(null), mm), 1.85 * mm);
});

test('gamma changes actual panel wall thickness and exported triangles, leaving the frame intact', () => {
  const im = image(51, 51, () => 128);
  const part = { type: 'panel', file: 'test.stl' };
  const mesh = gamma => Model.build(state, part, Tones.process(im, state, { ...photo, gamma }, 150));
  const neutral = mesh(1), light = mesh(2), dark = mesh(0.5);
  const i = 3 * (25 * 51 + 25) + 2;
  const range = state.thick - state.thin;
  near(neutral.v[i] - light.v[i], range * (Math.sqrt(128 / 255) - 128 / 255));
  assert.ok(dark.v[i] > neutral.v[i]);
  near(light.v[i - 3 * 25], neutral.v[i - 3 * 25]);
  assert.notDeepEqual(Model.stl(part, neutral), Model.stl(part, light));
});

test('smoothing attenuates small bumps on both axes without bleeding across a high contrast edge', () => {
  const im = image(15, 9, (x, y) => x >= 8 ? 240 : x === 3 && y === 4 ? 65 : 45);
  const { tones } = Tones.process(im, { ...state, height: 4 }, { ...photo, smoothing: 90 }, 7);
  const at = (x, y) => 255 * tones[y * 15 + x];
  assert.ok(at(3, 4) > 45 && at(3, 4) < 52);
  assert.ok(at(2, 4) > 45 && at(3, 3) > 45);
  assert.ok(at(7, 4) < 46 && at(8, 4) > 239);
  assert.equal(im.data[(4 * 15 + 3) * 4], 65);
});

test('profiles require ten finite, positive readings descending from the reference', () => {
  assert.ok(Tones.valid(profile));
  for (const bad of [null, {}, { ...profile, name: ' ' }, { ...profile, reference: 670 },
    { ...profile, readings: profile.readings.slice(1) },
    ...[Infinity, NaN, '250', 0, -2, 420, 450].map(value =>
      ({ ...profile, readings: profile.readings.map((n, i) => i === 2 ? value : n) }))]) {
    assert.equal(Tones.valid(bad), false);
  }
});

test('measured transmission and its inverse map midtones to perceptual light within the wall limits', () => {
  const table = Tones.curve(profile);
  const trans = mm => Math.exp(-Tones.loss(table, mm));
  Tones.steps.forEach((mm, i) => near(trans(mm), profile.readings[i] / profile.reference));
  near(trans(1.4), Math.sqrt(0.28 * 0.168));
  assert.ok(trans(5) < trans(4));
  const encode = v => 1.055 * v ** (1 / 2.4) - 0.055;
  for (const [thin, thick] of [[0.4, 4], [0.8, 3], [1.6, 1.8]]) {
    const s = { ...state, thin, thick, filament: profile };
    const black = encode(trans(thick)), white = encode(trans(thin));
    for (const gamma of [0.4, 1, 2.5]) {
      const lut = Tones.transfer(s, gamma);
      assert.equal(lut[0], 0);
      assert.equal(lut[255], 1);
      for (let i = 1; i <= 255; i++) {
        assert.ok(lut[i] >= lut[i - 1]);
        const mm = thick - lut[i] * (thick - thin);
        near((encode(trans(mm)) - black) / (white - black), (i / 255) ** (1 / gamma));
      }
    }
  }
});
