// Z in the exported panel corresponds to local Y, measured from the bottom.
// Use integer micrometres so exact multiples don't acquire an extra layer.
const Slices = (() => {
  function plan(height, step) {
    const total = Math.round(height * 1000), pitch = Math.round(step * 1000);
    const count = Math.ceil(total / pitch);
    const z = n => Math.min(total, n * pitch) / 1000;
    return { count, z };
  }

  // Intersect one horizontal plane with the triangle grid from Model.panel.
  // Each cell has a vertical edge and a bottom-left to top-right diagonal.
  // Write four corners per station, ordered around the extruded cross-section.
  function section(v, w, h, y, low, high, out, offset) {
    const start = v[1], end = v[3 * w * (h - 1) + 1];
    const row = Math.max(0, Math.min(h - 2, Math.floor((y - start) * (h - 1) / (end - start))));
    const base = 3 * w * row;
    const t = (y - v[base + 1]) / (v[base + 3 * w + 1] - v[base + 1]);
    for (let j = 0; j < 2 * w - 1; j++) {
      const x = j >> 1, next = j & 1;
      const a = base + 3 * x, b = a + 3 * (w + next);
      const back = 3 * (w * h + x), backNext = back + 3 * next;
      for (let axis = 0; axis <= 2; axis += 2) {
        const front = v[a + axis] * (1 - t) + v[b + axis] * t;
        const inner = v[back + axis] * (1 - t) + v[backNext + axis] * t;
        out[offset + axis] = out[offset + 3 + axis] = front;
        out[offset + 6 + axis] = out[offset + 9 + axis] = inner;
      }
      out[offset + 1] = out[offset + 10] = low;
      out[offset + 4] = out[offset + 7] = high;
      offset += 12;
    }
    return offset;
  }

  function strips(width, capacity) {
    const stations = 2 * width - 1, stride = stations * 4;
    const positions = new THREE.BufferAttribute(new Float32Array(capacity * stride * 3), 3);
    positions.setUsage(THREE.DynamicDrawUsage);
    const perLayer = (stations - 1) * 24 + 12;
    const indices = new Uint32Array(capacity * perLayer);
    let cursor = 0;
    function quad(a, b, c, d) {
      indices[cursor++] = a; indices[cursor++] = b; indices[cursor++] = c;
      indices[cursor++] = a; indices[cursor++] = c; indices[cursor++] = d;
    }
    for (let n = 0; n < capacity; n++) {
      const first = n * stride, last = first + stride - 4;
      quad(first, first + 1, first + 2, first + 3);
      for (let j = first; j < last; j += 4) {
        for (let k = 0; k < 4; k++) {
          const a = j + k, b = j + ((k + 1) % 4);
          quad(a, a + 4, b + 4, b);
        }
      }
      quad(last, last + 3, last + 2, last + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', positions);
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    return { geo, positions, perLayer };
  }

  function material(uniforms, body) {
    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms,
      extensions: { derivatives: true },
      vertexShader: `
        varying vec3 eye;
        varying float level;
        uniform float base;
        void main() {
          level = position.y + base;
          vec4 p = modelViewMatrix * vec4(position,1.);
          eye = p.xyz;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `
        varying vec3 eye;
        varying float level;
        uniform float bottom, layerStart, stepMM;
        void main() {
          vec3 n = normalize(cross(dFdx(eye), dFdy(eye)));
          float layers = level / stepMM;
          float pixel = fwidth(layers);
          ${body ? 'if (level < bottom || level > layerStart) discard;' : ''}
          float seam = abs(fract(layers + 0.5) - 0.5);
          float groove = smoothstep(0., 0.003, pixel) * (1. - smoothstep(0., 0.16, seam))
            * (1. - smoothstep(0.25, 1., pixel));
          float diffuse = max(0., dot(n, normalize(vec3(-0.45, 0.72, 0.64))));
          vec3 filament = level >= layerStart - 0.0001
            ? vec3(1.0, 0.62, 0.115) : vec3(0.94, 0.275, 0.056);
          vec3 color = filament * (0.27 + 0.79 * diffuse) * (1. - 0.45 * groove);
          gl_FragColor = vec4(color, 1.);
          #include <colorspace_fragment>
        }`,
    });
  }

  function model(s, part) {
    const d = Model.dims(s);
    const w = Math.ceil(d.arc / s.quality) + 1, h = Math.ceil(s.height / s.quality) + 1;
    const { v, f } = Model.build(s, part, Art.map(s, part.id - 1, w, h));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
    geo.setIndex(new THREE.BufferAttribute(f, 1));
    const base = s.height / 2;
    const uniforms = { base: { value: base }, bottom: { value: 0 }, layerStart: { value: 0 }, stepMM: { value: 0.12 } };
    const capacity = Math.max(3, Math.min(96, Math.floor(24000 / w)));
    const { geo: layers, positions, perLayer } = strips(w, capacity);
    const detail = new THREE.Mesh(layers, material(uniforms, false));
    detail.frustumCulled = false;

    function draw(first, last, step, z) {
      const bottom = z(first - 1), active = z(last - 1);
      uniforms.bottom.value = bottom;
      uniforms.layerStart.value = active;
      uniforms.stepMM.value = step;
      let written = 0, length = 0;
      function add(low, high) {
        length = section(v, w, h, (low + high) / 2 - base, low - base, high - base, positions.array, length);
        written++;
      }
      // Bound GPU memory independently of layer count. Narrow ranges have an
      // explicit solid per layer. For wide ranges keep the exact active slice
      // and cap the clipped STL body at both ends instead of allocating thousands.
      const dense = last - first + 1 > capacity;
      geo.setDrawRange(0, dense ? f.length : 0);
      if (dense) {
        add(bottom, bottom);
        add(active, active);
        add(active, z(last));
      } else {
        for (let i = first; i <= last; i++) add(z(i - 1), z(i));
      }
      layers.setDrawRange(0, written * perLayer);
      positions.clearUpdateRanges();
      positions.addUpdateRange(0, length);
      positions.needsUpdate = true;
    }
    return { geo, mat: material(uniforms, true), detail, draw };
  }
  return { plan, section, model };
})();

function createSliceControls(rebuild, queueRender, frameLayers) {
  const $ = id => document.getElementById(id);
  const toggle = $('sliceToggle'), options = $('sliceOptions'), rail = $('sliceRail');
  const track = $('sliceTrack'), stepInput = $('sliceStep'), one = $('oneSlice');
  const top = $('sliceTop'), bottom = $('sliceBottom');
  let enabled = false, locked = false, height, step = 0.12, plan, first, last, previousFirst = 1;
  let draw, dirty = false, drag;
  const format = n => n.toLocaleString(I18n.lang,
    { minimumFractionDigits: 2, maximumFractionDigits: 3, useGrouping: false });
  const fraction = n => (n - 1) / (plan.count - 1);
  function refresh() {
    if (!enabled) return;
    function label(el, n) {
      el.style.bottom = fraction(n) * 100 + '%';
      el.querySelector('input').value = n;
      const mm = format(plan.z(n)) + ' mm';
      el.querySelector('output').textContent = mm;
      const thumb = el.querySelector('button');
      thumb.setAttribute('aria-valuemin', el === top && !locked ? first : 1);
      thumb.setAttribute('aria-valuemax', el === bottom ? last : plan.count);
      thumb.setAttribute('aria-valuenow', n);
      thumb.setAttribute('aria-valuetext', n + ' / ' + plan.count + ' · ' + mm);
    }
    label(top, last);
    label(bottom, first);
    bottom.hidden = locked;
    one.setAttribute('aria-pressed', locked);
    $('sliceFill').style.bottom = fraction(first) * 100 + '%';
    $('sliceFill').style.top = (1 - fraction(last)) * 100 + '%';
    const gap = (fraction(last) - fraction(first)) * track.clientHeight;
    rail.classList.toggle('close-stops', !locked && gap < 52);
    dirty = true;
    queueRender();
  }
  function adjust(el, n) {
    n = Math.max(1, Math.min(plan.count, Math.round(n)));
    if (locked) first = last = n;
    else if (el === top) last = Math.max(first, n);
    else first = Math.min(last, n);
    refresh();
  }
  function resetRange() {
    locked = false;
    first = 1;
    last = plan.count;
    refresh();
  }
  toggle.onclick = () => {
    enabled = !enabled;
    rebuild(enabled);
  };
  one.onclick = () => {
    if (!locked) previousFirst = first;
    locked = !locked;
    first = locked ? last : Math.min(previousFirst, last);
    frameLayers(locked);
    refresh();
  };
  $('allSlices').onclick = () => {
    resetRange();
    frameLayers(false);
  };

  stepInput.onchange = () => {
    const n = Number(stepInput.value.trim().replace(',', '.'));
    if (!(n >= 0.01 && n <= 1)) {
      toast(translate('Katman yüksekliğini 0,01 ile 1 mm arasında gir.'));
    } else if (enabled) {
      const lo = plan.z((locked ? previousFirst : first) - 1), hi = plan.z(last), full = last === plan.count;
      step = Math.round(n * 1000) / 1000;
      plan = Slices.plan(height, step);
      last = full ? plan.count : Math.min(plan.count, Math.ceil(hi / step - 1e-8));
      previousFirst = Math.floor(lo / step + 1e-8) + 1;
      first = locked ? last : Math.min(last, previousFirst);
      refresh();
    }
    stepInput.value = format(step);
  };
  for (const input of [stepInput, $('topNumber'), $('bottomNumber')]) {
    input.onkeydown = e => {
      if (e.key === 'Enter') input.blur();
      if (e.key === 'Escape') {
        input.value = input === stepInput ? format(step) : input === $('topNumber') ? last : first;
        input.blur();
      }
    };
  }
  for (const el of [top, bottom]) {
    const current = () => el === top ? last : first;
    const input = el.querySelector('input');
    input.onchange = () => adjust(el, /^\d+$/.test(input.value) ? Number(input.value) : current());
    el.onkeydown = e => {
      const delta = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10,
        Home: -plan.count, End: plan.count }[e.key];
      if (delta === undefined || (e.target === input && ['Home', 'End'].includes(e.key))) return;
      e.preventDefault();
      adjust(el, current() + delta);
    };
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const box = track.getBoundingClientRect();
    adjust(drag.el, 1 + (box.bottom - e.clientY + drag.offset) / box.height * (plan.count - 1));
  }
  track.onpointerdown = e => {
    if (e.button !== 0 || e.target.closest('input,output') || drag) return;
    const thumb = e.target.closest('button');
    const box = track.getBoundingClientRect();
    const pos = (box.bottom - e.clientY) / box.height;
    const el = thumb ? thumb.parentElement : locked || pos > (fraction(first) + fraction(last)) / 2 ? top : bottom;
    drag = { el, id: e.pointerId, offset: thumb ? box.height * (fraction(el === top ? last : first) - pos) : 0 };
    el.querySelector('button').focus({ preventScroll: true });
    track.setPointerCapture(e.pointerId);
    move(e);
  };
  track.onpointermove = move;
  track.onlostpointercapture = track.onpointercancel = track.onpointerup = () => { drag = null; };
  rail.addEventListener('wheel', e => {
    e.preventDefault();
    const lower = !locked && e.target.closest('#sliceBottom');
    adjust(lower ? bottom : top, (lower ? first : last) - Math.sign(e.deltaY));
  }, { passive: false });

  return {
    get active() { return enabled; },
    get isolated() { return enabled && locked; },
    get center() { return locked ? (plan.z(last - 1) + plan.z(last) - height) / 2 : 0; },
    update(s, key) {
      const i = key.startsWith('panel-') ? Number(key.slice(6)) - 1 : -1;
      const p = i >= 0 && Art.options(s, i);
      toggle.hidden = !p || p.theme !== 'photo' || !Art.images.has(p.src);
      if (toggle.hidden) enabled = false;
      toggle.setAttribute('aria-pressed', enabled);
      $('studio').classList.toggle('slicing', enabled);
      options.hidden = rail.hidden = !enabled;
      draw = null;
      if (!enabled) {
        plan = null;
        return;
      }
      if (!plan || height !== s.height) {
        height = s.height;
        plan = Slices.plan(height, step);
        resetRange();
      }
    },
    attach(model) { draw = model.draw; },
    labels() {
      stepInput.value = format(step);
      refresh();
    },
    resize() { if (enabled) refresh(); },
    render() {
      if (!dirty || !draw) return;
      draw(first, last, step, plan.z);
      dirty = false;
    },
  };
}
