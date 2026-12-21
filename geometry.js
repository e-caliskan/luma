/* Millimetres. +Y is up in the assembly, +Z points towards panel 1.
   A part stays in local coordinates until the viewer places it. */
function createModel(localize = value => value) {
  const pi = Math.PI,
    tau = 2 * pi,
    { sin, cos, min, max, abs, round, ceil } = Math;
  const polar = (a, r) => [r * sin(a), r * cos(a)];
  const names = {
    panel: 'Panel',
    postInner: 'İç çıta',
    postOuter: 'Dış çıta',
    pin: 'Çıta birleştirme pimi',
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
    postInner: 'cita-ic',
    postOuter: 'cita-dis',
    pin: 'cita-pimi',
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
      // Keep a rim around each open seat and material behind the panel grooves.
      halfDepth = s.joints ? max(s.depth / 2, s.thick / 2 + 2 * s.fit + 2.6) : s.depth / 2,
      r = R - halfDepth,
      a = tau / s.count,
      seat = s.joints ? min(3.2, round(s.ring * 0.45 * 5) / 5) : 0,
      span = s.height + s.gap + 2 * seat,
      // Both post halves must lie flat. Printer height cannot extend the bed.
      maxSpan = max(s.bedX, s.bedY) - 2 * s.margin,
      sections = s.split ? ceil(span / maxSpan) : 1,
      groove = min(s.width * 0.27, 4, s.joints && sections > 1 ? s.width / 2 - 2.8 : Infinity);
    const arc = a * r - s.width + 2 * (groove - s.fit);
    const edge = s.thick,
      frame = min(s.frame, arc * 0.18, s.height * 0.2);
    const hub = max(s.bore / 2 + 10, s.joints ? 5.7 + (3.6 + s.fit) / Math.tan(a / 2) : 0);
    const postHalf = halfDepth - (s.joints ? 1.4 + s.fit : 0);
    const seatAngle = (s.width / 2 + s.fit) / r;
    const seatBack = (r - postHalf - s.fit) * cos(seatAngle);
    const inner = s.joints ? min(R - 2 * halfDepth, seatBack - 1.2) : R - s.depth;
    // In joint mode the ring seams sit under the posts. Keep both string holes clear of the seats.
    const offset = (s.width / 2 + s.hole / 2 + (s.joints ? s.fit + 1.2 : 2)) / r;
    const phase = s.drops === 1 ? 0 : s.joints ? min(a / 4, a / 2 - offset) : min(a / 4, offset);
    const size = min(s.size, 1.84 * (r - 1) * sin(s.joints && s.drops === 2 ? phase : a / (2 * s.drops)));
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
      span,
      seat,
      seatAngle,
      seatBack,
      postHalf,
      inner,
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
    const len = d.span / d.sections;
    const orient = len <= s.bedX - 2 * s.margin || s.bedX >= s.bedY ? 'x' : 'y';
    for (let i = 0; i < s.count; i++)
      for (let j = 0; j < d.sections; j++) {
        const id = i * d.sections + j + 1;
        for (const side of [-1, 1]) {
          const kind = side < 0 ? 'postInner' : 'postOuter';
          add('post', id, (i - 0.5) * d.a, d.bottom - d.seat + (j + 0.5) * len, kind, {
            key: kind + '-' + id, column: i, level: j, orient, len, side,
          });
        }
        if (s.joints && j > 0)
          add('pin', i * (d.sections - 1) + j, (i - 0.5) * d.a, d.bottom - d.seat + j * len, 'pin', {
            orient: 'y', column: i, level: j,
          });
      }
    for (let i = 0; i < s.count; i++)
      add('top', i + 1, i * d.a, d.top + s.ring / 2, 'top', { flip: !!s.joints });
    add('hub', 0, 0, d.top + s.ring / 2);
    for (let i = 0; i < s.count; i++)
      add('base', i + 1, s.joints ? i * d.a : (i + (s.drops === 2 ? 0.25 : 0)) * d.a + d.phase, d.bottom - s.ring / 2);
    if (s.ornaments) {
      const kinds = charmKinds(s);
      for (let i = 0; i < kinds.length; i++) {
        const a = s.joints && s.drops === 2
          ? Math.floor(i / 2) * d.a + (i % 2 ? d.phase : -d.phase)
          : (i * d.a) / s.drops + d.phase;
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
  // The two profiles of a seated ring share their perimeter, except at the open
  // ends. Triangulate the exposed floors too, so each STL is a single shell.
  function seatedRing(bottom, face, floors, shoulders, holes, s, d, upper) {
    const v = [], f = [];
    const levels = [-s.ring / 2, s.ring / 2 - d.seat, s.ring / 2];
    const layers = levels.map(() => new Map());
    function vertex(point, layer) {
      const map = layers[layer];
      if (!map.has(point)) {
        map.set(point, v.length / 3);
        v.push(point[0], levels[layer], point[1]);
      }
      return map.get(point);
    }
    function cap(outline, cuts, layer) {
      const points = outline.slice(), starts = [];
      for (const hole of cuts) {
        starts.push(points.length);
        points.push(...hole);
      }
      const indices = points.map(p => vertex(p, layer));
      const triangles = earcut(points.flat(), starts, 2);
      for (let i = 0; i < triangles.length; i += 3) {
        const a = indices[triangles[i]], b = indices[triangles[i + 1]], c = indices[triangles[i + 2]];
        if (layer === 0) f.push(a, b, c);
        else f.push(c, b, a);
      }
    }
    // Clockwise outer loop in XZ, counterclockwise string holes.
    function walls(loop, layer) {
      loop.forEach((p, i) => {
        // At the bed, each straight seam edge has just two endpoints. Introduce
        // the seat corner only at floor height to avoid a collinear cap triangle.
        if (!layer && shoulders.has(p)) return;
        const next = loop[(i + 1) % loop.length];
        const split = !layer && shoulders.has(next);
        const q = split ? loop[(i + 2) % loop.length] : next;
        const a = vertex(p, layer), b = vertex(q, layer);
        const c = vertex(q, layer + 1), e = vertex(p, layer + 1);
        if (split) {
          const m = vertex(next, 1);
          f.push(a, b, m, b, c, m, a, m, e);
        } else f.push(a, b, c, a, c, e);
      });
    }
    cap(bottom.filter(p => !shoulders.has(p)), holes, 0);
    cap(face, holes, 2);
    for (const floor of floors) cap(floor, [], 1);
    for (const path of [bottom, ...holes]) walls(path, 0);
    for (const path of [face, ...holes]) walls(path, 1);
    if (upper) {
      for (let i = 1; i < v.length; i += 3) v[i] *= -1;
      f.reverse();
    }
    return { v: new Float32Array(v), f: new Uint32Array(f) };
  }
  const turn = (a, x, z) => [x * cos(a) + z * sin(a), z * cos(a) - x * sin(a)];
  // Offset the sloping flanks perpendicular to their surface. The socket also
  // has end clearance. Both profiles are constant along the print axis.
  function dovetail(length, head, clearance = 0) {
    const neck = head * 0.56;
    const slope = (head - neck) / length;
    const gap = clearance * Math.hypot(1, slope);
    const tip = head + gap + slope * clearance;
    return [[0, neck + gap], [length + clearance, tip], [length + clearance, -tip], [0, -neck - gap]];
  }
  function spoke(s, d, socket) {
    const half = min(s.arm / 2, d.hub * sin(d.a / 2) * 0.82);
    const flat = Math.sqrt(d.hub ** 2 - half ** 2);
    const head = min(4, half, (flat - 4.2 - s.fit) * Math.tan(d.a / 2) - 1 - 1.6 * s.fit);
    const key = dovetail(4.2, head, socket ? s.fit : 0);
    return {
      half,
      angle: Math.asin(half / d.hub),
      path: [[half, flat], ...key.map(([u, v]) => [v, flat - u]), [-half, flat]],
    };
  }
  function socketMount(s, d) {
    const path = [];
    const arm = spoke(s, d, true);
    for (let i = 0; i < s.count; i++) {
      const a = i * d.a;
      // The circular lands supply the two end points of each flat.
      for (const [x, z] of arm.path.slice(1, -1).reverse()) path.push(turn(a, x, z));
      arc(path, a + arm.angle, a + d.a - arm.angle, d.hub, ceil(240 / s.count));
    }
    return solid(path, [circle(0, 0, s.bore / 2, 180)], s.ring);
  }
  function joinedRing(s, d, upper, holes) {
    const a = d.a / 2, steps = ceil(480 / s.count);
    const bottom = [], face = [], floors = [], shoulders = new Set();
    function shared(path) {
      bottom.push(...path);
      face.push(...path);
    }
    function end(side) {
      const angle = side * a, depth = d.postHalf + s.fit;
      const start = polar(angle, d.r + depth), stop = polar(angle, d.seatBack);
      shoulders.add(start);
      shoulders.add(stop);
      const length = min(5.5, s.width / 2 - 1);
      const head = min(4, depth - 0.55 - 1.6 * s.fit);
      const joint = dovetail(length, head, side < 0 ? s.fit : 0)
        .map(([x, z]) => turn(angle, x, d.r + z));
      const pocket = [];
      arc(pocket, angle, angle - side * d.seatAngle, d.r + depth, 8);
      pocket.shift();
      pocket.push(turn(angle, -side * d.seatBack * Math.tan(d.seatAngle), d.seatBack));
      const low = [start, ...joint, stop], high = [start, ...pocket, stop];
      floors.push([...low, ...pocket.slice().reverse()]);
      bottom.push(...(side > 0 ? low : low.reverse()));
      face.push(...(side > 0 ? high : high.reverse()));
    }
    const outer = [], inner = [];
    arc(outer, -a, a, d.R, steps);
    shared(outer);
    end(1);
    if (upper) {
      const arm = spoke(s, d, false);
      const half = Math.asin(arm.half / d.inner);
      arc(inner, a, half, d.inner, ceil(steps / 2));
      inner.push(...arm.path);
      arc(inner, -half, -a, d.inner, ceil(steps / 2));
    } else arc(inner, a, -a, d.inner, steps);
    shared(inner);
    end(-1);
    return seatedRing(bottom, face, floors, shoulders, holes, s, d, upper);
  }
  function ring(s, d, upper) {
    const path = [],
      holes = [],
      a = d.a / 2,
      inner = d.inner;
    if (!upper && s.ornaments) {
      const angles = s.drops === 1 ? [0] : s.joints ? [-d.phase, d.phase] : [-a / 2, a / 2];
      for (const theta of angles) {
        const [x, z] = polar(theta, d.r);
        holes.push(circle(x, z, s.hole / 2, 32));
      }
    }
    if (s.joints) return joinedRing(s, d, upper, holes);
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
    }
    return solid(path, holes, s.ring);
  }
  // The original two panel slots become two open ledges on each half.
  // Use the same radial clearance as the panel and inscribe the flat backs
  // in the ring seat. Leave at least 0.8 mm behind each ledge.
  function postLayout(s, d) {
    const r = d.r, w = s.width / 2, t = d.edge / 2 + s.fit;
    const web = (r - t) * sin((w - d.groove) / r);
    const radius = r + d.postHalf;
    const lip = Math.sqrt((r + t) ** 2 - web ** 2) + 0.8;
    const outer = min(w, Math.sqrt(radius ** 2 - lip ** 2));
    const inner = min(w, (r - d.postHalf) * Math.tan(w / r));
    const back = Math.sqrt(radius ** 2 - outer ** 2) - r;
    const key = min(2.2, web - 0.85 - s.fit);
    const depth = min(2.6, back - 0.9);
    return { t, web, outer, inner, back, key, depth };
  }
  // Longitudinal joints have a separate flat pin in the outer half only.
  function postPin(s, d) {
    const { key, depth } = postLayout(s, d);
    const a = d.r + s.fit / 2, b = d.r + depth - s.fit / 2;
    return solid([[-key, a], [key, a], [key, b], [-key, b]], [], 20);
  }
  // Limit each half independently, retaining the groove wall and a broad flat back.
  function postEdge(s, d, side) {
    const { t, web, outer, inner, back, key, depth } = postLayout(s, d);
    const w = side < 0 ? inner : outer, bed = side < 0 ? -d.postHalf : -back;
    const ledgeZ = x => side * (d.r - Math.sqrt((d.r + side * t) ** 2 - x ** 2));
    const rounded = s.postEdge === 'radius';
    const requested = rounded ? (s.edgeDiameter ?? 3.2) / 2 : (s.chamferHeight ?? 1.6);
    const rise = min(requested, (ledgeZ(w) - bed) * 0.65, w * 0.4);
    return { w, bed, web, key, depth, ledgeZ, rounded, requested, rise };
  }
  // Right corner from the bed to the vertical wall. A 30° lead-in joins
  // the circle tangentially halfway up, keeping the specified arc radius.
  function postCorner({ w, bed, rounded, rise }, ramp) {
    if (!rounded) return [[w - rise * Math.tan(pi / 6), bed], [w, bed + rise]];
    const corner = [], steps = ramp ? 6 : 18;
    if (ramp) corner.push([w - rise * (1 - cos(pi / 6) + 0.5 * Math.tan(pi / 6)), bed]);
    for (let i = steps; i >= 0; i--) {
      const a = i * pi / 36;
      corner.push([w - rise * (1 - cos(a)), bed + rise * (1 - sin(a))]);
    }
    return corner;
  }
  function post(s, d, side, len) {
    // Work in bed coordinates, glue face at Z=0. All recesses open upward.
    const edge = postEdge(s, d, side);
    const { w, web, key, depth, ledgeZ } = edge;
    const male = side < 0, half = len / 2;
    const pinned = s.joints && d.sections > 1;
    const pinLength = pinned ? 10 + s.fit : 0;
    const v = [], f = [];
    function point(x, y, z) {
      v.push(x, y, d.r - side * z);
      return v.length / 3 - 1;
    }
    function quad(a, b, c, e) {
      f.push(a, b, c, a, c, e);
    }
    function cap(path, holes, project, reverse = false) {
      const pts = path.slice(), cuts = [];
      for (const hole of holes) {
        cuts.push(pts.length);
        pts.push(...hole);
      }
      const ids = pts.map(([x, y]) => project(x, y));
      const tris = earcut(pts.flat(), cuts, 2);
      if (reverse) tris.reverse();
      for (const index of tris) f.push(ids[index]);
    }
    // A rectangular boss (positive height) or pocket (negative height).
    // For a pin recess omit the wall exactly on the cut end of the post.
    const atFace = (x, y) => point(x, y, 0);
    function feature(a, b, width, height, bevel = 0) {
      const loop = inset => [
        [-width + inset, a + inset], [width - inset, a + inset],
        [width - inset, b - inset], [-width + inset, b - inset],
      ];
      const outline = loop(0);
      let lower = outline.map(([x, y]) => atFace(x, y));
      function rise(inset, z) {
        const upper = loop(inset).map(([x, y]) => point(x, y, z));
        for (let i = 0; i < 4; i++) {
          if ((i === 0 && a === -half) || (i === 2 && b === half)) continue;
          const j = (i + 1) % 4;
          quad(lower[i], lower[j], upper[j], upper[i]);
        }
        lower = upper;
      }
      if (bevel) rise(0, height - bevel);
      rise(bevel, height);
      quad(...lower);
      return outline;
    }
    const ledge = [];
    for (let j = 0; j <= 6; j++) {
      const x = web + (w - web) * j / 6;
      ledge.push([x, ledgeZ(x)]);
    }
    const corner = postCorner(edge, s.radiusRamp);
    const rim = [[-web, 0], ...ledge.map(([x, z]) => [-x, z]),
      ...corner.map(([x, z]) => [-x, z]).reverse(), ...corner,
      ...ledge.reverse(), [web, 0]];
    const ends = [-half, half].map(y => rim.map(([x, z]) => point(x, y, z)));
    for (let j = 1; j < rim.length; j++)
      quad(ends[0][j - 1], ends[1][j - 1], ends[1][j], ends[0][j]);
    const face = [];
    for (const sign of [-1, 1]) {
      const y = sign * half, end = rim.slice();
      face.push([sign * web, y]);
      if (pinned && !male) {
        const m = key + s.fit, stop = y - sign * pinLength;
        end.push([m, 0], [m, -depth], [-m, -depth], [-m, 0]);
        face.push([sign * m, y], [sign * m, stop], [-sign * m, stop], [-sign * m, y]);
        feature(min(y, stop), max(y, stop), m, -depth);
      }
      face.push([-sign * web, y]);
      cap(end, [], (x, z) => point(x, y, z), sign > 0);
    }
    // Matching short keys locate the halves in both directions. Set them
    // back from the pin recesses and bevel the tips to ease insertion.
    const room = half - pinLength;
    const offset = room - min(13, room / 2);
    const centers = len >= 140 ? [-offset, 0, offset] : [-offset, offset];
    const gap = male ? 0 : s.fit;
    const h = min(1.5, depth - s.fit);
    const holes = centers.map(y =>
      feature(y - 2.8 - gap, y + 2.8 + gap, key + gap, male ? h : -h - gap, male ? 0.35 : 0));
    cap(face, holes, atFace);
    if (!male) f.reverse();
    return { v: new Float32Array(v), f: new Uint32Array(f) };
  }
  function wallThickness(s, tone) {
    return s.thin + (s.thick - s.thin) * (1 - tone);
  }
  function panelGrid(s, previewLimit = null) {
    const columns = ceil(dims(s).arc / s.quality) + 1;
    const rows = ceil(s.height / s.quality) + 1;
    const triangles = 2 * columns * (rows + 2) - 4;
    // Keep single-panel inspection and the layer viewer within the memory
    // budget of the previous finest preset, without changing the STL spacing.
    const scale = previewLimit === null ? 1 : min(1, Math.sqrt(2000000 / (columns * rows)));
    const limit = previewLimit ?? Infinity;
    const width = min(limit, round(columns * scale)), height = min(limit, round(rows * scale));
    return { width, height, reduced: width < columns || height < rows, triangles, bytes: 84 + 50 * triangles };
  }
  // Keep the parent STL's sample positions. Only vertices on a cut may
  // fall between samples. Artwork rows and area.y both start at the top.
  function cropGrid(s, area) {
    const source = panelGrid(s);
    function axis(offset, length, span, count) {
      if (!Number.isFinite(offset + length) || offset < 0 || length < 1 || offset + length > span + 1e-7)
        throw new RangeError('Invalid panel crop');
      const step = span / (count - 1);
      // Avoid slivers at a cut coincident with an existing mesh line.
      const first = Math.floor((offset + 0.0001) / step);
      const last = ceil((offset + length - 0.0001) / step);
      return { first, count: last - first + 1, step, offset, length };
    }
    const x = axis(area.x, area.width, dims(s).arc, source.width);
    const y = axis(area.y, area.height, s.height, source.height);
    const width = x.count, height = y.count;
    // Each cut side also has a row of vertices along the cylindrical back.
    const triangles = 2 * (width * (height + 2) + 2 * (height - 2)) - 4;
    return { source, x, y, width, height, triangles, bytes: 84 + 50 * triangles };
  }
  function panel(s, d, image, start = 0, fullWidth = image.width, crop = null) {
    // The back is cylindrical. Two complete rows describe it exactly at this angular resolution.
    const { width: W, height: H, data, stride = W, offset = 0 } = image,
      N = W * H;
    const left = start === 0, right = start + W === fullWidth;
    const openEnds = Number(!left) + Number(!right);
    const total = N + 2 * W + (crop ? (2 - openEnds) * (H - 2) : 0);
    const v = new Float32Array(3 * total),
      uv = new Float32Array(2 * total);
    // Adjacent strips share a column. Only the panel ends have side walls.
    const f = new Uint32Array(6 * total - 12 - 3 * H * openEnds);
    let p = 0;
    function quad(a, b, c, e) {
      f[p++] = a;
      f[p++] = b;
      f[p++] = c;
      f[p++] = a;
      f[p++] = c;
      f[p++] = e;
    }
    const arc = crop ? crop.x.length : d.arc;
    const height = crop ? crop.y.length : s.height;
    function position(axis, i) {
      if (i === 0) return 0;
      if (i === axis.count - 1) return 1;
      return ((axis.first + i) * axis.step - axis.offset) / axis.length;
    }
    function depthAt(col, row) {
      const u = crop ? (crop.x.first + start + col) / (crop.source.width - 1) : (start + col) / (fullWidth - 1);
      const t = crop ? (crop.y.first + row) / (crop.source.height - 1) : (H - 1 - row) / (H - 1);
      const dist = min((0.5 - abs(u - 0.5)) * d.arc - d.groove, (0.5 - abs(t - 0.5)) * s.height);
      const edge = max(0, min(1, d.frame + 0.55 - dist));
      const sample = row * stride + offset + col;
      const tone = image.tones ? image.tones[sample] : data[4 * sample] / 255;
      return wallThickness(s, tone * (1 - edge));
    }
    // Interpolate along the same diagonal as the two front triangles.
    function cutDepth(u, t) {
      const col = max(0, min(W - 1, (crop.x.offset + u * arc) / crop.x.step - crop.x.first - start));
      const line = max(0, min(H - 1, (crop.y.offset + (1 - t) * height) / crop.y.step - crop.y.first));
      const a = min(W - 2, Math.floor(col)), b = min(H - 2, Math.floor(line));
      const dx = col - a, dy = line - b;
      if (dx + dy <= 1) return (1 - dx - dy) * depthAt(a, b) + dx * depthAt(a + 1, b) + dy * depthAt(a, b + 1);
      return (dx + dy - 1) * depthAt(a + 1, b + 1) + (1 - dy) * depthAt(a + 1, b) + (1 - dx) * depthAt(a, b + 1);
    }
    for (let x = 0; x < W; x++) {
      const u = crop ? position(crop.x, start + x) : (start + x) / (fullWidth - 1),
        theta = ((u - 0.5) * arc) / d.r,
        sx = sin(theta),
        cz = cos(theta);
      for (let y = 0; y < H; y++) {
        const row = H - 1 - y,
          t = crop ? 1 - position(crop.y, row) : y / (H - 1),
          i = x + y * W,
          j = N + x + (y === H - 1 ? W : 0);
        const depth = crop && (u === 0 || u === 1 || t === 0 || t === 1)
          ? cutDepth(u, t) : depthAt(x, row);
        const r0 = d.r - d.edge * 0.5,
          r1 = r0 + depth;
        v[3 * i] = sx * r1;
        v[3 * i + 1] = (t - 0.5) * height;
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
          if (y === 0) {
            if (!(crop && left && x === 0)) {
              f[p++] = j; f[p++] = j + W; f[p++] = j + W + 1;
            }
            if (!(crop && right && x === W - 2)) {
              f[p++] = j; f[p++] = j + W + 1; f[p++] = j + 1;
            }
          }
        }
        if (x < W - 1) {
          if (y === 0) quad(j, j + 1, i + 1, i);
          if (y === H - 1) quad(i, i + 1, j + 1, j);
        }
        if (!crop && y < H - 1) {
          if (left && x === 0) {
            f[p++] = i;
            f[p++] = i + W;
            f[p++] = j;
            if (y === H - 2) {
              f[p++] = i + W;
              f[p++] = j + W;
              f[p++] = j;
            }
          }
          if (right && x === W - 1) {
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
    // A cut can cross a relief of varying thickness. Close each segment
    // separately instead of fanning across a potentially concave side.
    let next = N + 2 * W;
    function closeCut(x) {
      const base = N + x;
      let prev = base;
      for (let y = 1; y < H; y++) {
        const i = x + y * W;
        const back = y === H - 1 ? base + W : next++;
        v[3 * back] = v[3 * base];
        v[3 * back + 1] = v[3 * i + 1];
        v[3 * back + 2] = v[3 * base + 2];
        uv[2 * back] = uv[2 * i];
        uv[2 * back + 1] = uv[2 * i + 1];
        if (x === 0) {
          quad(i - W, i, back, prev);
          f[p++] = prev; f[p++] = back; f[p++] = base + W + 1;
        } else {
          quad(i - W, prev, back, i);
          f[p++] = base - 1; f[p++] = back; f[p++] = prev;
        }
        prev = back;
      }
    }
    if (crop && left) closeCut(0);
    if (crop && right) closeCut(W - 1);
    return { v, f, uv };
  }
  // Emit a single closed STL in vertical strips. The full-width end rows
  // bound the entire relief, so every strip uses the same print origin.
  function* panelSTL(s, part, readColumns, maxPoints = 350000) {
    const d = dims(s), { crop } = part, { width, height, triangles } = crop || panelGrid(s);
    // A cut may exclude both thick frame rows. Bound it with the outer radius.
    const radius = d.r + d.edge / 2;
    const box = crop ? {
      lo: [Math.fround(-radius * sin(crop.x.length / (2 * d.r))), Math.fround(-crop.y.length / 2), 0],
      hi: [0, 0, Math.fround(radius)],
    } : bounds(panel(s, d, { width, height: 2, data: new Uint8Array(8 * width) }));
    const step = max(1, Math.floor(maxPoints / height) - 1);
    const seam = new Float32Array(3 * height);
    for (let start = 0; start < width - 1; start += step) {
      const n = min(width - start, step + 1);
      const mesh = panel(s, d, readColumns(start, n), start, width, crop);
      // Canvas antialiasing can differ by one grey level at a clipping edge.
      for (let y = 0; y < height; y++) {
        const first = y * n * 3, end = first + n * 3;
        if (start) mesh.v.set(seam.subarray(y * 3, y * 3 + 3), first);
        seam.set(mesh.v.subarray(end - 3, end), y * 3);
      }
      const chunk = stl(part, mesh, box);
      if (!start) new DataView(chunk.buffer).setUint32(80, triangles, true);
      yield start ? chunk.subarray(84) : chunk;
    }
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
        return panel(s, d, image, 0, image.width, part.crop);
      case 'base':
      case 'top':
        return ring(s, d, part.type === 'top');
      case 'post':
        return post(s, d, part.side, part.len);
      case 'pin':
        return postPin(s, d);
      case 'hub':
        if (s.joints) return socketMount(s, d);
        return solid(circle(0, 0, d.hub, 240), [circle(0, 0, s.bore * 0.5, 180)], s.ring);
      case 'charm':
        return ornament(s, d, part);
    }
  }
  // A short post and one matching end of a panel, in the exact selected curvature.
  function samples(s) {
    const small = { ...s, height: 18, gap: 0, split: false };
    const d = dims(s);
    const sample = { ...d, arc: min(27, d.arc), frame: 2 };
    const image = { width: 64, height: 37, data: new Uint8Array(64 * 37 * 4).fill(255) };
    const files = { 'panel-test.stl': stl({ type: 'panel', file: 'panel-test.stl' }, panel(small, sample, image)) };
    for (const side of [-1, 1]) {
      const file = localize(side < 0 ? 'cita-ic-test.stl' : 'cita-dis-test.stl');
      const len = s.joints && d.sections > 1 ? 40 : 18;
      files[file] = stl({ type: 'post', side, orient: 'x', file }, post(s, d, side, len));
    }
    if (s.joints) {
      // Shorten only the span. The curvature, ramps, seats and clearance stay full size.
      const slice = { ...d, a: (s.width + 9) / d.r };
      const file = localize('halka-test.stl');
      files[file] = stl({ type: 'base', file }, joinedRing(s, slice, false, []));
      if (d.sections > 1) {
        const pin = { type: 'pin', orient: 'y', file: localize('pim-test.stl') };
        files[pin.file] = stl(pin, build(s, pin));
      }
    }
    return files;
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
  function stl(part, geo, box = bounds(geo)) {
    const { lo, hi } = box,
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
      if (part.type === 'post' && part.side === 1) {
        // Rotate the outer half 180° so its recesses also face up.
        pos[i] = part.orient === 'x' ? y : hi[0] - v[i];
        pos[i + 1] = part.orient === 'x' ? x : y;
        pos[i + 2] = hi[2] - v[i + 2];
      } else if (part.orient === 'y' || (part.type === 'charm' && part.kind !== 'balloon')) {
        pos[i] = x;
        pos[i + 1] = y;
        pos[i + 2] = z;
      } else if (part.orient === 'x') {
        pos[i] = y;
        pos[i + 1] = hi[0] - v[i];
        pos[i + 2] = z;
      } else if (part.flip) {
        // Print the top ring upside down so both post seats open upwards.
        pos[i] = x;
        pos[i + 1] = z;
        pos[i + 2] = hi[1] - v[i + 1];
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
  function calibration() {
    // Triangulate in whole steps so collinear corners cannot produce sliver
    // triangles that flip when converted to the STL's Float32 coordinates.
    const profile = [[0, 0], [100, 0]];
    for (let i = 10; i > 0; i--) {
      profile.push([i * 10, i], [(i - 1) * 10, i]);
    }
    const sample = solid(profile, [], 20);
    for (let i = 2; i < sample.v.length; i += 3) sample.v[i] *= 0.4;
    return stl({ file: 'Luma-calibration.stl' }, sample);
  }
  return { dims, postEdge, charmKinds, parts, build, bounds, printSize, stl, pad, samples, calibration,
    wallThickness, panelGrid, cropGrid, panelSTL };
}
const Model = createModel(translate);
