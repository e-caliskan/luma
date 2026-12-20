function createPartPanel(isVisible, setVisible, inspect, onResize) {
  const panel = document.getElementById('visibility'),
    toggle = document.getElementById('visibilityToggle'),
    body = document.getElementById('visibilityBody'),
    list = document.getElementById('partGroups'),
    count = document.getElementById('visibleCount'),
    show = document.getElementById('showAll'),
    hide = document.getElementById('hideAll');
  const groups = {
    panel: ['Paneller', 'GalleryHorizontalEnd'],
    post: ['Çıtalar', 'Columns3'],
    pin: ['Pimler', 'Unplug'],
    top: ['Üst halka', 'CircleChevronUp'],
    hub: ['Duy yuvası', 'CircleDot'],
    lamp: ['Lamba ve duy', 'LampCeiling'],
    base: ['Alt halka', 'CircleChevronDown'],
    charm: ['Süsler', 'Sparkles'],
  };
  const open = new Set();
  let parts = [], rows = [], signature, compact;
  function expand(value) {
    toggle.setAttribute('aria-expanded', value);
    body.hidden = !value;
  }
  toggle.onclick = () => {
    expand(body.hidden);
    onResize();
  };
  show.onclick = () => setVisible(parts, true, true);
  hide.onclick = () => setVisible(parts, false, true);
  panel.hidden = false;

  function addRow(container, members, title, symbol, children) {
    const row = document.createElement('div'),
      label = document.createElement('button'),
      eye = document.createElement('button'),
      amount = document.createElement('span');
    row.className = 'visibility-row';
    label.className = 'visibility-label';
    eye.className = 'visibility-eye';
    const previewOnly = members[0].previewOnly;
    if (children) {
      const type = members[0].type;
      children.className = 'visibility-members';
      children.id = 'members-' + type;
      children.hidden = !open.has(type);
      label.setAttribute('aria-controls', children.id);
      label.setAttribute('aria-expanded', !children.hidden);
      label.append(lucide.createElement(lucide.ChevronRight));
      label.onclick = () => {
        children.hidden = !children.hidden;
        label.setAttribute('aria-expanded', !children.hidden);
        if (children.hidden) open.delete(type);
        else open.add(type);
      };
    } else if (previewOnly) {
      label.title = translate('Duy, ampul ve kablo yalnızca önizlemede görünür.');
      label.onclick = () => eye.click();
    } else {
      label.title = translate('İncele · {0}', title);
      label.setAttribute('aria-label', label.title);
      label.onclick = () => {
        if (compact) expand(false);
        inspect(members[0].key);
      };
    }
    if (symbol) label.append(lucide.createElement(lucide[symbol]));
    label.append(title, amount);
    if (!children && !previewOnly) label.append(lucide.createElement(lucide.ScanSearch));
    eye.onclick = () => setVisible(members, !members.every(isVisible));
    row.append(label, eye);
    container.append(row);
    rows.push({ row, members, title, eye, amount, group: !!children });
  }
  function sync() {
    const printable = parts.filter(p => !p.previewOnly);
    count.textContent = printable.filter(isVisible).length + ' / ' + printable.length;
    show.disabled = parts.every(isVisible);
    hide.disabled = !parts.some(isVisible);
    for (const { row, members, title, eye, amount, group } of rows) {
      const n = members.filter(isVisible).length;
      if (group) amount.textContent = n === members.length ? n : n + '/' + members.length;
      const status = !n ? 'off' : n === members.length ? 'on' : 'mixed';
      if (row.dataset.visibility === status) continue;
      row.dataset.visibility = status;
      const full = status === 'on';
      const action = group
        ? (full ? '{0} grubunu gizle' : '{0} grubunu göster')
        : (full ? 'Gizle · {0}' : 'Göster · {0}');
      eye.title = translate(action, title);
      eye.setAttribute('aria-label', eye.title);
      eye.replaceChildren(lucide.createElement(n ? lucide.Eye : lucide.EyeOff));
    }
  }
  return {
    sync,
    resize(width, height) {
      const small = width < 860 || height < 465;
      if (compact !== small) expand(!small);
      compact = small;
      return body.hidden || width < 600 ? 0 : width - panel.offsetLeft + 18;
    },
    update(next) {
      // Preserve expanded rows, scroll and keyboard focus during geometry changes.
      const id = JSON.stringify([I18n.lang, ...next.map(p => [p.key, p.name])]);
      if (id !== signature) {
        signature = id;
        parts = next;
        rows = [];
        list.replaceChildren();
        for (const [type, [name, symbol]] of Object.entries(groups)) {
          const members = parts.filter(p => p.type === type);
          if (!members.length) continue;
          const children = members.length > 1 ? document.createElement('div') : null;
          addRow(list, members, translate(name), symbol, children);
          if (children) {
            list.append(children);
            for (const part of members) addRow(children, [part], part.name);
          }
        }
      }
      sync();
    },
  };
}

