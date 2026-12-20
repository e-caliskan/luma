// Run from the project root with node --test tests/joints.test.cjs
const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const model = runInNewContext(readFileSync(require.resolve('../geometry.js'), 'utf8') + '\nModel', {
  earcut: require('../vendor/earcut.min.js'),
  translate: text => text,
  TextEncoder,
});
const base = {
  joints: true, count: 6, diameter: 300, width: 15, depth: 14, fit: 0.25, thick: 3, thin: 0.8,
  ring: 8, arm: 11, bore: 40, gap: 42, height: 160, frame: 5, split: true,
  bedX: 220, bedY: 220, bedZ: 250, margin: 3, ornaments: true, drops: 2, size: 34, hole: 2, charm: 'star',
};

// Verify the actual print triangles, including the rotation and Float32 conversion.
function checkSTL(bytes, { flat = true, post = false } = {}) {
  const data = new DataView(bytes.buffer);
  const n = data.getUint32(80, true);
  assert.equal(data.byteLength, 84 + 50 * n);
  const edges = new Map(), points = new Map();
  let bottom = Infinity, volume = 0, bedArea = 0, chamferTriangles = 0;
  for (let i = 0; i < n; i++) {
    const pos = 84 + 50 * i;
    const vec = j => [0, 4, 8].map(k => data.getFloat32(pos + 12 * j + k, true));
    const tri = [vec(1), vec(2), vec(3)];
    const ids = tri.map(point => {
      const key = point.join(',');
      if (!points.has(key)) points.set(key, points.size);
      bottom = Math.min(bottom, point[2]);
      return points.get(key);
    });
    for (let j = 0; j < 3; j++) {
      const a = ids[j], b = ids[(j + 1) % 3];
      const key = Math.min(a, b) * 100000 + Math.max(a, b);
      if (!edges.has(key)) edges.set(key, a < b ? 1 : -1);
      else {
        assert.equal(edges.get(key), a < b ? -1 : 1, 'edge winding / non-manifold');
        edges.set(key, 0);
      }
    }
    const [p, q, r] = tri;
    const u = q.map((v, k) => v - p[k]), v = r.map((t, k) => t - p[k]);
    const cross = u.map((_, k) => u[(k+1)%3] * v[(k+2)%3] - u[(k+2)%3] * v[(k+1)%3]);
    const area2 = Math.hypot(...cross);
    assert.ok(area2 > 1e-8, 'degenerate triangle');
    volume += p.reduce((sum, x, k) => sum + x * cross[k], 0) / 6;
    // Normalize before checking direction. Roundoff in a long vertical wall
    // after translation to Float32 bed coordinates scales with triangle area.
    if (tri.every(point => point[2] === 0)) bedArea += area2 / 2;
    else if (flat && cross[2] / area2 < -0.0001) {
      assert.ok(post && tri.some(point => point[2] === 0), 'unsupported downward surface');
      const angle = Math.asin(-cross[2] / area2) * 180 / Math.PI;
      assert.ok(Math.abs(angle - 30) < 0.01, 'post chamfer from vertical: ' + angle);
      chamferTriangles++;
    }
  }
  assert.equal(bottom, 0);
  assert.ok(volume > 0);
  if (post) assert.equal(chamferTriangles, 4, 'two chamfers per half');
  for (const edge of edges.values()) assert.equal(edge, 0, 'unclosed edge');
  return bedArea;
}

