const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const load = name => readFileSync(require.resolve('../' + name), 'utf8');
const Model = runInNewContext(load('geometry.js') + '\nModel', { translate: x => x });
// The tracer must work without access to artwork, a browser or a renderer.
const { trace } = runInNewContext(load('lithophane.js') + '\nLithophane');

function profile(front, back) {
  // Centre column of a three-column panel, 1 mm between rows.
  const v = new Float32Array(9 * (front.length + 2));
  for (const [row, radius] of [...front, back, back].entries()) {
    for (let x = 0; x < 3; x++) v.set([x - 1, row, radius], row * 9 + 3 * x);
  }
  return v;
}
function near(a, b) {
  assert.ok(Math.abs(a - b) < 0.00005, `${a} differs from ${b}`);
}

test('an oblique ray travels farther through the same wall and may exit at a cap', () => {
  const v = profile([20, 20, 20, 20], 18);
  const i = 4 * (3 + 1);
  const normal = trace(v, 3, 4, 1);
  near(normal[i + 3], 2);
  near(normal[i + 1], 2);
  near(trace(v, 3, 4, 11)[i + 1], Math.sqrt(5));
  near(trace(v, 3, 4, -19)[i + 1], Math.sqrt(2));
});

test('rays crossing several ridges count plastic only, including re-entry', () => {
  // The central ray follows r = 20 - y. Plastic spans [5/3,8/3] and [10/3,4].
  const v = profile([20, 17, 19, 16.5, 17], 16);
  const lengths = trace(v, 3, 5, 20);
  near(lengths[7], 4);
  near(lengths[5], 5 * Math.SQRT2 / 3);
});

test('changing only a printed vertex changes the path and the predicted transmission', () => {
  const s = { count: 6, diameter: 300, width: 15, depth: 14, fit: 0.25,
    height: 160, gap: 42, bore: 40, frame: 5, thin: 0.8, thick: 3 };
  const width = 51, height = 51;
  const data = new Uint8Array(4 * width * height).fill(255);
  const mesh = Model.build(s, { type: 'panel' }, { width, height, data });
  const i = Math.floor(width * height / 2);
  const original = trace(mesh.v, width, height, 0);
  near(original[4 * i + 1], 0.8);
  near(original[4 * (i - 25) + 1], 3);
  mesh.v[3 * i + 2] += 1.5;
  const modified = trace(mesh.v, width, height, 0);
  near(modified[4 * i + 1], 2.3);
  const light = a => Math.exp(-1.85 * a[4 * i + 1]);
  assert.ok(light(modified) < light(original) / 10);
  near(modified[4 * (i + 1) + 1], original[4 * (i + 1) + 1]);
});
