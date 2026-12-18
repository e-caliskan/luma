/* Millimetres. +Y is up in the assembly, +Z points towards panel 1.
   A part stays in local coordinates until the viewer places it. */
function createModel(localize = value => value) {
  const pi = Math.PI,
    tau = 2 * pi,
    { sin, cos, min, max, abs, round, ceil } = Math;
  const polar = (a, r) => [r * sin(a), r * cos(a)];
  const names = {
    panel: 'Panel',
    post: 'Dikey çıta',
    top: 'Üst halka',
    base: 'Alt halka',
    hub: 'Duy yuvası',
    star: 'Yıldız',
    cloud: 'Bulut',
    balloon: 'Balon',
    heart: 'Kalp',
  };
  const files = {
    panel: 'panel',
    post: 'cita',
    top: 'ust-halka',
    base: 'alt-halka',
    hub: 'duy-yuvasi',
    star: 'yildiz',
    cloud: 'bulut',
    balloon: 'balon',
    heart: 'kalp',
  };
  function charmKinds(s) {
    const n = s.count * s.drops;
    if (s.charm !== 'mix' && s.charm !== 'custom') return Array(n).fill(s.charm);

    // Space the type with a different count around the ring, then alternate the other two.
    const extraStar = n % 3 === 1;
    const spaced = extraStar ? 'star' : 'balloon';
    const pair = extraStar ? ['cloud', 'balloon'] : ['star', 'cloud'];
    const count = extraStar ? ceil(n / 3) : Math.floor(n / 3);
    const kinds = Array(n);
    for (let j = 0; j < count; j++) kinds[Math.floor((j * n) / count) + (extraStar ? 0 : 2)] = spaced;
    let next = 0;
    for (let i = 0; i < n; i++) {
      if (!kinds[i]) kinds[i] = pair[next++ % 2];
      if (s.charm === 'custom' && s.charms[i]) kinds[i] = s.charms[i];
    }
    return kinds;
  }
  const pad = (n) => String(n).padStart(2, '0');
  function dims(s) {
    const R = s.diameter / 2,
      r = R - s.depth / 2,
      a = tau / s.count,
      groove = min(s.width * 0.27, 4);
    const arc = a * r - s.width + 2 * (groove - s.fit);
    const edge = s.thick,
      frame = min(s.frame, arc * 0.18, s.height * 0.2);
    const hub = s.bore / 2 + 10;
    const size = min(s.size, 1.84 * (r - 1) * sin(pi / (s.count * s.drops)));
    const phase = s.drops === 2 ? min(a * 0.25, (s.width * 0.5 + s.hole * 0.5 + 2) / r) : 0;
    const maxSpan = max(s.bedX - 2 * s.margin, s.bedY - 2 * s.margin, s.bedZ);
    const sections = s.split ? ceil((s.height + s.gap) / maxSpan) : 1;
    return {
      R,
      r,
      a,
      arc,
      edge,
      frame,
      groove,
      hub,
      size,
      phase,
      sections,
      top: s.height / 2 + s.gap,
      bottom: -s.height / 2,
    };
  }
  function parts(s) {
    const d = dims(s),
      list = [];
    function add(type, id, angle, y, kind = type, extra = {}) {
      const key = type + '-' + id,
        num = id ? ' ' + pad(id) : '';
      const name = localize(names[kind]) + num;
      list.push({
        type,
        id,
        key,
        angle,
        y,
        kind,
        name,
        file: localize(files[kind]) + (id ? '-' + pad(id) : '') + '.stl',
        ...extra,
      });
    }
    for (let i = 0; i < s.count; i++) add('panel', i + 1, i * d.a, 0);
    const len = (s.height + s.gap) / d.sections;
    const orient = len <= s.bedX - 2 * s.margin ? 'x' : len <= s.bedY - 2 * s.margin ? 'y' : 'z';
    for (let i = 0; i < s.count; i++)
      for (let j = 0; j < d.sections; j++) {
        const id = i * d.sections + j + 1;
        add('post', id, (i - 0.5) * d.a, d.bottom + (j + 0.5) * len, 'post', {
          column: i,
          level: j,
          orient,
          len,
        });
      }
    for (let i = 0; i < s.count; i++) add('top', i + 1, i * d.a, d.top + s.ring / 2);
    add('hub', 0, 0, d.top + s.ring / 2);
    for (let i = 0; i < s.count; i++)
      add('base', i + 1, (i + (s.drops === 2 ? 0.25 : 0)) * d.a + d.phase, d.bottom - s.ring / 2);
    if (s.ornaments) {
      const kinds = charmKinds(s);
      for (let i = 0; i < kinds.length; i++) {
        const a = (i * d.a) / s.drops + d.phase;
        const kind = kinds[i];
        const length =
          s.length *
          (s.stagger ? [1.34, 1.08, 1.05, 0.58, 0.48, 0.58, 0.47, 0.6, 0.54, 0.55, 1.1, 1.04][i % 12] : 1);
        const h = d.size * (kind === 'balloon' ? 1.42 : kind === 'cloud' ? 0.65 : 1);
        add('charm', i + 1, a, d.bottom - s.ring - length - h / 2, kind, { length, h });
      }
    }
    return list;
  }
  const circle = (x, y, r, n = 48) =>
    Array.from({ length: n }, (_, i) => [x + r * cos((i * tau) / n), y + r * sin((i * tau) / n)]);
  function arc(path, lo, hi, r, n) {
    for (let i = 0; i <= n; i++) path.push(polar(lo + ((hi - lo) * i) / n, r));
  }
  function rounded(path, k = 0.14, n = 5) {
    const result = [];
    path.forEach(([x, y], i) => {
      const a = path[(i + path.length - 1) % path.length],
        b = path[(i + 1) % path.length];
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          f = k * (1 - t) ** 2,
          g = k * t * t;
        result.push([x + (a[0] - x) * f + (b[0] - x) * g, y + (a[1] - y) * f + (b[1] - y) * g]);
      }
    });
    return result;
  }
  // Cap triangulation includes all holes. Each loop owns one continuous wall.
  function solid(outline, holes, depth, horizontal = true, bevel = 0) {
    const loops = [outline, ...holes].map((l, i) => {
      const area = l.reduce((v, [x, y], j) => {
        const p = l[(j + 1) % l.length];
        return v + x * p[1] - y * p[0];
      }, 0);
      return area < 0 !== i > 0 ? l.slice().reverse() : l;
    });
    const verts = [],
      idx = [],
      flat = [],
      cuts = [];
    const n = loops.reduce((v, l) => v + l.length, 0);
    const steps = bevel
      ? [
          [1 - bevel, -0.5],
          [1 - 0.25 * bevel, -0.46],
          [1, -0.32],
          [1, 0.32],
          [1 - 0.25 * bevel, 0.46],
          [1 - bevel, 0.5],
        ]
      : [
          [1, -0.5],
          [1, 0.5],
        ];
    for (const [k, z] of steps) {
      loops.forEach((l, i) => {
        for (const [x, y] of l) {
          const u = x * (i ? 1 : k),
            v = y * (i ? 1 : k);
          if (horizontal) verts.push(u, -z * depth, v);
          else verts.push(u, v, z * depth);
        }
      });
    }
    loops.forEach((l, i) => {
      const start = flat.length / 2;
      if (i) cuts.push(start);
      l.forEach(([x, y], j) => {
        flat.push(x * (i ? 1 : steps[0][0]), y * (i ? 1 : steps[0][0]));
        for (let k = 0; k < steps.length - 1; k++) {
          const a = start + j + k * n,
            b = start + ((j + 1) % l.length) + k * n;
          idx.push(a, b, b + n, a, b + n, a + n);
        }
      });
    });
    const face = earcut(flat, cuts, 2),
      last = n * (steps.length - 1);
    for (let i = 0; i < face.length; i += 3) {
      const a = face[i],
        b = face[i + 1],
        c = face[i + 2];
      idx.push(c, b, a, a + last, b + last, c + last);
    }
    return { v: new Float32Array(verts), f: new Uint32Array(idx) };
  }
  function ring(s, d, upper) {
    const path = [],
      holes = [],
      a = d.a / 2,
      inner = d.R - s.depth;
    const steps = ceil(480 / s.count);
    arc(path, -a, a, d.R, steps);
    if (upper) {
      const half = Math.asin(min(s.arm / 2, d.hub * sin(a) * 0.82) / inner);
      const base = Math.asin((inner * sin(half)) / d.hub);
      arc(path, a, half, inner, ceil(steps / 2));
      arc(path, base, -base, d.hub, max(4, ceil(base * 160)));
      arc(path, -half, -a, inner, ceil(steps / 2));
    } else {
      arc(path, a, -a, inner, steps);
      if (s.ornaments)
        for (let j = 0; j < s.drops; j++) {
          const [x, z] = polar(a * (((j + 0.5) * 2) / s.drops - 1), d.r);
          holes.push(circle(x, z, s.hole / 2, 32));
        }
    }
    return solid(path, holes, s.ring);
  }
  function post(s, d) {
    // Both slots follow the arc of the panel, with independent radial and end clearance.
    const w = s.width / 2,
      g = w - d.groove,
      t = d.edge / 2 + s.fit,
      q = s.depth / 2;
    const b = min(1.6, (q - t) * 0.65);
    const path = [];
    function corner(x, y, start) {
      for (let i = 0; i <= 6; i++) {
        const a = start + (pi * i) / 12;
        path.push([x + b * cos(a), y + b * sin(a)]);
      }
    }
    corner(w - b, q - b, 0);
    corner(-w + b, q - b, pi / 2);
    path.push([-w, t], [-g, t], [-g, -t], [-w, -t]);
    corner(-w + b, -q + b, pi);
    corner(w - b, -q + b, 1.5 * pi);
    path.push([w, -t], [g, -t], [g, t], [w, t]);
    return solid(
      path.map(([x, y]) => polar(x / d.r, d.r + y)),
      [],
      (s.height + s.gap) / d.sections,
    );
  }
  function panel(s, d, image) {
    // The back is cylindrical. Two complete rows describe it exactly at this angular resolution.
    const { width: W, height: H, data } = image,
      N = W * H,
      total = N + 2 * W;
    const v = new Float32Array(3 * total),
      uv = new Float32Array(2 * total);
    const f = new Uint32Array(6 * total - 12);
    let p = 0;
    function quad(a, b, c, e) {
      f[p++] = a;
      f[p++] = b;
      f[p++] = c;
      f[p++] = a;
      f[p++] = c;
      f[p++] = e;
    }
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1),
        theta = ((u - 0.5) * d.arc) / d.r,
        sx = sin(theta),
        cz = cos(theta);
      for (let y = 0; y < H; y++) {
        const t = y / (H - 1),
          i = x + y * W,
          j = N + x + (y === H - 1 ? W : 0);
        const dist = min((0.5 - abs(u - 0.5)) * d.arc - d.groove, (0.5 - abs(t - 0.5)) * s.height);
        const edge = max(0, min(1, d.frame + 0.55 - dist));
        const tone = data[4 * ((H - y - 1) * W + x)] / 255;
        const depth = s.thin + (s.thick - s.thin) * (1 - tone * (1 - edge));
        const r0 = d.r - d.edge * 0.5,
          r1 = r0 + depth;
        v[3 * i] = sx * r1;
        v[3 * i + 1] = (t - 0.5) * s.height;
        v[3 * i + 2] = cz * r1;
        uv[2 * i] = u;
        uv[2 * i + 1] = t;
        if (y === 0 || y === H - 1) {
          v[3 * j] = sx * r0;
          v[3 * j + 1] = v[3 * i + 1];
          v[3 * j + 2] = cz * r0;
          uv[2 * j] = u;
          uv[2 * j + 1] = t;
        }
        if (x < W - 1 && y < H - 1) {
          quad(i, i + 1, i + W + 1, i + W);
          if (y === 0) quad(j, j + W, j + W + 1, j + 1);
        }
        if (x < W - 1) {
          if (y === 0) quad(j, j + 1, i + 1, i);
          if (y === H - 1) quad(i, i + 1, j + 1, j);
        }
        if (y < H - 1) {
          if (x === 0) {
            f[p++] = i;
            f[p++] = i + W;
            f[p++] = j;
            if (y === H - 2) {
              f[p++] = i + W;
              f[p++] = j + W;
              f[p++] = j;
            }
          }
          if (x === W - 1) {
            f[p++] = j;
            f[p++] = i + W;
            f[p++] = i;
            if (y === H - 2) {
              f[p++] = j;
              f[p++] = j + W;
              f[p++] = i + W;
            }
          }
        }
      }
    }
    return { v, f, uv };
  }
  // Fluted balloon with an axial string passage through the entire shape.
  function balloon(s, d) {
    const w = d.size;
    const profile = [
      [0.15, -0.71],
      [0.178, -0.69],
      [0.18, -0.545],
      [0.192, -0.53],
      [0.192, -0.5],
      [0.095, -0.48],
      [0.096, -0.415],
      [0.16, -0.39],
    ];
    for (let j = 0; j <= 32; j++) {
      const a = -1.06 + (j * 2.56) / 32;
      profile.push([0.5 * cos(a) * (0.92 + 0.12 * sin(a)), 0.1 + 0.61 * sin(a)]);
    }
    const n = 120,
      v = [],
      f = [],
      color = [];
    const hole = min(s.hole * 0.5, w * 0.065);
    profile[profile.length - 1][0] = max((hole + 0.55) / w, 0.06);
    profile.push([hole / w, profile.at(-1)[1]], [hole / w, -0.71]);
    profile.forEach(([r, y], j) => {
      for (let k = 0; k < n; k++) {
        const a = (k * tau) / n,
          lobe = j >= 8 && j <= 39;
        const [x, z] = polar(a, r * w * (lobe ? 1 - 0.07 * (1 - cos(10 * a)) ** 2 * 0.25 : 1));
        v.push(x, y * w, z);
        color.push(j < 5 ? 2 : j < 8 ? 3 : j > 40 ? 1 : Math.floor((k + 6) / 12) % 2);
        const a0 = k + j * n,
          b = ((k + 1) % n) + j * n,
          c = (b + n) % (profile.length * n),
          e = (a0 + n) % (profile.length * n);
        f.push(a0, b, c, a0, c, e);
      }
    });
    return { v: new Float32Array(v), f: new Uint32Array(f), color };
  }
  function ornament(s, d, part) {
    if (part.kind === 'balloon') return balloon(s, d);
    const w = d.size,
      h = part.h;
    let path;
    if (part.kind === 'star') {
      path = rounded(
        Array.from({ length: 10 }, (_, i) => [
          sin((i * pi) / 5) * (i % 2 ? 0.297 : 0.53),
          cos((i * pi) / 5) * (i % 2 ? 0.31 : 0.56) - 0.03,
        ]),
        0.16,
      );
    } else if (part.kind === 'heart') {
      path = Array.from({ length: 80 }, (_, i) => {
        const a = (i * tau) / 80;
        return [0.5 * sin(a) ** 3, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2) / 30];
      });
    } else {
      path = rounded(
        [
          [-0.31, -0.44],
          [-0.46, -0.38],
          [-0.52, -0.14],
          [-0.49, 0.04],
          [-0.39, 0.19],
          [-0.27, 0.2],
          [-0.19, 0.4],
          [-0.05, 0.51],
          [0.12, 0.48],
          [0.23, 0.34],
          [0.27, 0.14],
          [0.4, 0.13],
          [0.5, -0.05],
          [0.5, -0.24],
          [0.41, -0.42],
          [0.27, -0.44],
        ],
        0.46,
      );
    }
    const hole = min(s.hole / 2, w * 0.043),
      y = part.kind === 'heart' ? 0.115 : part.kind === 'cloud' ? 0.26 : 0.32;
    return solid(
      path.map(([x, y]) => [x * w, y * h]),
      [circle(0, h * y, hole, 32)],
      min(8, w * 0.22),
      false,
      0.046,
    );
  }
  function build(s, part, image) {
    const d = dims(s);
    switch (part.type) {
      case 'panel':
        return panel(s, d, image);
      case 'base':
      case 'top':
        return ring(s, d, part.type === 'top');
      case 'post':
        return post(s, d);
      case 'hub':
        return solid(circle(0, 0, d.hub, 240), [circle(0, 0, s.bore * 0.5, 180)], s.ring);
      case 'charm':
        return ornament(s, d, part);
    }
  }
  // A short post and one matching end of a panel, in the exact selected curvature.
  function samples(s) {
    const small = { ...s, height: 18, gap: 0, split: false };
    const d = dims(small);
    const sample = { ...d, arc: min(27, d.arc), frame: 2 };
    const image = { width: 64, height: 37, data: new Uint8Array(64 * 37 * 4).fill(255) };
    return {
      [localize('cita-test.stl')]: stl({ type: 'post', orient: 'z', file: localize('cita-test.stl') }, post(small, d)),
      'panel-test.stl': stl({ type: 'panel', file: 'panel-test.stl' }, panel(small, sample, image)),
    };
  }
  function bounds(geo) {
    const lo = [Infinity, Infinity, Infinity],
      hi = lo.map((x) => -x);
    for (let i = 0; i < geo.v.length; i++) {
      const k = i % 3,
        v = geo.v[i];
      lo[k] = min(lo[k], v);
      hi[k] = max(hi[k], v);
    }
    return { lo, hi, size: lo.map((v, k) => hi[k] - v) };
  }
  function printSize(part, geo) {
    const [x, y, z] = bounds(geo).size;
    if (part.orient === 'x') return [y, x, z];
    if (part.orient === 'y' || (part.type === 'charm' && part.kind !== 'balloon')) return [x, y, z];
    return [x, z, y];
  }
  // Orient broad faces on the print bed. Rotations preserve winding.
  function stl(part, geo) {
    const { lo, hi } = bounds(geo),
      { v, f } = geo,
      count = f.length / 3;
    const bytes = new Uint8Array(84 + 50 * count),
      out = new DataView(bytes.buffer);
    bytes.set(new TextEncoder().encode('Luma | mm | ' + part.file));
    out.setUint32(80, count, true);
    const pos = new Float32Array(v.length);
    for (let i = 0; i < v.length; i += 3) {
      const x = v[i] - lo[0],
        y = v[i + 1] - lo[1],
        z = v[i + 2] - lo[2];
      if (part.orient === 'y' || (part.type === 'charm' && part.kind !== 'balloon')) {
        pos[i] = x;
        pos[i + 1] = y;
        pos[i + 2] = z;
      } else if (part.orient === 'x') {
        pos[i] = y;
        pos[i + 1] = hi[0] - v[i];
        pos[i + 2] = z;
      } else {
        pos[i] = x;
        pos[i + 1] = hi[2] - v[i + 2];
        pos[i + 2] = y;
      }
    }
    let offset = 84;
    function put(x) {
      out.setFloat32(offset, x, true);
      offset += 4;
    }
    for (let i = 0; i < f.length; i += 3) {
      const a = f[i] * 3,
        b = f[i + 1] * 3,
        c = f[i + 2] * 3;
      const u = pos[b] - pos[a],
        v1 = pos[b + 1] - pos[a + 1],
        w = pos[b + 2] - pos[a + 2];
      const r = pos[c] - pos[a],
        s = pos[c + 1] - pos[a + 1],
        t = pos[c + 2] - pos[a + 2];
      const x = v1 * t - w * s,
        y = w * r - u * t,
        z = u * s - v1 * r,
        L = Math.sqrt(x * x + y * y + z * z) || 1;
      put(x / L);
      put(y / L);
      put(z / L);
      put(pos[a]);
      put(pos[a + 1]);
      put(pos[a + 2]);
      put(pos[b]);
      put(pos[b + 1]);
      put(pos[b + 2]);
      put(pos[c]);
      put(pos[c + 1]);
      put(pos[c + 2]);
      offset += 2;
    }
    return bytes;
  }
  return { dims, charmKinds, parts, build, bounds, printSize, stl, pad, samples };
}
const Model = createModel(translate);