test('closed printable joints across supported counts and extreme dimensions', () => {
  for (const count of [4, 5, 6, 8, 10, 12]) {
    for (const changes of [
      {},
      { diameter: 180, width: 10, depth: 10, thick: 4, fit: 0.6, ring: 4, arm: 6, bore: 12, gap: 110 },
      { diameter: 180, width: 25, depth: 24, hole: 4, fit: 0.6, ring: 16, arm: 18, bore: 65 },
      { diameter: 500, width: 10, depth: 10, fit: 0.1, drops: 1, arm: 18, bore: 12 },
      { diameter: 180, width: 25, depth: 10, ornaments: false, arm: 6, fit: 0.1, height: 320 },
    ]) {
      const s = { ...base, count, ...changes };
      const d = model.dims(s), parts = model.parts(s);
      assert.equal(parts.filter(p => p.type === 'pin').length, count * (d.sections - 1));
      assert.ok(d.seatBack - d.inner >= 1.199);
      for (const kind of ['base', 'top', 'hub', 'postInner', 'postOuter', 'pin']) {
        const p = parts.find(p => p.kind === kind);
        if (!p) continue;
        const { type } = p;
        const geo = model.build(s, p);
        try {
          checkSTL(model.stl(p, geo), { post: type === 'post' });
        } catch (err) {
          throw new Error(JSON.stringify({ kind, count, ...changes }), { cause: err });
        }
        if (type === 'post') {
          const { lo, hi } = model.bounds(geo);
          assert.ok(Math.abs(p.y + lo[1] - d.bottom + d.seat) < 0.001);
          assert.ok(Math.abs(p.y + hi[1] + p.len * (d.sections - 1) - d.top - d.seat) < 0.001);
          for (let i = 0; i < geo.v.length; i += 3) {
            const x = geo.v[i], z = geo.v[i + 2];
            assert.ok(z > d.seatBack && Math.hypot(x, z) <= d.r + d.postHalf + 0.001);
            assert.ok(Math.abs(Math.atan2(x, z)) < d.seatAngle);
          }
        }
      }
      if (s.ornaments) {
        const charms = parts.filter(p => p.type === 'charm');
        for (const c of charms) {
          const angle = Math.abs(c.angle - Math.round(c.angle / d.a) * d.a);
          assert.ok((d.a / 2 - angle - d.seatAngle) * d.r > s.hole / 2 + 1);
        }
      }
    }
  }
});

test('post corner controls preserve flat backs, arc diameters and optional 30° ramps in STL', () => {
  for (const options of [
    { chamferHeight: 0.7 },
    { postEdge: 'radius', edgeDiameter: 3.2 },
    { postEdge: 'radius', edgeDiameter: 4, radiusRamp: true, height: 300 },
    { postEdge: 'radius', edgeDiameter: 0.2, diameter: 500, joints: false },
    { postEdge: 'radius', edgeDiameter: 12, diameter: 180, width: 25, depth: 10, thick: 4, fit: 0.6, height: 300 },
    { postEdge: 'radius', edgeDiameter: 12, width: 10, depth: 24, radiusRamp: true },
  ]) {
    const s = { ...base, ...options }, samples = model.samples(s);
    for (const part of model.parts(s).filter(p => p.type === 'post' && p.id === 1)) {
      const geo = model.build(s, part), [length, width] = model.printSize(part, geo);
      const full = model.stl(part, geo);
      const sample = samples[part.side < 0 ? 'cita-ic-test.stl' : 'cita-dis-test.stl'];
      const { rise } = model.postEdge(s, model.dims(s), part.side);
      const rounded = s.postEdge === 'radius';
      if (s.edgeDiameter === 12) assert.ok(rise < 6);
      else assert.equal(rise, rounded ? s.edgeDiameter / 2 : s.chamferHeight);
      for (const bytes of [full, sample]) {
        const area = checkSTL(bytes, { flat: !rounded, post: !rounded });
        if (bytes === full) assert.ok(area >= length * width * 0.5999);
        // Read the two corners at the X=0 end of the printed part.
        const data = new DataView(bytes.buffer), edges = [new Map(), new Map()];
        for (let off = 84; off < bytes.length; off += 50) {
          for (let j = 1; j <= 3; j++) {
            const pos = off + j * 12;
            const x = data.getFloat32(pos, true), y = data.getFloat32(pos + 4, true), z = data.getFloat32(pos + 8, true);
            if (x === 0 && z <= rise + 0.00005)
              edges[Number(y > width / 2)].set(z, Math.min(y, width - y));
          }
        }
        for (const edge of edges) {
          const points = [...edge].sort(([a], [b]) => a - b);
          assert.equal(points[0][0], 0);
          assert.ok(Math.abs(points.at(-1)[0] - rise) < 0.00005);
          assert.ok(Math.abs(points.at(-1)[1]) < 0.00005);
          if (!rounded || s.radiusRamp) {
            const [[, inset], [z, next]] = points;
            assert.ok(Math.abs(inset - next - z * Math.tan(Math.PI / 6)) < 0.00005);
          }
          if (rounded) {
            assert.ok(points.length >= 7);
            for (const [z, inset] of points.slice(s.radiusRamp ? 1 : 0))
              assert.ok(Math.abs(Math.hypot(rise - z, rise - inset) - rise) < 0.00005);
          }
        }
      }
    }
  }
});

