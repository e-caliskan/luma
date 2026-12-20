const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const load = name => readFileSync(require.resolve('../' + name), 'utf8');
const Slices = runInNewContext(load('slicer.js') + '\nSlices');
const Model = runInNewContext(load('geometry.js') + '\nModel', { translate: s => s });

test('layer heights start at the bed, with an exact or partially filled last layer', () => {
  const plan = Slices.plan(160, 0.12);
  assert.equal(plan.count, 1334);
  assert.equal(plan.z(0), 0);
  assert.equal(plan.z(1), 0.12);
  assert.equal(plan.z(568), 68.16);
  assert.equal(plan.z(1333), 159.96);
  assert.equal(plan.z(1334), 160);
  assert.equal(Slices.plan(160, 0.2).count, 800);
  assert.equal(Slices.plan(180, 0.12).count, 1500);
  assert.equal(Slices.plan(320, 0.01).count, 32000);
});

test('the section crosses the STL vertical edges and the actual triangle diagonals', () => {
  const width = 9, height = 5;
  const s = { count: 6, diameter: 300, width: 15, depth: 14, fit: 0.25, height: 160,
    gap: 42, bore: 40, frame: 5, thin: 0.8, thick: 3 };
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) data[i * 4] = (i * 47) % 256;
  const { v, f } = Model.build(s, { type: 'panel' }, { width, height, data });
  const result = new Float32Array((2 * width - 1) * 12);
  const plan = Slices.plan(s.height, 0.12);
  for (const layer of [1, 568, 667, plan.count]) {
    const low = plan.z(layer - 1) - 80, high = plan.z(layer) - 80, plane = (low + high) / 2;
    assert.equal(Slices.section(v, width, height, plane, low, high, result, 0), result.length);
    // Independently intersect all outer triangle edges with the horizontal plane.
    const intersections = new Map();
    for (let i = 0; i < f.length; i += 3) {
      const tri = f.slice(i, i + 3);
      if (tri.some(j => j >= width * height)) continue;
      for (let k = 0; k < 3; k++) {
        const a = tri[k] * 3, b = tri[(k + 1) % 3] * 3;
        if ((v[a + 1] < plane) === (v[b + 1] < plane)) continue;
        const t = (plane - v[a + 1]) / (v[b + 1] - v[a + 1]);
        const key = Math.min(a, b) + ',' + Math.max(a, b);
        intersections.set(key, [0, 2].map(axis => v[a + axis] + t * (v[b + axis] - v[a + axis])));
      }
    }
    const expected = [...intersections.values()].sort((a, b) => a[0] - b[0]);
    assert.equal(expected.length, 2 * width - 1);
    for (const [i, [x, z]] of expected.entries()) {
      assert.ok(Math.abs(result[i * 12] - x) < 0.00002);
      assert.ok(Math.abs(result[i * 12 + 2] - z) < 0.00002);
      assert.ok(Math.abs(result[i * 12 + 1] - low) < 0.00002);
      assert.ok(Math.abs(result[i * 12 + 4] - high) < 0.00002);
    }
  }
});
