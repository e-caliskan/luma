// A test print is an export option. It never modifies the project or its history.
let previousTest;
function openPanelTest() {
  const s = state, { arc, r: radius } = Model.dims(s);
  const last = previousTest?.arc === arc && previousTest.height === s.height ? previousTest : null;
  let index = Studio.photoIndex >= 0 ? Studio.photoIndex : Math.min(last?.index ?? lastPanel, s.count - 1);
  const area = last ? { ...last.area } : { width: Math.min(40, arc), height: 40 };
  const mm = value => value.toLocaleString(I18n.lang, { maximumFractionDigits: 2 });
  const dimensions = (w, h) => mm(w) + ' × ' + mm(h) + ' mm';
  const fields = { width: 'Genişlik (yay)', height: 'Yükseklik', x: 'Soldan', y: 'Üstten' };
  const input = key => `<label>${translate(fields[key])}
    <span class="value"><input type="number" step="0.1" inputmode="decimal" data-mm="${key}"
      aria-label="${translate(fields[key])}"><span>mm</span></span></label>`;
  show(
    translate('Panel test baskısı'),
    `<div class="panel-menu">${panelStrip(s, index)}</div>
    <div class="test-layout">
      <div class="panel-overview">
        <div class="panel-title"><h3 id="testName"></h3><span class="hint">${dimensions(arc, s.height)}</span></div>
        <div class="test-stage">
          <div id="testSurface" style="--ratio:${arc / s.height}">
            <div id="testArea" class="crop-box" style="--columns:3">
              ${['nw', 'ne', 'sw', 'se'].map(c => `<b data-corner="${c}"></b>`).join('')}
            </div>
          </div>
        </div>
        <p class="hint">${translate('Kutuyu sürükle, köşelerinden boyutlandır veya istediğin noktaya dokun.')}</p>
      </div>
      <div class="test-settings">
        <div class="panel-title"><h3>${translate('Test parçası')}</h3>
          <button id="testCenter">${icon('crosshair')}${translate('Ortala')}</button>
        </div>
        <div class="seg">${[20, 40, 60].filter(n => n <= arc).map(n =>
          `<button data-side="${n}">${n} × ${n}</button>`).join('')}</div>
        <div class="test-fields">${Object.keys(fields).map(input).join('')}</div>
        <div class="test-detail"><canvas id="testDetail" aria-label="${translate('Seçilen bölge')}"></canvas></div>
        <p class="hint">${translate('Genişlik panelin yayı boyunca ölçülür. Parça, panelin kavisini ve seçilen bölgenin kalınlığını korur.')}</p>
        <div id="testNote" class="notice" role="status" hidden></div>
      </div>
    </div>`,
    `<div class="test-info"><strong id="testSize"></strong><span class="hint" id="testFile"></span></div>
     <button class="primary" id="testDownload">${icon('download')}${translate('STL olarak indir')}</button>`,
    'panel-test',
  );
  const surface = $('testSurface'), box = $('testArea'), button = $('testDownload');
  const menu = modal.querySelector('.panel-menu'), note = $('testNote');
  const inputs = [...modal.querySelectorAll('[data-mm]')];
  const presets = [...modal.querySelectorAll('[data-side]')];
  const bound = (v, min, max) => v >= max ? max : Math.max(min, Math.min(max, Math.round(v * 10) / 10));
  const detail = $('testDetail');
  function drawDetail() {
    const canvas = surface.firstElementChild;
    const x = canvas.width / arc, y = canvas.height / s.height;
    const w = x * area.width, h = y * area.height;
    detail.width = Math.max(1, Math.round(w));
    detail.height = Math.max(1, Math.round(h));
    detail.getContext('2d').drawImage(canvas, area.x * x, area.y * y, w, h, 0, 0, detail.width, detail.height);
  }
  function center() {
    area.x = (arc - area.width) / 2;
    area.y = (s.height - area.height) / 2;
    update();
  }
  function update(editing) {
    area.width = bound(area.width, 1, arc);
    area.height = bound(area.height, 1, s.height);
    const max = { width: arc, height: s.height, x: arc - area.width, y: s.height - area.height };
    area.x = bound(area.x, 0, max.x);
    area.y = bound(area.y, 0, max.y);
    Object.assign(box.style, {
      left: area.x / arc * 100 + '%', top: area.y / s.height * 100 + '%',
      width: area.width / arc * 100 + '%', height: area.height / s.height * 100 + '%',
    });
    drawDetail();
    for (const el of inputs) {
      const key = el.dataset.mm;
      el.min = key === 'x' || key === 'y' ? 0 : 1;
      el.max = +max[key].toFixed(1);
      if (el !== editing) el.value = +area[key].toFixed(1);
    }
    for (const b of presets) b.setAttribute('aria-pressed', area.width === +b.dataset.side && area.height === area.width);
    const { bytes } = Model.cropGrid(s, area);
    $('testSize').textContent = dimensions(area.width, area.height);
    $('testFile').textContent = translate('STL çözünürlüğü') + ' ' + mm(s.quality) + ' mm · ' + Downloads.sizeLabel(bytes);
    const tooLarge = bytes >= Downloads.streamAt && !window.showSaveFilePicker;
    button.disabled = tooLarge;
    const angle = area.width / (2 * radius);
    const fits = 2 * (radius + s.thick / 2) * Math.sin(angle) <= s.bedX - 2 * s.margin &&
      radius + s.thick / 2 - (radius - s.thick / 2) * Math.cos(angle) <= s.bedY - 2 * s.margin &&
      area.height <= s.bedZ;
    note.hidden = !tooLarge && fits;
    note.textContent = tooLarge ? Downloads.largeFileHint() : translate('Test parçası baskı alanına sığmayabilir.');
  }
  function selectPanel(i) {
    index = i;
    for (const b of menu.querySelectorAll('[data-panel]')) b.setAttribute('aria-pressed', +b.dataset.panel === i);
    $('testName').textContent = 'Panel ' + Model.pad(i + 1);
    const scale = 880 / Math.max(arc, s.height);
    const preview = Art.texture(s, i, true, Math.round(arc * scale), Math.round(s.height * scale));
    surface.replaceChildren(preview, box);
    if (area.x === undefined) center();
    else update();
  }
  paintStrip(menu, s);
  for (const b of menu.querySelectorAll('[data-panel]')) b.onclick = () => selectPanel(+b.dataset.panel);
  for (const b of presets) b.onclick = () => {
    area.x += (area.width - +b.dataset.side) / 2;
    area.y += (area.height - +b.dataset.side) / 2;
    area.width = area.height = +b.dataset.side;
    update();
  };
  for (const el of inputs) {
    el.oninput = () => {
      if (!Number.isFinite(el.valueAsNumber)) return;
      area[el.dataset.mm] = el.valueAsNumber;
      update(el);
    };
    el.onblur = () => update();
    el.onkeydown = e => { if (e.key === 'Enter') el.blur(); };
  }
  $('testCenter').onclick = center;
  let drag;
  function point(e) {
    const r = surface.getBoundingClientRect();
    return { x: (e.clientX - r.left) * arc / r.width, y: (e.clientY - r.top) * s.height / r.height };
  }
  surface.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    const pt = point(e);
    if (!box.contains(e.target)) {
      area.x = pt.x - area.width / 2;
      area.y = pt.y - area.height / 2;
      update();
    }
    drag = { ...area, pt, corner: e.target.dataset.corner, id: e.pointerId };
    surface.setPointerCapture(e.pointerId);
  };
  surface.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const pt = point(e), dx = pt.x - drag.pt.x, dy = pt.y - drag.pt.y;
    if (!drag.corner) {
      area.x = drag.x + dx;
      area.y = drag.y + dy;
    } else {
      const right = drag.x + drag.width, bottom = drag.y + drag.height;
      if (drag.corner.endsWith('w')) {
        area.x = bound(drag.x + dx, 0, right - 1);
        area.width = right - area.x;
      } else area.width = bound(drag.width + dx, 1, arc - drag.x);
      if (drag.corner.startsWith('n')) {
        area.y = bound(drag.y + dy, 0, bottom - 1);
        area.height = bottom - area.y;
      } else area.height = bound(drag.height + dy, 1, s.height - drag.y);
    }
    update();
  };
  surface.onlostpointercapture = () => { drag = null; };
  button.onclick = async () => {
    previousTest = { arc, height: s.height, index, area: { ...area } };
    const body = modal.querySelector('.modal-body');
    button.disabled = body.inert = true;
    try {
      await Downloads.panelTest(s, index, area, button);
    } catch (err) {
      console.error(err);
      const message = translate('STL üretilemedi. Çözünürlüğü düşürüp tekrar dene.');
      if (note.isConnected && modal.open) {
        note.hidden = false;
        note.textContent = message;
      } else toast(message);
    } finally {
      button.disabled = body.inert = false;
    }
  };
  selectPanel(index);
}
$('testPart').onclick = () => openPanelTest();