test('calibration STL is closed and upright with ten 10 mm strips from 0.4 to 4 mm', () => {
  const bytes = model.calibration();
  checkSTL(bytes);
  const data = new DataView(bytes.buffer);
  const points = new Set();
  for (let offset = 84; offset < bytes.length; offset += 50) {
    for (let j = 1; j <= 3; j++) {
      const point = [0, 4, 8].map(k => Math.round(data.getFloat32(offset + j * 12 + k, true) * 10));
      points.add(point.join(','));
    }
  }
  for (const z of [0, 200]) {
    assert.ok(points.has([0, 40, z].join(',')));
    assert.ok(points.has([1000, 40, z].join(',')));
    for (let step = 1; step <= 10; step++) {
      for (const x of [step * 100 - 100, step * 100])
        assert.ok(points.has([x, 40 - 4 * step, z].join(',')));
    }
  }
  assert.equal(points.size, 44);
});

test('test pieces and old flat-ended projects', () => {
  for (const joints of [true, false]) {
    const s = { ...base, joints, height: 300 };
    const files = model.samples(s);
    assert.equal(Object.keys(files).length, joints ? 5 : 3);
    assert.ok(files['cita-ic-test.stl'] && files['cita-dis-test.stl']);
    for (const [name, bytes] of Object.entries(files))
      checkSTL(bytes, { flat: name !== 'panel-test.stl', post: name.startsWith('cita-') });
    if (!joints) {
      assert.equal(model.dims(s).span, s.height + s.gap);
      assert.equal(model.parts(s).some(p => p.type === 'pin'), false);
      assert.equal(model.dims(s).seat, 0);
    }
  }
});

// Compare horizontal slices in assembly coordinates. A contact line is allowed,
// but occupied intervals must never overlap across a mating pair.
function slice(s, p, height, image) {
  const { v, f } = model.build(s, p, image);
  const c = Math.cos(p.angle), t = Math.sin(p.angle);
  const edges = [];
  for (let i = 0; i < f.length; i += 3) {
    const line = [];
    for (let j = 0; j < 3; j++) {
      const a = f[i + j] * 3, b = f[i + (j + 1) % 3] * 3;
      const y = height - p.y;
      if ((v[a + 1] < y) === (v[b + 1] < y)) continue;
      const u = (y - v[a + 1]) / (v[b + 1] - v[a + 1]);
      const x = v[a] + (v[b] - v[a]) * u, z = v[a + 2] + (v[b + 2] - v[a + 2]) * u;
      line.push([x * c + z * t, z * c - x * t]);
    }
    if (line.length) edges.push(line);
  }
  assert.ok(edges.length, p.key + ' missing at height ' + height);
  return edges;
}

function separate(a, b, label) {
  const limits = lines => lines.flat().map(p => p[1]);
  const left = limits(a), right = limits(b);
  const start = Math.max(Math.min(...left), Math.min(...right));
  const stop = Math.min(Math.max(...left), Math.max(...right));
  assert.ok(stop > start, label + ' misaligned');
  function intervals(edges, z) {
    const xs = [];
    for (const [[x1,z1],[x2,z2]] of edges) {
      if ((z1 < z) !== (z2 < z)) xs.push(x1 + (x2 - x1) * (z - z1) / (z2 - z1));
    }
    return xs.sort((a, b) => a - b);
  }
  for (let z = start + 0.027; z < stop; z += 0.1) {
    const x = intervals(a, z), y = intervals(b, z);
    for (let i = 0; i < x.length; i += 2)
      for (let j = 0; j < y.length; j += 2)
        assert.ok(Math.min(x[i+1], y[j+1]) - Math.max(x[i], y[j]) < 0.001, label + ' collision at ' + z);
  }
}

test('ring seams, arm sockets, post seats and split pins clear each other', () => {
  for (const count of [4, 5, 6, 8, 10, 12]) {
    for (const settings of [{}, { width: 25, depth: 10, arm: 18, fit: 0.1 }, { width: 10, depth: 10, fit: 0.6 }]) {
      const s = { ...base, diameter: 180, count, height: 300, bore: 12, ...settings };
      const d = model.dims(s), parts = model.parts(s);
      const at = (type, id, y) => slice(s, parts.find(p => p.type === type && p.id === id), y);
      for (const type of ['base', 'top']) {
        const top = type === 'top', sign = top ? 1 : -1;
        const y = (top ? d.top : d.bottom) + sign * (s.ring - 0.5);
        const seam = at(type, 1, y);
        separate(seam, at(type, 2, y), type + ' dovetail');
        if (top) separate(seam, at('hub', 0, y), 'hub');
        const seat = (top ? d.top : d.bottom) + sign * d.seat / 2;
        for (const post of parts.filter(p => p.type === 'post' && p.id === (top ? 2 * d.sections : d.sections + 1))) {
          separate(at(type, 1, seat), slice(s, post, seat), type + ' seat right');
          separate(at(type, 2, seat), slice(s, post, seat), type + ' seat left');
        }
      }
      const y = parts.find(p => p.type === 'pin').y - 1;
      for (const post of parts.filter(p => p.type === 'post' && p.id === 1))
        separate(at('pin', 1, y), slice(s, post, y), 'pin');
    }
  }
});

