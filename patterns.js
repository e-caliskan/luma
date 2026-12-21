/* Canvas artwork is the height map source for the STL as well as the preview. */
const Art = (() => {
  const images = new Map();
  const themes = { sky: 'Gökyüzü', forest: 'Orman', space: 'Uzay', plain: 'Düz', photo: 'Fotoğraf' };
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function motif(ctx, theme, id, thumb = false) {
    const g = ctx;
    const ink = thumb ? '#795337' : '#60391f',
      honey = thumb ? '#ffc572' : '#bd7935',
      cream = '#fff9e9';
    g.lineJoin = 'round';
    g.lineCap = 'round';
    function draw(fill, stroke = ink, w = 1.45) {
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = w;
        g.stroke();
      }
    }
    function shape(path, fill, stroke = ink, w) {
      const p = new Path2D(path);
      if (fill) {
        g.fillStyle = fill;
        g.fill(p);
      }
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = w || 1.45;
        g.stroke(p);
      }
    }
    function dot(x, y, r, c = ink, ry = r) {
      g.beginPath();
      g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
      draw(c, null);
    }
    function at(x, y, k, fn, rot = 0) {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.scale(k, k);
      fn();
      g.restore();
    }
    function star(x, y, r = 8, angle = 0) {
      at(
        x,
        y,
        1,
        () => {
          g.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = (i * Math.PI) / 5,
              l = r * (i % 2 ? 0.53 : 1);
            g.lineTo(l * Math.sin(a), -l * Math.cos(a));
          }
          g.closePath();
          draw(honey, ink, r > 10 ? 1.55 : 1);
        },
        angle,
      );
    }
    function sparkle(x, y, r) {
      at(x, y, r / 6, () => shape('M0 -7 Q1 -1 5 0 Q1 1 0 7 Q-1 1 -5 0 Q-1 -1 0 -7Z', ink, null));
    }
    function smile() {
      shape('M-14 -2 Q-11 3 -7 -2 M7 -2 Q11 3 14 -2 M-3 4 Q0 8 3 4', null, '#432815', 1.8);
      dot(-13, 4, 4, '#e09258', 2.6);
      dot(13, 4, 4, '#e09258', 2.6);
    }
    function cloud(x, y, k, face = false, fill = cream) {
      at(x, y, k, () => {
        shape(
          'M-25 12 C-44 11 -42 -10 -27 -10 C-24 -19 -14 -20 -9 -17 C0 -34 23 -27 24 -9 C40 -9 45 11 28 13 Q22 16 16 13 Q9 19 -1 14 Q-12 19 -18 13 Q-22 14 -25 12Z',
          fill,
          ink,
          1.62 / k,
        );
        if (face) at(1, -2, 0.9, smile);
        else shape('M-29 6 Q-25 9 -22 8 M-18 8 L-17 8', null, '#bb8e62', 1 / k);
      });
    }
    function moon(x, y, k) {
      at(
        x,
        y,
        k,
        () => {
          shape(
            'M12 -43 C-28 -47 -54 -8 -36 26 C-18 59 31 55 46 20 Q48 15 43 16 C-2 28 -20 -20 13 -39 Q17 -42 12 -43Z',
            thumb ? '#ffd07d' : '#e4ac57',
            ink,
            2,
          );
          shape(
            'M-34 -10 Q-28 -2 -21 -11 M-30 -7 l-2 4 M-26 -8 l1 4 M-17 8 Q-12 14 -8 6',
            null,
            '#502e17',
            2,
          );
          dot(-25, 6, 6, '#cc7342', 4);
          shape('M-38 12 Q-35 24 -26 31 M-22 34 L-20 35', null, '#fff2bb', 2.1);
          for (const [x, y, r] of [
            [-17, -29, 2.6],
            [-25, -24, 1.45],
            [7, 36, 2.2],
            [14, 32, 1.4],
            [-12, 25, 1.5],
          ])
            dot(x, y, r, '#b87632');
        },
        -0.11,
      );
    }
    function balloon(x, y, k) {
      at(
        x,
        y,
        k,
        () => {
          shape('M-14 24 L-9 43 L9 43 L14 24 M0 26 V43', null, ink, 1.7);
          shape('M-12 41 H12 L9 56 Q0 59 -9 56Z', honey);
          shape(
            'M-12 45 H12 M-12 26 C-22 9 -41 -1 -36 -26 C-29 -62 29 -62 36 -26 C41 -1 22 9 12 26Z',
            '#f2c780',
            ink,
            1.8,
          );
          shape('M-10 26 C-20 -3 -38 -29 -12 -48 Q0 -52 12 -48 C38 -29 20 -3 10 26Z', cream);
          shape('M-4 26 C-14 -9 -9 -49 0 -50 C9 -49 14 -9 4 26Z', '#e6a262');
          shape('M-36 -9 Q-25 7 -12 -4 Q0 10 12 -4 Q25 7 36 -9 M-13 26 H13 V30 H-13Z', null, ink, 1.7);
          dot(-12, -3, 2.4);
          dot(12, -3, 2.4);
        },
        0.11,
      );
    }
    function scenery() {
      shape(
        'M-2 179 Q16 150 37 154 Q52 130 80 150 Q103 135 118 154 Q138 140 152 148 Q179 117 202 143 L202 208 H-2Z',
        '#e4c693',
        '#a67a43',
        1.5,
      );
      shape(
        'M-5 145 C6 139 23 146 25 158 Q47 145 60 169 Q72 166 82 176 Q100 162 110 175 Q125 166 134 170 Q145 150 163 159 Q177 149 182 154 Q186 141 204 137 V210 H-5Z',
        '#f8e1b8',
        ink,
        1.4,
      );
      shape(
        'M-7 158 Q11 156 22 177 Q41 169 53 189 Q70 177 84 194 Q107 182 120 192 Q139 166 158 178 Q166 161 179 169 Q188 150 204 149 V210 H-7Z',
        cream,
        '#946034',
        1.4,
      );
    }
    function specks() {
      for (const [x, y] of [
        [24, 31],
        [18, 98],
        [43, 63],
        [78, 26],
        [117, 46],
        [178, 120],
        [161, 86],
        [122, 124],
        [54, 119],
        [88, 143],
        [28, 132],
        [155, 36],
        [142, 26],
        [178, 70],
        [123, 148],
        [67, 88],
        [55, 37],
        [135, 97],
        [105, 18],
        [30, 80],
      ])
        dot(x, y, 1.25, '#956132');
      for (const [x, y, r] of [
        [36, 46, 4],
        [78, 45, 5],
        [160, 108, 5],
        [43, 104, 6],
        [175, 52, 4],
        [63, 146, 4],
        [104, 135, 4],
        [146, 57, 4],
      ])
        sparkle(x, y, r);
    }
    if (theme === 'sky') {
      specks();
      if (id % 3 === 0) {
        if (!thumb) {
          shape('M54 0 V31 M147 0 V38 M171 0 V20', null, '#916235', 1.15);
          star(54, 39, 9, 0.12);
          star(147, 44, 8, -0.2);
          star(171, 26, 5, 0.15);
        }
        moon(93, 84, thumb ? 1.48 : 1.08);
        star(120, 70, 14, -0.14);
        star(146, 91, 7, 0.2);
        star(56, 133, 6, 0.14);
        cloud(28, 82, 0.59);
        cloud(153, 133, 0.94, true);
        cloud(49, 158, 0.76);
      } else if (id % 3 === 1) {
        cloud(38, 54, 0.72, true);
        cloud(170, 88, 0.74);
        balloon(103, 88, 1.12);
        star(44, 104, 13, -0.2);
        star(153, 31, 10, 0.17);
        star(151, 132, 8);
      } else {
        cloud(89, 59, 1.25, true);
        cloud(36, 129, 0.76);
        cloud(172, 97, 0.64);
        star(115, 119, 32, 0.18);
        at(114, 118, 0.83, smile, 0.14);
        star(37, 89, 10);
        star(149, 43, 13);
        star(68, 107, 7, 0.11);
      }
      scenery();
    } else if (theme === 'forest') {
      dot(132, 58, 24, thumb ? '#f6b975' : '#c39147');
      cloud(48, 49, 0.61);
      shape('M0 132 L62 53 L136 137 L174 90 L215 149 L208 210 H-5Z', thumb ? '#bdd3bf' : '#d3b377');
      shape('M37 85 L62 53 L91 86 L70 77 L64 87 L55 76Z', cream);
      shape('M0 148 Q78 110 200 148 V211 H0Z', cream);
      for (const [x, y, k] of [
        [26, 145, 0.74],
        [67, 164, 1.03],
        [157, 152, 1.1],
        [128, 166, 0.67],
        [182, 161, 0.5],
        [94, 143, 0.43],
      ]) {
        at(x, y, k, () =>
          shape(
            'M-4 0 V-12 H-24 L-12 -32 H-21 L-9 -51 H-16 L0 -82 L16 -51 H9 L21 -32 H12 L24 -12 H4 V0Z',
            thumb ? '#74a18b' : '#9b7744',
            ink,
            1.6 / k,
          ),
        );
      }
      shape('M0 156 Q42 144 100 169 Q159 144 200 160 V205 H0Z', '#f3e1c2');
      for (let i = 0; i < 9; i++) sparkle(21 + ((i * 43) % 155), 20 + ((i * 17) % 34), 3);
    } else if (theme === 'space') {
      specks();
      at(
        98,
        98,
        thumb ? 1.23 : 1,
        () => {
          dot(0, 0, 45, thumb ? '#dda281' : '#db9f65');
          shape(
            'M-42 -15 Q0 -5 42 -15 M-44 -4 Q0 5 44 -4 M-40 22 Q0 33 40 22 M-45 -8 C-104 12 -57 19 0 19 C57 19 104 12 45 -8 L45 0 Q93 9 0 9 Q-93 9 -45 0Z',
            cream,
            ink,
            1.9,
          );
          dot(20, -28, 4, cream);
          dot(10, -25, 2, cream);
        },
        -0.41,
      );
      star(49, 43, 13);
      star(158, 122, 10);
      star(69, 158, 8);
      dot(149, 39, 11, honey);
      dot(154, 37, 4, cream);
      cloud(161, 174, 0.7);
    }
  }
  function options(s, index) {
    return s.panels[index] || s.pattern;
  }
  const reduced = new WeakMap();
  function sourceImage(p, w, h, preview) {
    const img = images.get(p.src);
    if (!preview || p.wrap || Math.max(w, h) * p.zoom > 720 || Math.max(img.width, img.height) <= 880)
      return img;
    if (!reduced.has(img)) {
      const scale = 880 / Math.max(img.width, img.height);
      const small = canvas(
        Math.max(1, Math.round(scale * img.width)),
        Math.max(1, Math.round(scale * img.height)),
      );
      const g = small.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, small.width, small.height);
      reduced.set(img, small);
    }
    return reduced.get(img);
  }
  // Use the same opening as shading() and the STL's depthAt(). The parts of
  // the panel inside the posts and the solid border carry no photo detail.
  function photoLayout(s, p, d, zoom = p.zoom) {
    const img = images.get(p.src);
    const panelW = d.arc - 2 * (d.frame + d.groove);
    const span = p.wrap ? panelW * s.count : panelW;
    const spanH = s.height - 2 * d.frame;
    const turns = p.turns || 0;
    const iw = turns % 2 ? img.height : img.width, ih = turns % 2 ? img.width : img.height;
    const angle = (p.tilt || 0) * Math.PI / 180;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    // Fit projects the photo onto the opening. Fill projects the opening
    // onto the photo axes so even the corners of a tilted crop are covered.
    const extentX = cos * span + Math.abs(sin) * spanH;
    const extentY = cos * spanH + Math.abs(sin) * span;
    const fit = !p.wrap && p.placement === 'contain';
    const scale = zoom * (fit
      ? Math.min(span / (cos * iw + Math.abs(sin) * ih), spanH / (cos * ih + Math.abs(sin) * iw))
      : Math.max(extentX / iw, extentY / ih));
    const width = iw * scale, height = ih * scale;
    const extraX = Math.max(0, width - extentX), extraY = Math.max(0, height - extentY);
    const x = extraX * p.x / 200, y = extraY * p.y / 200;
    return {
      span, spanH, panelW, width, height, extraX, extraY, angle, cos, sin, turns, zoom,
      cx: cos * x - sin * y, cy: sin * x + cos * y,
      boundsW: cos * width + Math.abs(sin) * height,
      boundsH: cos * height + Math.abs(sin) * width,
    };
  }
  // Inverse of the crop centre calculation, shared by dragging and zooming.
  function photoPosition(layout, cx, cy) {
    const { cos, sin, extraX, extraY } = layout;
    const percent = (offset, extra) => extra > 1e-8 ? Math.max(-100, Math.min(100, 200 * offset / extra)) : 0;
    return { x: percent(cos * cx + sin * cy, extraX), y: percent(cos * cy - sin * cx, extraY) };
  }
  function drawPhoto(g, img, p, layout, cx, cy) {
    const { turns, angle, width, height } = layout;
    const w = turns % 2 ? height : width, h = turns % 2 ? width : height;
    g.save();
    g.translate(cx, cy);
    g.rotate(angle);
    g.scale(p.flipX ? -1 : 1, p.flipY ? -1 : 1);
    g.rotate(turns * Math.PI / 2);
    g.drawImage(img, -w / 2, -h / 2, w, h);
    g.restore();
  }
  function map(s, id, w, h, preview = false, start = 0, width = w, row = 0, height = h) {
    const p = options(s, id);
    // Keep the same coordinates and smoothing neighbours across STL strips.
    const margin = p.smoothing ? 20 : 1;
    const left = Math.max(0, start - margin);
    const stride = Math.min(w, start + width + margin) - left;
    const top = Math.max(0, row - margin);
    const rows = Math.min(h, row + height + margin) - top;
    // Clipping vector paths changes antialiasing, even away from the cut.
    // Keep the full drawing surface for regular panels (at most 16 MB).
    // Dense panels only allocate the requested region and its filter halo.
    const full = w * h <= 4000000;
    const c = full ? canvas(w, h) : canvas(stride, rows),
      g = c.getContext('2d', { willReadFrequently: true });
    if (!full && (left || top)) g.translate(-left, -top);
    const d = Model.dims(s);
    g.fillStyle = p.theme === 'plain' ? '#999' : '#fff7e4';
    g.fillRect(0, 0, w, h);
    if (p.theme === 'photo' && images.has(p.src)) {
      const img = sourceImage(p, w, h, preview);
      const crop = photoLayout(s, p, d);
      const offset = p.wrap ? (id - (s.count - 1) / 2) * crop.panelW : 0;
      g.save();
      g.scale(w / d.arc, h / s.height);
      drawPhoto(g, img, p, crop, d.arc / 2 - offset - crop.cx, s.height / 2 - crop.cy);
      g.restore();
    } else if (p.theme !== 'photo') {
      g.save();
      const scale = Math.min(d.arc, s.height);
      g.translate(w * 0.5, h * 0.5);
      g.scale((w * scale) / d.arc / 200, (h * scale) / s.height / 200);
      g.translate(-100, -100);
      motif(g, p.theme, s.panels[id] ? 0 : id);
      g.restore();
    }
    if (p.text) {
      const sz = Math.min(d.arc * 0.135, s.height * 0.105);
      g.save();
      g.scale(w / d.arc, h / s.height);
      g.font = 'bold ' + sz + 'px "' + p.font + '"';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.strokeStyle = '#fff4df';
      g.lineWidth = sz * 0.2;
      g.lineJoin = 'round';
      g.strokeText(p.text, d.arc / 2, s.height * 0.78, d.arc * 0.76);
      g.fillStyle = '#352314';
      g.fillText(p.text, d.arc / 2, s.height * 0.78, d.arc * 0.76);
      g.restore();
    }
    const im = g.getImageData(full ? left : 0, full ? top : 0, stride, rows),
      a = im.data;
    for (let i = 0; i < a.length; i += 4) {
      let v = (a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114 - 128) * p.contrast + 128 + p.brightness;
      if (p.invert) v = 255 - v;
      a[i] = a[i + 1] = a[i + 2] = v;
    }
    // The filter radius is measured in mm, including for a small test region.
    const span = rows === h ? s : { ...s, height: s.height * (rows - 1) / (h - 1) };
    const result = Tones.process(im, span, p, stride === w ? d.arc : d.arc * (stride - 1) / (w - 1));
    if (width === w && height === h) return result;
    const offset = (row - top) * stride + start - left;
    return { width, height, stride, offset, data: result.data, tones: result.tones };
  }
  // Shading terms depend on a column or row only. Cache them across all panels.
  const lightingCache = new Map();
  function shading(d, height, w, h) {
    const key = [d.arc, d.groove, d.frame, height, w, h].join('/');
    if (lightingCache.has(key)) return lightingCache.get(key);
    function axis(n, span, gap, shadow, falloff, base, amp) {
      const dist = new Float32Array(n),
        ao = new Float32Array(n),
        shade = new Float32Array(n),
        edge = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n,
          x = Math.min(u, 1 - u) * span - gap;
        dist[i] = x;
        ao[i] = 1 - shadow * Math.exp(-Math.max(0, x) / falloff);
        shade[i] = base + amp * Math.sin(Math.PI * u);
        edge[i] =
          x < d.frame
            ? 0.79 + 0.19 * Math.sin((Math.PI * (x + 0.5)) / (d.frame + 1))
            : 1 - 0.15 * Math.exp(-(x - d.frame) / 2);
      }
      return { dist, ao, shade, edge };
    }
    const terms = [
      axis(w, d.arc, d.groove, 0.32, 4.8, 0.91, 0.11),
      axis(h, height, 0, 0.21, 3.2, 0.89, 0.13),
    ];
    if (lightingCache.size >= 8) lightingCache.delete(lightingCache.keys().next().value);
    lightingCache.set(key, terms);
    return terms;
  }
  function texture(s, id, light, w = 640, h = 704) {
    const d = Model.dims(s),
      c = canvas(w, h),
      g = c.getContext('2d');
    const im = map(s, id, w, h, true),
      a = im.data;
    const [cols, rows] = shading(d, s.height, w, h);
    // Approximate the light path by the local wall thickness. Use the same
    // absorption curve as the ray-traced preview, even without a profile.
    const table = light && Tones.curve(s.filament);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = 4 * (y * w + x),
          dx = cols.dist[x],
          dy = rows.dist[y];
        const edge = dx < dy ? cols.edge[x] : rows.edge[y],
          frame = Math.min(dx, dy) < d.frame;
        const tone = im.tones ? im.tones[i / 4] : a[i] / 255;
        const shade = cols.shade[x] * rows.shade[y];
        const mm = frame ? s.thick : Model.wallThickness(s, tone);
        let r, g, b;
        if (light && (!frame || s.filament)) {
          const energy = 8 * Math.exp(-Tones.loss(table, mm)) * shade * edge;
          r = 255 * Math.sqrt(1 - Math.exp(-energy));
          g = 255 * Math.sqrt(1 - Math.exp(-0.73 * energy));
          b = 255 * Math.sqrt(1 - Math.exp(-0.41 * energy));
        } else if (frame) {
          const level = edge;
          r = 244 * level;
          g = 219 * level;
          b = 178 * level;
        } else {
          const dark = mm / 4;
          r = (249 - dark * 97) * shade * edge;
          g = (244 - dark * 105) * shade * edge;
          b = (232 - dark * 107) * shade * edge;
        }
        const transmission = cols.ao[x] * rows.ao[y];
        a[i] = r * transmission;
        a[i + 1] = g * transmission;
        a[i + 2] = b * transmission;
      }
    g.putImageData(im.tones ? new ImageData(a, w, h) : im, 0, 0);
    return c;
  }
  function thumbnail(c, theme) {
    const g = c.getContext('2d');
    g.save();
    g.scale(c.width / 200, c.height / 200);
    g.fillStyle = { sky: '#fff0d6', forest: '#e5f1eb', space: '#eeeafb' }[theme];
    g.fillRect(0, 0, 200, 200);
    motif(g, theme, 0, true);
    g.restore();
  }
  return { themes, images, canvas, map, texture, options, thumbnail, photoLayout, photoPosition, drawPhoto };
})();
