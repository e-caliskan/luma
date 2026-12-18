// The cube shares the preview camera's rotation, independent of its projection and zoom.
function createViewCube(container, stop, orbit, snap) {
  const svg = container.querySelector('svg');
  const menu = container.querySelector('select');
  const vector = (x, y, z) => new THREE.Vector3(x, y, z);
  const directions = {
    front: vector(0, 0, 1), back: vector(0, 0, -1),
    right: vector(1, 0, 0), left: vector(-1, 0, 0),
    top: vector(0, 1, 0), bottom: vector(0, -1, 0),
    iso: vector(1, 1, 1).normalize(),
  };
  const regions = new Map();
  const size = 35, inset = 0.7;
  function element(tag) {
    const node = document.createElementNS(svg.namespaceURI, tag);
    svg.append(node);
    return node;
  }
  function add(normal, points, face) {
    const polygon = element('polygon');
    polygon.setAttribute('class', face ? 'face' : points.length === 4 ? 'edge' : 'corner');
    const label = face ? element('text') : null;
    regions.set(polygon, { normal, points, face, label });
  }

  // Each bevel joins two faces. Three bevels meet at a triangular corner.
  const signs = [-1, 1];
  for (const [name, n] of Object.entries(directions)) {
    if (name === 'iso') continue;
    const right = vector(n.z || Math.abs(n.y), 0, -n.x);
    const down = right.clone().cross(n);
    const point = (u, v) => n.clone().addScaledVector(right, u * inset).addScaledVector(down, v * inset);
    add(n, [point(-1, -1), point(1, -1), point(1, 1), point(-1, 1)], name);
  }
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3, k = (i + 2) % 3;
    for (const a of signs) for (const b of signs) {
      const n = vector(0, 0, 0).setComponent(j, a).setComponent(k, b);
      const point = (s, axis) => n.clone().multiplyScalar(inset)
        .setComponent(i, s * inset).setComponent(axis, n.getComponent(axis));
      add(n, [point(-1, j), point(1, j), point(1, k), point(-1, k)]);
    }
  }
  for (const x of signs) for (const y of signs) for (const z of signs) {
    const n = vector(x, y, z);
    add(n, [0, 1, 2].map(i => n.clone().multiplyScalar(inset).setComponent(i, n.getComponent(i))));
  }

  let press;
  svg.onpointerdown = e => {
    if (e.button !== 0 || press || !regions.has(e.target)) return;
    stop();
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, normal: regions.get(e.target).normal };
    svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove = e => {
    if (press?.id !== e.pointerId) return;
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    if (press.normal && Math.hypot(dx, dy) < 4) return;
    press.normal = null;
    press.x = e.clientX;
    press.y = e.clientY;
    orbit(dx, dy);
  };
  svg.onpointerup = e => {
    if (press?.id !== e.pointerId) return;
    if (press.normal) snap(press.normal);
    press = null;
  };
  svg.onpointercancel = svg.onlostpointercapture = () => { press = null; };
  menu.onchange = () => snap(directions[menu.value]);
  container.hidden = false;

  const inverse = new THREE.Quaternion(), previous = new THREE.Quaternion();
  let language;
  return function draw(rotation) {
    if (language === I18n.lang && previous.equals(rotation)) return;
    previous.copy(rotation);
    language = I18n.lang;
    inverse.copy(rotation).invert();
    const forward = vector(0, 0, 1).applyQuaternion(rotation);
    menu.value = Object.keys(directions).find(key => directions[key].dot(forward) > 0.999999) || '';
    for (const [polygon, { normal, points, face, label }] of regions) {
      const depth = normal.dot(forward);
      polygon.style.display = depth > 0.0001 ? '' : 'none';
      if (label) label.style.display = depth > 0.26 ? '' : 'none';
      if (depth <= 0.0001) continue;
      const p = points.map(v => v.clone().applyQuaternion(inverse));
      polygon.setAttribute('points', p.map(v => `${v.x * size},${-v.y * size}`).join(' '));
      if (!label) continue;
      polygon.classList.toggle('aligned', face === menu.value);
      const title = menu.querySelector(`option[value="${face}"]`).textContent;
      label.textContent = title.toLocaleUpperCase(language);
      const u = p[1].clone().sub(p[0]).divideScalar(2 * inset);
      const v = p[3].clone().sub(p[0]).divideScalar(2 * inset);
      const center = normal.clone().applyQuaternion(inverse);
      label.setAttribute('transform',
        `matrix(${u.x} ${-u.y} ${v.x} ${-v.y} ${center.x * size} ${-center.y * size})`);
    }
  };
}