test('paired post exports lie on the bed and split by the available XY length only', () => {
  for (const [changes, sections, orient] of [
    [{}, 1, 'x'],
    [{ bedX: 180, bedY: 220 }, 1, 'y'],
    [{ height: 180, bedZ: 400 }, 2, 'x'],
    [{ height: 180, bedZ: 400, split: false }, 1, 'x'],
    [{ bedX: 80, bedY: 81, margin: 15, height: 79, gap: 15 }, 2, 'y'],
    [{ joints: false, height: 280 }, 2, 'x'],
  ]) {
    const s = { ...base, ...changes };
    const parts = model.parts(s), posts = parts.filter(p => p.type === 'post');
    assert.equal(new Set(parts.map(p => p.file)).size, parts.length);
    assert.equal(new Set(parts.map(p => p.key)).size, parts.length);
    assert.equal(posts.length, s.count * sections * 2);
    for (let i = 0; i < posts.length; i += 2) {
      const a = posts[i], b = posts[i + 1];
      assert.equal(a.side, -1);
      assert.equal(b.side, 1);
      for (const key of ['id', 'y', 'column', 'level', 'angle', 'len']) assert.equal(a[key], b[key]);
      assert.notEqual(a.kind, b.kind);
    }
    for (const part of posts.slice(0, 2)) {
      assert.equal(part.orient, orient);
      const geo = model.build(s, part);
      const [x, y, z] = model.printSize(part, geo);
      assert.ok(z < s.depth);
      assert.ok(Math.abs(Math.max(x, y) * sections - model.dims(s).span) < 0.001);
      if (s.split) assert.ok(x <= s.bedX - 2 * s.margin && y <= s.bedY - 2 * s.margin);
      const bedArea = checkSTL(model.stl(part, geo), { post: true });
      assert.ok(bedArea >= 0.75 * x * y, 'flat back covers at least 75% of footprint');
    }
  }
});

test('keys clear their pockets and both halves clear the curved panel on either side', () => {
  const image = { width: 301, height: 3, data: new Uint8Array(301 * 3 * 4) };
  for (const settings of [
    {}, { width: 25, fit: 0.1, depth: 10, thick: 4 },
    { width: 10, fit: 0.6, depth: 10, thick: 4, height: 300 },
    { width: 25, depth: 24, thick: 1.8, fit: 0.1, joints: false },
  ]) {
    const s = { ...base, diameter: 180, ...settings };
    const parts = model.parts(s), d = model.dims(s);
    const [inner, outer] = parts.filter(p => p.type === 'post' && p.id === 1);
    const positions = p => {
      const { v } = model.build(s, p);
      return Array.from({length: v.length / 3}, (_, i) => Array.from(v.slice(i * 3, i * 3 + 3)));
    };
    const tabs = positions(inner).filter(([x, y, z]) => z > d.r + 0.001);
    assert.ok(tabs.length);
    const pockets = positions(outer);
    for (const [x, y, z] of tabs) {
      // Every point above the glue plane has room on all three axes.
      assert.ok(pockets.some(([u, v, w]) => Math.abs(u) <= d.r * Math.sin((s.width / 2 - d.groove) / d.r)
        && Math.sign(u) === Math.sign(x) && Math.abs(u) >= Math.abs(x) + s.fit - 0.001
        && Math.abs(v - y) < 1.1 && w >= z + s.fit - 0.001));
    }
    const cuts = [...new Set([...positions(inner), ...pockets].map(p => p[1]))].sort((a,b) => a-b);
    for (let i = 1; i < cuts.length; i++) {
      const y = inner.y + (cuts[i-1] + cuts[i]) / 2;
      separate(slice(s, inner, y), slice(s, outer, y), 'post pair');
    }
    const panel = slice(s, parts[0], 0, image);
    for (const p of parts.filter(p => p.type === 'post' && p.column < 2 && Math.abs(p.y) < p.len / 2))
      separate(panel, slice(s, p, 0), 'panel and ' + p.kind);
  }
});