const Studio = (() => {
  const $ = (id) => document.getElementById(id),
    T = THREE,
    el = $('view');
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: false });
  } catch (e) {
    $('litho').hidden = true;
    document.querySelector('.lighting .line').hidden = true;
    const fallback = document.createElement('p');
    fallback.className = 'fallback';
    el.append(fallback);
    const update = () => fallback.textContent = translate('3B görünüm için WebGL gerekiyor. Tarayıcının donanım hızlandırmasını açıp sayfayı yeniden yükle. STL indirmeye devam edebilirsin.');
    update();
    return { update, updateLabels: update, light: true, select() {}, resetView() {}, angle() {}, focusCharm() {} };
  }
  const scene = new T.Scene(),
    perspective = new T.PerspectiveCamera(15, 1, 0.5, 10000),
    orthographic = new T.OrthographicCamera(-1, 1, 1, -1, perspective.near, perspective.far),
    root = new T.Group(),
    fixture = new T.Group();
  let camera = perspective;
  scene.add(root);
  const levels = {
    fast: { texture: 224, segments: 24, pixelRatio: 1, anisotropy: 1, assembly: 96, inspection: 192 },
    balanced: { texture: 480, segments: 56, pixelRatio: 1.5, anisotropy: 2, assembly: 192, inspection: 480 },
    high: { texture: 864, segments: 128, pixelRatio: 2, anisotropy: 4, assembly: 360, inspection: Infinity },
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
    simulate = false,
    exploded = false,
    single = '',
    rotate = false,
    yaw = 0.174,
    pitch = -0.117,
    zoom = 1,
    panX = 0,
    panY = 0,
    panelShift = 0,
    rulerShift = 0,
    dim = false;
  let extent = 0,
    center = 0,
    width = 0,
    height = 0,
    distance = 0,
    parts = [];
  const panelCache = new Map(),
    imageKeys = new WeakMap(),
    pick = new T.Raycaster();
  const optics = {
    power: { value: 0 },
    opacityScale: { value: 1 },
    lossTable: { value: Tones.curve(null) },
    tint: { value: new T.Color() },
  };
  const slicer = createSliceControls(enabled => {
    stop();
    resetFraming();
    yaw = enabled ? -0.22 : 0;
    pitch = enabled ? 0.36 : 0;
    rebuild();
  }, queueRender, frameLayers);
  function frameLayers(isolated) {
    stop();
    resetFraming();
    yaw = isolated ? 0 : -0.22;
    pitch = isolated ? Math.PI / 2 : 0.36;
    fit();
    queueRender();
  }
  const simulationActive = () => !slicer.active && simulate && (!single || single.startsWith('panel-'));
  const globeHeight = d => d.top - 34;
  let globe;
  // Visibility belongs to the preview only. Inspection temporarily overrides it.
  const lamp = { key: 'lamp', type: 'lamp', previewOnly: true };
  const hidden = new Set();
  const isVisible = ({ key }) => single ? single === key : !hidden.has(key);
  const panel = createPartPanel(isVisible, setVisible, key => select(key, exploded), () => {
    fit();
    queueRender();
  });
  function applyVisibility() {
    for (const item of items) item.parent.visible = isVisible(item.userData);
    fixture.visible = isVisible(lamp);
    $('floor').hidden = !!single || exploded || !parts.some(isVisible);
  }
  function setVisible(members, value, all = false) {
    if (single) {
      hidden.clear();
      for (const part of parts) if (part.key !== single) hidden.add(part.key);
      hidden.add(lamp.key);
    }
    for (const { key } of all ? [...parts, lamp] : members) {
      if (value) hidden.delete(key);
      else hidden.add(key);
    }
    if (single) return select('', exploded);
    applyVisibility();
    panel.sync();
    queueRender();
  }
  let imageSerial = 0;
  const color = (v) => new T.Color(v);
  const metal = (c, shine = 24) =>
    new T.MeshPhongMaterial({ color: c, shininess: shine, specular: 0x18140f });
  function reset() {
    const materials = new Set(),
      geos = new Set();
    root.traverse((m) => {
      if (m.isMesh) {
        if (!m.geometry.userData.lithophane) geos.add(m.geometry);
        materials.add(m.material);
      }
    });
    root.clear();
    fixture.clear();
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
    // The lightweight design view uses a texture on the curved shell.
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
  function panelResource(s, part, d, used, simulated, sourceY) {
    const i = part.id - 1, level = levels[s.preview];
    const limit = single ? level.inspection : level.assembly;
    const p = Art.options(s, i);
    const img = Art.images.get(p.src);
    if (img && !imageKeys.has(img)) imageKeys.set(img, ++imageSerial);
    const key = JSON.stringify([
      { ...p, src: imageKeys.get(img) },
      s.panels[i] || p.theme !== 'sky' ? 0 : i % 3,
      p.wrap ? i : 0,
      simulated ? ['solid', limit, s.quality, sourceY] : light,
      s.filament?.readings, s.filament?.reference,
      s.count,
      d.r, d.arc, d.groove,
      s.height,
      s.width,
      s.depth,
      s.frame,
      s.thin,
      s.thick,
      s.preview,
    ]);
    used.add(key);
    if (!panelCache.has(key)) {
      if (simulated) {
        // Use the actual STL builder. In high-quality inspection the resolution
        // and source image match export exactly, with no preview downsampling.
        const w = Math.min(limit, Math.ceil(d.arc / s.quality) + 1);
        const h = Math.min(limit, Math.ceil(s.height / s.quality) + 1);
        const grid = Art.map(s, i, w, h, limit !== Infinity);
        const mesh = Model.build(s, part, grid);
        panelCache.set(key, Lithophane.geometry(mesh, w, h, sourceY));
      } else {
        const t = new T.CanvasTexture(Art.texture(s, i, light, level.texture, level.texture));
        t.colorSpace = T.SRGBColorSpace;
        t.anisotropy = level.anisotropy;
        panelCache.set(key, t);
      }
    }
    return panelCache.get(key);
  }
  function attachLamp(group, s, d, sourceY) {
    const y = d.top + s.ring;
    cylinder(group, y + 600, 0, 1.68, 1.68, 1200, '#e6d5b9');
    cylinder(group, y + 20, 0, 5, 6.5, 15, '#ead6ad');
    cylinder(group, y + 13, 0, 7, 8, 3, '#bc9660');
    cylinder(group, y + 7, 0, 9, d.hub - 2, 11, '#e6cfaa');
    cylinder(group, y + 2, 0, d.hub, d.hub + 1, 4, '#f2dfb9');
    cylinder(group, d.top - 4, 0, s.bore * 0.5 + 4, s.bore * 0.5 + 1, 8, '#cfb088');
    cylinder(group, d.top - 10, 0, s.bore * 0.5, s.bore * 0.44, 6, '#c19c69');
    globe = mesh(
      group,
      new T.SphereGeometry(1, 40, 25),
      metal('#f0ede6'),
      0,
      sourceY,
      0,
    );
    globe.scale.set(23, 28, 23);
  }
  function updateLighting() {
    const active = simulationActive(), lit = active && light;
    const d = Model.dims(state);
    const brightness = +$('lithoPower').value / 100;
    const colors = { warm: 0xffdeac, neutral: 0xfff7eb, cool: 0xd8e9ff };
    optics.tint.value.setHex(colors[$('lithoTint').value]);
    optics.power.value = lit ? 8 * brightness : 0;
    optics.opacityScale.value = +$('lithoDensity').value / 100;
    optics.lossTable.value = Tones.curve(state.filament);
    $('studio').classList.toggle('backlit', lit);
    $('studio').classList.toggle('off', !light);
    $('light').setAttribute('aria-pressed', light);
    $('litho').disabled = !!single && !single.startsWith('panel-');
    $('litho').setAttribute('aria-pressed', active);
    $('lithoSettings').hidden = !active;
    const photoIndex = active && single ? Number(single.slice(6)) - 1 : -1;
    const photo = photoIndex >= 0 && Art.options(state, photoIndex);
    $('profileSummary').hidden = !state.filament;
    $('profileSummary').textContent = state.filament?.name || '';
    $('photoCorrection').hidden = photo?.theme !== 'photo';
    if (!$('photoCorrection').hidden) {
      $('directGamma').value = photo.gamma;
      $('directSmooth').value = photo.smoothing;
      refreshSliders();
    }
    if (!active) showOptions(false);
    const room = lit ? 0.22 : 1;
    sun.intensity = 2.25 * room;
    ambient.intensity = 1.29 * room;
    fill.intensity = 0.64 * room;
    rim.intensity = 1.5 * room;
    bulb.position.y = active ? globeHeight(d) : d.top - 20;
    bulb.intensity = light && !single ? d.R * d.R * 1.38 * (active ? brightness : 1) : 0;
    if (lit) bulb.color.copy(optics.tint.value);
    else bulb.color.setHex(0xffc269);
    if (globe) {
      globe.material.color.setHex(light ? 0 : 0xf0ede6);
      globe.material.emissive.setHex(light ? 0xfffae6 : 0);
      if (lit) globe.material.emissive.copy(optics.tint.value);
    }
  }
  function rebuild() {
    if (!state) return;
    const s = state,
      d = Model.dims(s),
      used = new Set();
    const level = levels[s.preview];
    setResolution(false);
    reset();
    globe = null;
    items = [];
    parts = Model.parts(s);
    const keys = new Set(parts.map(p => p.key));
    for (const key of hidden) if (key !== lamp.key && !keys.has(key)) hidden.delete(key);
    if (!keys.has(single)) single = '';
    slicer.update(s, single);
    const simulated = simulationActive();
    const sourceY = globeHeight(d);
    const panelSourceY = single || exploded ? 0 : sourceY;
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
      const rad = offset * { panel: 1, post: part.side < 0 ? 1.1 : 1.6, pin: 1.86, hub: 0, base: 0.55, top: 0.55, charm: 0.8 }[type];
      const dy =
        offset *
        {
          panel: 0,
          post: (part.level - (d.sections - 1) / 2) * 0.18,
          pin: (part.level - d.sections / 2) * 0.18,
          hub: 1.48,
          base: -0.86,
          top: 0.92,
          charm: -1.2,
        }[type];
      group.position.set(rad * Math.sin(angle), part.y + dy, rad * Math.cos(angle));
      let data, mat, geo, sliced;
      if (type === 'panel' && slicer.active) {
        sliced = Slices.model(s, part);
        ({ geo, mat } = sliced);
        slicer.attach(sliced);
      } else if (type === 'panel' && simulated) {
        geo = panelResource(s, part, d, used, true, panelSourceY);
        mat = Lithophane.material(panelSourceY, optics);
      } else if (type === 'panel') {
        // A smooth curved shell needs only its top and bottom rows.
        // Export always constructs a separate full-resolution height field.
        const w = level.segments + 1;
        const grid =
          s.preview === 'high'
            ? Art.map(s, id - 1, w, 113, true)
            : { width: w, height: 2, data: new Uint8Array(8 * w) };
        data = Model.build(s, part, grid);
        const map = panelResource(s, part, d, used, false);
        mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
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
        } else if (type === 'pin') {
          mat = metal(tones[part.column]);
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
      if (sliced) item.add(sliced.detail);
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
        // Preserve local coordinates for ray distances and cached geometry.
        if (!geo.boundingBox) geo.computeBoundingBox();
        geo.boundingBox.getCenter(item.position).negate();
        group.position.set(0, 0, 0);
        group.rotation.y = 0;
        const size = geo.boundingBox.getSize(new T.Vector3());
        width = Math.max(size.x, size.z, size.y * 0.48);
        height = Math.max(size.y, size.z * 0.88, width * 0.7);
      }
      root.add(group);
    }
    for (const [k, t] of panelCache)
      if (!used.has(k)) {
        t.dispose();
        panelCache.delete(k);
      }
    if (!exploded && !single) {
      attachLamp(fixture, s, d, sourceY);
      root.add(fixture);
    }
    center = single ? 0 : (H + low) / 2 + (exploded ? -0.06 : 0.032) * (H - low);
    if (!single) {
      width = s.diameter + offset * (s.joints && d.sections > 1 ? 3.72 : 3.2);
      height = H - low + offset * 2.9;
    }
    updateLighting();
    applyVisibility();
    $('single').hidden = !single;
    $('separated').setAttribute('aria-pressed', exploded || !!single);
    $('assembled').setAttribute('aria-pressed', !exploded && !single);
    updateLabels();
  }
  function updateLabels() {
    slicer.labels();
    panel.update(fixture.parent ? [...parts, lamp] : parts);
    $('partSelect').innerHTML =
      '<option value="">' + translate('Tüm parçalar') + ' (' +
      parts.length +
      ')</option>' +
      parts.map((p) => '<option value="' + p.key + '">' + p.name + '</option>').join('');
    $('partSelect').value = single;
    $('getPair').hidden = !parts.some(p => p.key === single && p.type === 'post');
    updateMeasures();
    fit();
    render();
  }
  function updateMeasures() {
    const ruler = $('ruler'), measures = $('measures');
    ruler.disabled = exploded && !single;
    measures.hidden = !dim || ruler.disabled;
    ruler.setAttribute('aria-pressed', !measures.hidden);
    if (measures.hidden) return;

    // Use the STL orientation even when the part is rotated or sliced in the preview.
    const labels = single
      ? Downloads.printSize(single).map((size, i) =>
          'XYZ'[i] + ' ' + (+size.toFixed(1)).toLocaleString(I18n.lang) + ' mm')
      : [
          'Ø ' + state.diameter + ' mm',
          'Panel ' + state.height + ' mm',
          translate('Gövde') + ' ' + (state.height + state.gap + 2 * state.ring) + ' mm',
        ];
    measures.replaceChildren(...labels.map(label => {
      const span = document.createElement('span');
      span.textContent = label;
      return span;
    }));
  }
  function applyPan(W, H) {
    // Shift the projection so rotation stays centered on the model and picking follows it.
    const x = panX * W - panelShift, y = panY * H - rulerShift;
    camera.setViewOffset(W, H, -x, -y, W, H);
    $('floor').style.translate = `${x}px ${y}px`;
  }
  function panBy(dx, dy) {
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    panX += dx / W;
    panY += dy / H;
    applyPan(W, H);
    queueRender();
  }
  function fit() {
    const W = el.clientWidth,
      H = el.clientHeight;
    if (!W || !H) return;
    const reserved = slicer.active ? Math.min(145, W * 0.28) : panel.resize(W, H);
    slicer.resize();
    if (
      renderer.domElement.width !== Math.floor(W * renderer.getPixelRatio()) ||
      renderer.domElement.height !== Math.floor(H * renderer.getPixelRatio())
    )
      renderer.setSize(W, H, false);
    const phone = W < 640;
    const reserveTools = single && (simulationActive() || slicer.active || single.startsWith('post'));
    const inspection = reserveTools ? Math.max(0.36, Math.min(0.61, 1 - 204 / H)) : 0.61;
    let occupancy = single ? inspection : exploded ? 0.63 : phone ? 0.61 : 0.677;
    rulerShift = 0;
    if (single && dim) {
      // Lift the model just enough to clear the readout before reducing its scale.
      const bottom = H - $('measures').offsetTop + 10;
      const top = $('projection').parentElement.getBoundingClientRect().bottom - el.getBoundingClientRect().top + 8;
      occupancy = Math.min(occupancy, Math.max(0.25, (H - top - bottom) / H));
      rulerShift = Math.max(0, bottom - H * (1 - occupancy) / 2);
    }
    const available = Math.min(W * (phone ? 0.78 : 0.72), (W - reserved) * 0.9);
    extent = Math.max(
      height / occupancy,
      width * H / available,
      width * 0.82 + height * 0.67,
    );
    let span = width;
    if (slicer.isolated) {
      const size = items[0].geometry.boundingBox.getSize(new T.Vector3());
      span = size.x;
      extent = Math.max(size.z / occupancy, span * H / available);
    }
    // Use the existing margin first, then shift only enough to clear the panel.
    panelShift = Math.max(0, reserved - (W - span * H / extent) / 2);
    // Match both projections at the orbit center, including after a resize.
    const aspect = W / H;
    distance = extent / (2 * Math.tan((perspective.fov * Math.PI) / 360));
    orthographic.top = extent / 2;
    orthographic.bottom = -orthographic.top;
    orthographic.right = orthographic.top * aspect;
    orthographic.left = -orthographic.right;
    applyPan(W, H);
    $('floor').style.width = Math.min(85, (100 * width) / (extent * aspect)) + '%';
  }
  let snapFrame = 0;
  function orbit(dx, dy) {
    yaw -= dx * 0.008;
    pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pitch + dy * 0.007));
    queueRender();
  }
  function snapTo(direction) {
    stop();
    const { x, y, z } = direction;
    const fromYaw = yaw, fromPitch = pitch;
    const targetYaw = x || z ? Math.atan2(x, z) : 0;
    const delta = targetYaw - fromYaw;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const tilt = Math.atan2(y, Math.hypot(x, z)) - fromPitch;
    const startTime = performance.now();
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260;
    function step(now) {
      const t = duration ? Math.min(1, Math.max(0, (now - startTime) / duration)) : 1;
      const eased = t * t * (3 - 2 * t);
      yaw = fromYaw + turn * eased;
      pitch = fromPitch + tilt * eased;
      render();
      snapFrame = t < 1 ? requestAnimationFrame(step) : 0;
    }
    step(startTime);
  }
  const drawCube = createViewCube($('viewCube'), stop, orbit, snapTo);
  // Only lower the drawing-buffer resolution after several slow frames in motion.
  // Keep the original relief map and restore full detail as soon as motion stops.
  let reduced = false, slowFrames = 0, lastMotion = 0;
  function setResolution(moving) {
    reduced = moving;
    const ratio = moving ? 0.7 : Math.min(devicePixelRatio, levels[state.preview].pixelRatio);
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    slowFrames = lastMotion = 0;
  }
  function finishMotion() {
    slowFrames = lastMotion = 0;
    if (reduced) {
      setResolution(false);
      queueRender();
    }
  }
  function render() {
    if (!state) return;
    $('lithoProbe').hidden = true;
    if (slicer.active) slicer.render();
    if ((simulationActive() || slicer.active) && !reduced && (rotate || pointers.size)) {
      const now = performance.now(), elapsed = now - lastMotion;
      slowFrames = lastMotion && elapsed > 35 && elapsed < 300 ? slowFrames + 1 : 0;
      lastMotion = now;
      if (slowFrames >= 3) setResolution(true);
    }
    if (camera === orthographic && camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    const dist = camera === perspective ? distance / zoom : distance;
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * dist,
      (slicer.active ? slicer.center : center) + Math.sin(pitch) * dist,
      Math.cos(yaw) * Math.cos(pitch) * dist,
    );
    // Explicit rotation keeps the top and bottom views stable at exactly ±90°.
    camera.rotation.set(-pitch, yaw, 0, 'YXZ');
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
    drawCube(camera.quaternion);
    $('zoom').textContent = Math.round(zoom * 100) + '%';
  }
  function stop() {
    cancelAnimationFrame(snapFrame);
    snapFrame = 0;
    rotate = false;
    finishMotion();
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
    zoom = Math.max(0.48, Math.min(slicer.active ? 12 : 3.2, z));
    queueRender();
  }
  function resetFraming() {
    zoom = 1;
    panX = panY = 0;
  }
  function select(key, explode = true) {
    stop();
    single = key;
    exploded = explode;
    resetFraming();
    yaw = single ? -0.32 : 0.174;
    // Present the mating face of either post half to the camera.
    const post = parts.find(p => p.key === single && p.type === 'post');
    if (post) yaw = (post.side > 0 ? Math.PI : 0) - 0.58;
    pitch = state?.joints && /^(top|base|hub)-/.test(single)
      ? (single.startsWith('top-') ? -1 : 1) * 1.05
      : single || exploded ? 0.4 : -0.117;
    if (single && simulationActive()) yaw = pitch = 0;
    rebuild();
  }
  const pointers = new Map();
  let dragPan = false, start;
  function pinch() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  const dragTools = [$('pan'), $('move')];
  let dragTool = null;
  for (const tool of dragTools) {
    tool.onclick = () => {
      dragTool = dragTool === tool ? null : tool;
      for (const button of dragTools) button.setAttribute('aria-pressed', button === dragTool);
      el.classList.toggle('move', dragTool === $('move'));
    };
  }
  el.oncontextmenu = (e) => e.preventDefault();
  el.onpointerdown = (e) => {
    if (e.button > 2 || pointers.size >= 2) return;
    $('lithoProbe').hidden = true;
    if (e.button !== 0) e.preventDefault();
    stop();
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    const shortcut = e.button !== 0 || e.shiftKey;
    dragPan = pointers.size === 2 || shortcut || dragTool === $('move');
    start = pointers.size === 1 && !shortcut && dragTool !== $('pan') ? e : null;
  };
  el.onpointermove = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.x - p.x, dy = e.y - p.y;
    if (pointers.size === 2) {
      const previous = pinch();
      pointers.set(e.pointerId, e);
      // Each finger contributes half of the midpoint's motion.
      panBy(dx / 2, dy / 2);
      if (previous) setZoom((zoom * pinch()) / previous);
      return;
    }
    pointers.set(e.pointerId, e);
    if (start && Math.hypot(e.x - start.x, e.y - start.y) >= 5) start = null;
    if (dragPan) return panBy(dx, dy);
    orbit(dx, dy);
  };
  function probePanel(hit, x, y) {
    const { position, optical } = hit.object.geometry.attributes;
    const indices = [hit.face.a, hit.face.b, hit.face.c];
    if (indices.some(i => !optical.getW(i))) return; // inner wall or edge
    const point = hit.object.worldToLocal(hit.point.clone());
    const corners = indices.map(i => new T.Vector3().fromBufferAttribute(position, i));
    const weights = T.Triangle.getBarycoord(point, ...corners, new T.Vector3());
    if (!weights) return;
    const wall = new T.Vector4(0, 0, 0, 0);
    indices.forEach((i, k) => wall.addScaledVector(
      new T.Vector4().fromBufferAttribute(optical, i), weights.getComponent(k)));
    // Report the central ray used by the shader, before exposure or light tint.
    const transmission = Math.exp(-optics.opacityScale.value * Tones.loss(optics.lossTable.value, wall.y));
    const mm = v => v.toLocaleString(I18n.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const probe = $('lithoProbe');
    probe.textContent = [
      translate('Duvar {0} mm', mm(wall.w)),
      translate('Işık yolu {0} mm', mm(wall.y)),
      translate('Geçirgenlik ≈ {0}', transmission.toLocaleString(I18n.lang,
        { style: 'percent', maximumSignificantDigits: 3 })),
    ].join('\n');
    probe.hidden = false;
    const left = x + 16 + probe.offsetWidth > el.clientWidth - 10 ? x - 16 - probe.offsetWidth : x + 16;
    const top = Math.max(8, Math.min(el.clientHeight - probe.offsetHeight - 8, y - probe.offsetHeight / 2));
    probe.style.left = left + 'px';
    probe.style.top = top + 'px';
    probe.style.setProperty('--dot-x', x - left - 1 + 'px');
    probe.style.setProperty('--dot-y', y - top - 1 + 'px');
  }
  el.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (!pointers.size) finishMotion();
    const measure = single && simulationActive();
    if ((measure || (exploded && !single)) && start && Math.hypot(e.x - start.x, e.y - start.y) < 5) {
      const r = el.getBoundingClientRect();
      pick.setFromCamera(
        { x: (2 * (e.x - r.left)) / r.width - 1, y: 1 - (2 * (e.y - r.top)) / r.height },
        camera,
      );
      const hit = pick.intersectObjects(items.filter(item => item.parent.visible), false)[0];
      if (hit && measure) probePanel(hit, e.x - r.left, e.y - r.top);
      else if (hit) select(hit.object.userData.key);
    }
  };
  el.onpointercancel = el.onlostpointercapture = (e) => {
    if (pointers.delete(e.pointerId) && !pointers.size) finishMotion();
  };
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
  $('fit').onclick = () => slicer.active ? frameLayers(slicer.isolated) : select(single, exploded);
  const projection = $('projection');
  projection.value = 'perspective';
  projection.onchange = () => {
    camera = projection.value === 'orthographic' ? orthographic : perspective;
    fit();
    render();
  };
  const options = $('lithoOptions');
  function showOptions(open) {
    options.hidden = !open;
    $('lithoSettings').setAttribute('aria-expanded', open);
  }
  $('lithoSettings').onclick = () => showOptions(options.hidden);
  $('lithoClose').onclick = () => {
    showOptions(false);
    $('lithoSettings').focus();
  };
  document.addEventListener('pointerdown', e => {
    if (!options.hidden && !e.target.closest('.lighting')) showOptions(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !options.hidden) {
      $('lithoClose').click();
      e.stopPropagation();
    }
  }, true);
  function refreshSliders() {
    for (const input of options.querySelectorAll('input')) {
      input.style.setProperty('--pct', (100 * (input.value - input.min)) / (input.max - input.min) + '%');
      input.labels[0].querySelector('output').value = input.dataset.tone === 'gamma'
        ? Number(input.value).toLocaleString(I18n.lang, { minimumFractionDigits: 2 }) : input.value + '%';
    }
  }
  refreshSliders();
  options.oninput = e => {
    refreshSliders();
    if (e?.target.dataset.tone) return;
    light = true;
    updateLighting();
    queueRender();
  };
  $('lithoReset').onclick = () => {
    for (const input of options.querySelectorAll('input:not([data-tone])')) input.value = input.defaultValue;
    $('lithoTint').selectedIndex = 0;
    options.oninput();
  };
  $('litho').onclick = () => {
    simulate = !simulate;
    if (simulate) {
      light = true;
      if (single) yaw = pitch = 0;
    }
    rebuild();
  };
  $('light').onclick = () => {
    light = !light;
    if (!simulationActive()) return rebuild();
    updateLighting();
    queueRender();
  };
  $('ruler').onclick = () => {
    dim = !dim;
    updateMeasures();
    if (single) {
      fit();
      render();
    }
  };
  $('spin').onclick = () => {
    if (rotate) {
      stop();
      return;
    }
    stop();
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
  $('separated').onclick = () => select('');
  $('exitInspection').onclick = () => select('', exploded);
  $('partSelect').onchange = (e) => {
    if (!e.target.value) hidden.clear();
    select(e.target.value, exploded);
  };
  $('getPart').onclick = () => Downloads.one(single);
  $('getPair').onclick = () => Downloads.postPair(single);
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
    get photoIndex() {
      return single.startsWith('panel-') ? Number(single.slice(6)) - 1 : -1;
    },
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
        resetFraming();
        pitch = -0.117;
        yaw = (2 * Math.PI * focusPanel) / s.count;
      }
      rebuild();
    },
    select,
    resetView(explode = false) {
      hidden.clear();
      select('', explode);
    },
    focusCharm(i) {
      const part = parts.find((p) => p.key === 'charm-' + (i + 1));
      if (!part) return;
      stop();
      if (hidden.delete(part.key) && !single && !exploded) {
        applyVisibility();
        panel.sync();
      }
      if (single || exploded) select('', false);
      resetFraming();
      fit();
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
