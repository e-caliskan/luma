const Studio = (() => {
  const $ = (id) => document.getElementById(id),
    T = THREE,
    el = $('view');
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: false });
  } catch (e) {
    const fallback = document.createElement('p');
    fallback.className = 'fallback';
    el.append(fallback);
    const update = () => fallback.textContent = translate('3B görünüm için WebGL gerekiyor. Tarayıcının donanım hızlandırmasını açıp sayfayı yeniden yükle. STL indirmeye devam edebilirsin.');
    update();
    return { update, updateLabels: update, light: true, select() {}, angle() {}, focusCharm() {} };
  }
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(15, 1, 0.5, 10000),
    root = new T.Group();
  scene.add(root);
  const levels = {
    fast: { texture: 224, segments: 24, pixelRatio: 1, anisotropy: 1 },
    balanced: { texture: 480, segments: 56, pixelRatio: 1.5, anisotropy: 2 },
    high: { texture: 864, segments: 128, pixelRatio: 2, anisotropy: 4 },
  };
  el.append(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextrestored', () => requestAnimationFrame(rebuild));
  const sun = new T.DirectionalLight(0xfff5eb, 2.25),
    fill = new T.DirectionalLight(0xfff8f4, 0.64);
  const ambient = new T.HemisphereLight(0xfffaf4, 0xffeadf, 1.29);
  const rim = new T.DirectionalLight(0xffedd3, 1.5),
    bulb = new T.PointLight(0xffc269, 1);
  sun.position.set(-420, 500, 415);
  fill.position.set(500, 110, 300);
  rim.position.set(-100, 260, -400);
  scene.add(sun, ambient, rim, fill, bulb);
  let state,
    items = [],
    light = true,
    exploded = false,
    single = '',
    rotate = false,
    yaw = 0.174,
    pitch = -0.117,
    zoom = 1,
    dim = false;
  let extent = 0,
    center = 0,
    width = 0,
    height = 0,
    distance = 0,
    parts = [];
  const texCache = new Map(),
    imageKeys = new WeakMap(),
    pick = new T.Raycaster();
  let imageSerial = 0;
  const color = (v) => new T.Color(v);
  const metal = (c, shine = 24) =>
    new T.MeshPhongMaterial({ color: c, shininess: shine, specular: 0x18140f });
  function reset() {
    const materials = new Set(),
      geos = new Set();
    root.traverse((m) => {
      if (m.isMesh) {
        geos.add(m.geometry);
        materials.add(m.material);
      }
    });
    root.clear();
    geos.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }
  function mesh(group, geo, mat, x, y, z) {
    const item = new T.Mesh(geo, mat);
    item.position.set(x, y, z);
    group.add(item);
    return item;
  }
  function cylinder(group, y, z, t, b, h, c, x = 0) {
    return mesh(group, new T.CylinderGeometry(t, b, h, 64), metal(c), x, y, z);
  }
  function buffer(geo, smooth = false) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(geo.v, 3));
    g.setIndex(new T.BufferAttribute(geo.f, 1));
    if (geo.uv) g.setAttribute('uv', new T.BufferAttribute(geo.uv, 2));
    // Lithophane panels use an unlit material with a baked texture.
    if (smooth) return g;
    // Smooth adjacent facets, retaining sharp cap and slot edges.
    const out = g.toNonIndexed();
    out.computeVertexNormals();
    const normal = out.attributes.normal,
      vs = normal.array,
      groups = new Map();
    for (let i = 0; i < geo.f.length; i++) {
      const k = geo.f[i];
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(i * 3);
    }
    const src = vs.slice();
    for (const list of groups.values())
      for (const i of list) {
        let x = 0,
          y = 0,
          z = 0;
        for (const j of list)
          if (src[i] * src[j] + src[i + 1] * src[j + 1] + src[i + 2] * src[j + 2] > 0.58) {
            x += src[j];
            y += src[j + 1];
            z += src[j + 2];
          }
        const l = Math.hypot(x, y, z) || 1;
        vs[i] = x / l;
        vs[i + 1] = y / l;
        vs[i + 2] = z / l;
      }
    g.dispose();
    return out;
  }
  function tex(s, i, used) {
    const p = Art.options(s, i);
    const img = Art.images.get(p.src);
    if (img && !imageKeys.has(img)) imageKeys.set(img, ++imageSerial);
    const key = JSON.stringify([
      { ...p, src: imageKeys.get(img) },
      s.panels[i] || p.theme !== 'sky' ? 0 : i % 3,
      p.wrap ? i : 0,
      light,
      s.count,
      s.diameter,
      s.height,
      s.width,
      s.depth,
      s.frame,
      s.thin,
      s.thick,
      s.preview,
    ]);
    used.add(key);
    if (!texCache.has(key)) {
      const level = levels[s.preview];
      const t = new T.CanvasTexture(Art.texture(s, i, light, level.texture, level.texture));
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = level.anisotropy;
      texCache.set(key, t);
    }
    return texCache.get(key);
  }
  function attachShade(group, s, d) {
    const y = d.top + s.ring;
    cylinder(group, y + 600, 0, 1.68, 1.68, 1200, '#e6d5b9');
    cylinder(group, y + 20, 0, 5, 6.5, 15, '#ead6ad');
    cylinder(group, y + 13, 0, 7, 8, 3, '#bc9660');
    cylinder(group, y + 7, 0, 9, d.hub - 2, 11, '#e6cfaa');
    cylinder(group, y + 2, 0, d.hub, d.hub + 1, 4, '#f2dfb9');
    cylinder(group, d.top - 4, 0, s.bore * 0.5 + 4, s.bore * 0.5 + 1, 8, '#cfb088');
    cylinder(group, d.top - 10, 0, s.bore * 0.5, s.bore * 0.44, 6, '#c19c69');
    mesh(
      group,
      new T.SphereGeometry(1, 40, 25),
      light ? new T.MeshBasicMaterial({ color: 0xfffae6 }) : metal('#f0ede6'),
      0,
      d.top - 34,
      0,
    ).scale.set(23, 28, 23);
  }
  function rebuild() {
    if (!state) return;
    const s = state,
      d = Model.dims(s),
      used = new Set();
    const level = levels[s.preview];
    const ratio = Math.min(devicePixelRatio, level.pixelRatio);
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    reset();
    items = [];
    parts = Model.parts(s);
    if (!parts.some((p) => p.key === single)) single = '';
    const H = d.top + s.ring,
      B = d.bottom - s.ring;
    let low = B;
    const offset = exploded && !single ? s.diameter * 0.23 : 0;
    const tones = s.colors;
    for (const part of parts) {
      if (single && part.key !== single) continue;
      const { type, id, angle, kind } = part,
        group = new T.Group();
      group.rotation.y = angle;
      const rad = offset * { panel: 1, post: 1.35, hub: 0, base: 0.55, top: 0.55, charm: 0.8 }[type];
      const dy =
        offset *
        {
          panel: 0,
          post: (part.level - (d.sections - 1) / 2) * 0.18,
          hub: 1.48,
          base: -0.86,
          top: 0.92,
          charm: -1.2,
        }[type];
      group.position.set(rad * Math.sin(angle), part.y + dy, rad * Math.cos(angle));
      let data, mat, geo;
      if (type === 'panel') {
        // A smooth curved shell needs only its top and bottom rows.
        // Export always constructs a separate full-resolution height field.
        const w = level.segments + 1;
        const grid =
          s.preview === 'high'
            ? Art.map(s, id - 1, w, 113, true)
            : { width: w, height: 2, data: new Uint8Array(8 * w) };
        data = Model.build(s, part, grid);
        mat = new T.MeshBasicMaterial({ map: tex(s, id - 1, used), side: T.DoubleSide });
        geo = buffer(data, true);
      } else {
        data = Model.build(s, part);
        geo = buffer(data);
        if (type === 'post') {
          mat = metal(tones[part.column]);
          const cols = [],
            attr = geo.attributes.position;
          for (let k = 0; k < attr.count; k++) {
            const t = attr.getY(k),
              q = part.len * 0.5 - Math.abs(t);
            const occlusion = (1 - 0.24 * Math.exp(-q / 6)) * (1 + 0.09 * Math.cos((t / part.len) * Math.PI));
            cols.push(occlusion, occlusion, occlusion);
          }
          geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
          mat.vertexColors = true;
        } else if (type === 'charm') {
          if (kind === 'balloon') {
            const pal = [
                color(tones[(id === 3 ? 0 : id + 2) % tones.length]),
                color('#ffedcf'),
                color('#c58d59'),
                color('#96633e'),
              ],
              cols = [];
            for (let k = 0; k < data.f.length; k += 3) {
              const c = pal[data.color[data.f[k]]];
              for (let j = 0; j < 3; j++) cols.push(c.r, c.g, c.b);
            }
            geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
            mat = metal('#ffffff');
            mat.vertexColors = true;
          } else mat = metal({ cloud: '#fff7e8', star: '#ffbf4a', heart: '#eb8a79' }[kind], 38);
        } else {
          mat = metal(s.ringColor);
          // Contact shading where the rails meet the rings and spokes.
          const cols = [],
            attr = geo.attributes.position;
          for (let k = 0; k < attr.count; k++) {
            const x = attr.getX(k),
              z = attr.getZ(k),
              y = attr.getY(k);
            const q = Math.atan2(x, z) + angle;
            const near = (Math.abs(Math.cos((q * s.count) / 2)) * 2 * d.r) / s.count;
            const edge = type === 'top' ? y + s.ring / 2 : s.ring / 2 - y;
            const occlusion =
              1 - (single || exploded ? 0 : 0.25) * Math.exp(-Math.max(0, near - s.width / 2) / 8 - edge / 5);
            cols.push(occlusion, occlusion, occlusion);
          }
          geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
          mat.vertexColors = true;
        }
      }
      const item = mesh(group, geo, mat, 0, 0, type === 'charm' ? d.r : 0);
      if (type === 'charm') {
        if (kind !== 'balloon' && !single && s.charm !== 'custom')
          item.rotation.y = -0.83 * (angle - Math.PI * Math.round(angle / Math.PI));
        low = Math.min(low, part.y - part.h / 2);
        if (!exploded && !single) {
          const len =
            part.length +
            (kind === 'balloon' ? 0 : part.h * (kind === 'star' ? 0.18 : kind === 'cloud' ? 0.24 : 0.385));
          cylinder(group, part.length + part.h / 2 - len / 2, d.r, 0.55, 0.55, len, '#b99159');
          cylinder(group, part.h / 2 + part.length - 1.35, d.r, 1.75, 1.65, 2.7, '#bd934e');
          if (kind !== 'balloon')
            mesh(
              group,
              new T.TorusGeometry(2.4, 0.6, 9, 24),
              metal('#bf8e50'),
              0,
              part.h / 2 - 0.9,
              d.r,
            ).rotation.y = Math.PI / 2;
        }
      }
      item.userData.key = part.key;
      items.push(item);
      if (single) {
        item.geometry.center();
        item.position.set(0, 0, 0);
        group.position.set(0, 0, 0);
        group.rotation.y = 0;
        const bounds = Model.bounds(data);
        width = Math.max(bounds.size[0], bounds.size[2], bounds.size[1] * 0.48);
        height = Math.max(bounds.size[1], bounds.size[2] * 0.88, width * 0.7);
      }
      root.add(group);
    }
    for (const [k, t] of texCache)
      if (!used.has(k)) {
        t.dispose();
        texCache.delete(k);
      }
    if (!exploded && !single) attachShade(root, s, d);
    center = single ? 0 : (H + low) / 2 + (exploded ? -0.06 : 0.032) * (H - low);
    if (!single) {
      width = s.diameter + offset * 2.7;
      height = H - low + offset * 2.9;
    }
    bulb.position.y = d.top - 20;
    bulb.intensity = light && !single ? d.R * d.R * 1.38 : 0;
    $('floor').hidden = !!single || exploded;
    $('single').hidden = !single && !exploded;
    $('getPart').hidden = !single;
    $('showAll').hidden = !single;
    $('ruler').disabled = !!single || exploded;
    $('separated').setAttribute('aria-pressed', exploded || !!single);
    $('assembled').setAttribute('aria-pressed', !exploded && !single);
    fit();
    updateLabels();
  }
  function updateLabels() {
    $('partSelect').innerHTML =
      '<option value="">' + translate('Tüm parçalar') + ' (' +
      parts.length +
      ')</option>' +
      parts.map((p) => '<option value="' + p.key + '">' + p.name + '</option>').join('');
    $('partSelect').value = single;
    render();
  }
  function fit() {
    const W = el.clientWidth,
      H = el.clientHeight;
    if (!W || !H) return;
    if (
      renderer.domElement.width !== Math.floor(W * renderer.getPixelRatio()) ||
      renderer.domElement.height !== Math.floor(H * renderer.getPixelRatio())
    )
      renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    const phone = W < 640;
    const occupancy = single ? 0.61 : exploded ? 0.63 : phone ? 0.61 : 0.677;
    extent = Math.max(
      height / occupancy,
      width / ((phone ? 0.78 : 0.72) * camera.aspect),
      width * 0.82 + height * 0.67,
    );
    distance = extent / (2 * Math.tan((camera.fov * Math.PI) / 360));
    $('floor').style.width = Math.min(85, (100 * width) / (extent * camera.aspect)) + '%';
  }
  function drawAxis() {
    const c = $('axis').getContext('2d');
    c.clearRect(0, 0, 180, 180);
    const axes = [
      ['X', '#dc786f', 1, 0, 0],
      ['Y', '#67a487', 0, 1, 0],
      ['Z', '#679dc4', 0, 0, 1],
    ];
    const rot = camera.quaternion.clone().invert();
    c.font = 'bold 24px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const list = axes
      .map(([label, col, x, y, z]) => ({ label, col, v: new T.Vector3(x, y, z).applyQuaternion(rot) }))
      .sort((a, b) => a.v.z - b.v.z);
    for (let { label, col, v } of list) {
      let a = Math.atan2(-v.y, v.x),
        r = 52;
      if (v.z > 0.9 && Math.abs(v.y) < 0.35 && Math.abs(v.x) < 0.3) a = 2.32;
      const x = 90 + r * Math.cos(a),
        y = 90 + r * Math.sin(a);
      c.strokeStyle = c.fillStyle = col;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(90, 90);
      c.lineTo(x, y);
      c.stroke();
      c.fillText(label, 90 + (r + 19) * Math.cos(a), 90 + (r + 19) * Math.sin(a));
    }
    c.fillStyle = '#8d919a';
    c.beginPath();
    c.arc(90, 90, 6, 0, 7);
    c.fill();
  }
  function render() {
    if (!state) return;
    const dist = distance / zoom;
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * dist,
      center + Math.sin(pitch) * dist,
      Math.cos(yaw) * Math.cos(pitch) * dist,
    );
    camera.lookAt(0, center, 0);
    if (!single)
      for (const item of items) {
        if (!item.userData.key.startsWith('charm-')) continue;
        const depth = Math.cos(yaw - item.parent.rotation.y);
        item.material.color
          .copy((item.userData.tint ||= item.material.color.clone()))
          .multiplyScalar(0.81 + 0.19 * depth);
      }
    if (!renderer.getContext().isContextLost()) {
      try {
        renderer.render(scene, camera);
      } catch (e) {
        if (!renderer.getContext().isContextLost()) throw e;
      }
    }
    drawAxis();
    $('zoom').textContent = Math.round(zoom * 100) + '%';
    const m = $('measures');
    m.hidden = !dim || exploded || !!single;
    if (!m.hidden) {
      m.innerHTML =
        '<span>Ø ' +
        state.diameter +
        ' mm</span><span>Panel ' +
        state.height +
        ' mm</span><span>' + translate('Gövde') + ' ' +
        (state.height + state.gap + 2 * state.ring) +
        ' mm</span>';
    }
  }
  function stop() {
    rotate = false;
    $('spin').setAttribute('aria-pressed', false);
  }
  let pendingRender = 0;
  function queueRender() {
    if (!pendingRender)
      pendingRender = requestAnimationFrame(() => {
        pendingRender = 0;
        render();
      });
  }
  function setZoom(z) {
    zoom = Math.max(0.48, Math.min(3.2, z));
    queueRender();
  }
  function select(key, explode = true) {
    stop();
    single = key;
    exploded = explode;
    zoom = 1;
    yaw = single ? -0.32 : 0.174;
    pitch = single || exploded ? 0.4 : -0.117;
    rebuild();
  }
  const pointers = new Map();
  let last = 0,
    start;
  function pinch() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  el.onpointerdown = (e) => {
    stop();
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    if (pointers.size === 2) {
      last = pinch();
      start = null;
    } else start = e;
  };
  el.onpointermove = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.set(e.pointerId, e);
    if (pointers.size === 2) {
      const d = pinch();
      if (last) setZoom((zoom * d) / last);
      last = d;
      return;
    }
    yaw -= (e.x - p.x) * 0.008;
    pitch = Math.max(-1.5, Math.min(1.5, pitch + (e.y - p.y) * 0.007));
    queueRender();
  };
  el.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    if (exploded && !single && start && Math.hypot(e.x - start.x, e.y - start.y) < 5) {
      const r = el.getBoundingClientRect();
      pick.setFromCamera(
        { x: (2 * (e.x - r.left)) / r.width - 1, y: 1 - (2 * (e.y - r.top)) / r.height },
        camera,
      );
      const hit = pick.intersectObjects(items, false)[0];
      if (hit) select(hit.object.userData.key);
    }
  };
  el.onpointercancel = (e) => pointers.delete(e.pointerId);
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      setZoom(zoom * Math.exp(-e.deltaY * 0.0012));
    },
    { passive: false },
  );
  $('plus').onclick = () => setZoom(zoom + 0.1);
  $('minus').onclick = () => setZoom(zoom - 0.1);
  $('zoom').onclick = () => setZoom(1);
  $('fit').onclick = () => select(single, exploded);
  $('light').onclick = () => {
    light = !light;
    $('light').setAttribute('aria-pressed', light);
    $('studio').classList.toggle('off', !light);
    rebuild();
  };
  $('ruler').onclick = () => {
    dim = !dim;
    $('ruler').setAttribute('aria-pressed', dim);
    render();
  };
  $('spin').onclick = () => {
    if (rotate) {
      stop();
      return;
    }
    rotate = true;
    $('spin').setAttribute('aria-pressed', true);
    let prev = performance.now();
    function tick(t) {
      if (!rotate) return;
      yaw += 0.00035 * (t - prev);
      prev = t;
      render();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };
  $('assembled').onclick = () => select('', false);
  $('separated').onclick = $('showAll').onclick = () => select('');
  $('partSelect').onchange = (e) => select(e.target.value);
  $('getPart').onclick = () => Downloads.one(single);
  $('fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await $('studio').requestFullscreen();
    } catch {
      $('studio').classList.toggle('full');
    }
  };
  document.addEventListener('fullscreenchange', () => {
    $('fullscreen').innerHTML =
      '<i data-lucide="' + (document.fullscreenElement ? 'minimize' : 'maximize') + '"></i>';
    lucide.createIcons();
  });
  new ResizeObserver(() => {
    if (state) {
      fit();
      render();
    }
  }).observe(el);
  return {
    updateLabels() {
      parts = Model.parts(state);
      updateLabels();
    },
    update(s, focusPanel) {
      state = s;
      if (Number.isInteger(focusPanel)) {
        stop();
        single = '';
        exploded = false;
        zoom = 1;
        pitch = -0.117;
        yaw = (2 * Math.PI * focusPanel) / s.count;
      }
      rebuild();
    },
    select,
    focusCharm(i) {
      const part = parts.find((p) => p.key === 'charm-' + (i + 1));
      if (!part) return;
      stop();
      if (single || exploded) select('', false);
      zoom = 1;
      yaw = part.angle;
      pitch = -0.2;
      render();
    },
    get light() {
      return light;
    },
    angle(i) {
      select('', false);
      yaw = (2 * Math.PI * i) / state.count;
      render();
    },
  };
})();
