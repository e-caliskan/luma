'use strict';
const $ = (id) => document.getElementById(id);
const icon = (name) => `<i data-lucide="${name}"></i>`;
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
// Settings are JSON values. Keep immutable photo strings shared across history entries.
const clone = (v) =>
  Array.isArray(v)
    ? v.map(clone)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.entries(v).map(([k, value]) => [k, clone(value)]))
      : v;
const palette = ['#e99986', '#79b7ad', '#f1c47b', '#9eacd4', '#c99ebc', '#92b994'];
const pattern = () => ({
  theme: 'sky',
  brightness: 0,
  contrast: 1,
  gamma: 1,
  smoothing: 0,
  zoom: 1,
  x: 0,
  y: 0,
  invert: false,
  text: '',
  font: 'Georgia',
  wrap: false,
});
// New projects and both reset actions share the same defaults for each tab.
const tabDefaults = {
  body: () => ({ diameter: 300, height: 160, count: 6 }),
  art: () => ({ pattern: pattern(), panels: {}, preview: 'balanced', filament: null }),
  colors: (count) => ({
    ringColor: '#f4e0c2',
    colors: Array.from({ length: count }, (_, i) => palette[i % palette.length]),
  }),
  charms: () => ({
    ornaments: true, charm: 'mix', charms: [], drops: 2,
    length: 36, stagger: true, size: 34, hole: 2,
  }),
  fixture: () => ({
    gap: 42, depth: 14, width: 15, postEdge: 'chamfer', chamferHeight: 1.6,
    edgeDiameter: 3.2, radiusRamp: false, fit: 0.25, joints: true,
    ring: 8, arm: 11, bore: 40,
  }),
  print: () => ({
    nozzle: 0.4, thin: 0.4, thick: 3, frame: 5, quality: 0.5,
    bedX: 220, bedY: 220, bedZ: 250, margin: 3, split: true,
  }),
};
function defaults() {
  const body = tabDefaults.body();
  return {
    name: translate('Ay Işığı'), ...body, ...tabDefaults.art(), ...tabDefaults.colors(body.count),
    ...tabDefaults.charms(), ...tabDefaults.fixture(), ...tabDefaults.print(),
  };
}
function fillPanelSlots(s) {
  if (s.charm === 'custom' && s.charms.length < s.count * s.drops) s.charms = Model.charmKinds(s);
  while (s.colors.length < s.count) s.colors.push(palette[s.colors.length % palette.length]);
}
let state = defaults(),
  past = [],
  future = [],
  timer,
  toastTimer,
  db,
  rev = 0;
const limits = {
  diameter: [180, 500, 1],
  height: [65, 320, 1],
  gap: [15, 110, 1],
  depth: [10, 24, 1],
  width: [10, 25, 1],
  chamferHeight: [0.1, 6, 0.1],
  edgeDiameter: [0.2, 12, 0.1],
  fit: [0.1, 0.6, 0.05],
  thin: [0.2, 1.6, 0.1],
  quality: [0.01, 1, 0.01],
  thick: [1.8, 4, 0.1],
  frame: [2, 10, 0.5],
  ring: [4, 16, 1],
  arm: [6, 18, 1],
  bore: [12, 65, 0.5],
  length: [10, 110, 1],
  size: [22, 58, 1],
  hole: [1, 4, 0.5],
  bedX: [80, 1000, 1],
  bedY: [80, 1000, 1],
  bedZ: [80, 1000, 1],
  margin: [0, 15, 1],
  brightness: [-100, 100, 1],
  contrast: [0.25, 2.5, 0.05],
  gamma: [0.4, 2.5, 0.05],
  smoothing: [0, 100, 5],
  zoom: [1, 4, 0.05],
  x: [-100, 100, 0.1],
  y: [-100, 100, 0.1],
};
const counts = [4, 5, 6, 8, 10, 12];
const postEdges = { chamfer: 'Pah (30°)', radius: 'Radyüs' };
const previewLevels = { fast: 'Hızlı', balanced: 'Dengeli', high: 'Yüksek' };
const nozzles = { 0.2: '0,2 mm', 0.4: '0,4 mm', 0.6: '0,6 mm', 0.8: '0,8 mm' };
let lastPanel = 0;
const charmModels = { star: 'Yıldız', cloud: 'Bulut', balloon: 'Balon', heart: 'Kalp' };
const types = { mix: 'Karışık', custom: 'Tek tek seç', ...charmModels };
const fonts = { Georgia: 'Klasik', Arial: 'Sade', 'Comic Sans MS': 'El yazısı', 'DM Sans': 'Modern' };
const modal = $('modal');
function toast(txt) {
  clearTimeout(toastTimer);
  $('toast').textContent = txt;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => ($('toast').hidden = true), 3500);
}
function show(title, content, buttons = '', cls = '') {
  modal.className = cls;
  modal.innerHTML = `<div class="modal-head"><h2 id="dialogTitle">${title}</h2><button class="icon close" title="${translate('Kapat')}">${icon('x')}</button></div><div class="modal-body">${content}</div>${buttons ? `<footer>${buttons}</footer>` : ''}`;
  modal.querySelector('.close').onclick = () => modal.close();
  modal.querySelectorAll('[data-cancel]').forEach((b) => (b.onclick = () => modal.close()));
  lucide.createIcons();
  if (!modal.open) modal.showModal();
}
modal.addEventListener('click', (e) => {
  if (e.target !== modal) return;
  const r = modal.getBoundingClientRect();
  if (e.x < r.left || e.x > r.right || e.y < r.top || e.y > r.bottom) modal.close();
});
const buttons = (label) =>
  `<button class="outline" data-cancel>${translate('Vazgeç')}</button><button id="okay" class="primary">${label}</button>`;
function download(data, type, name) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([data], { type }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function filename() {
  return state.name.replace(/[\\/:*?"<>|]/g, '-').trim() || translate('Avize');
}
function mark() {
  past.push(clone(state));
  if (past.length > 36) past.shift();
  future = [];
}
function refresh(focusPanel) {
  $('title').textContent = state.name;
  document.title = state.name + ' · Luma';
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
  Downloads.check();
  persist();
  Studio.update(state, focusPanel);
  prunePhotos();
}
function apply(fn, redraw = true, focusPanel) {
  mark();
  fn();
  if (redraw) controls();
  refresh(focusPanel);
}
function historyStep(back) {
  const src = back ? past : future;
  if (!src.length) return;
  (back ? future : past).push(state);
  state = src.pop();
  controls();
  refresh();
}
function sliderLimits(key, s) {
  const [lo, hi, step] = limits[key];
  return [key === 'thin' ? Math.max(lo, s.nozzle) : lo, hi, step];
}
function clamp(key, val, s = state) {
  const [lo, hi, step] = sliderLimits(key, s);
  return Number(Math.min(hi, Math.max(lo, Math.round(Number(val) / step) * step)).toFixed(2));
}
function slider(key, label, unit = 'mm', s = state, id = 'n-' + key) {
  const [min, max, step] = sliderLimits(key, s),
    val = s[key];
  return `<div class="field" data-field="${key}"><div class="field-head"><label for="${id}">${label}</label>
    <div class="value"><input id="${id}" aria-label="${label}" data-number="${key}" type="number" step="${step}" min="${min}" max="${max}" value="${val}"><span>${unit}</span></div></div>
    <input type="range" aria-label="${label}" data-range="${key}" min="${min}" max="${max}" step="${step}" value="${val}" style="--pct:${((val - min) * 100) / (max - min)}%"></div>`;
}
function bindSliders(scope, s, update, onStart = () => {}, onEnd = () => {}) {
  const sync = {};
  scope.querySelectorAll('[data-field]').forEach((field) => {
    const key = field.dataset.field,
      input = field.querySelector('[data-number]'),
      range = field.querySelector('[data-range]');
    let sliding = false;
    sync[key] = () => {
      const v = s[key];
      input.value = range.value = v;
      range.style.setProperty('--pct', ((v - range.min) * 100) / (range.max - range.min) + '%');
    };
    function set(v) {
      s[key] = v;
      sync[key]();
      update(key);
    }
    range.oninput = () => {
      if (!sliding) onStart();
      sliding = true;
      set(+range.value);
    };
    range.onchange = () => {
      sliding = false;
      onEnd(key);
    };
    input.onchange = () => {
      if (!input.value || !Number.isFinite(+input.value)) {
        input.value = s[key];
        return;
      }
      onStart();
      set(clamp(key, +input.value, s));
      onEnd(key);
    };
    input.onkeydown = (e) => {
      if (e.key === 'Enter') input.blur();
    };
  });
  return sync;
}
function segment(key, label, values) {
  return `<div class="field"><div class="field-head">${label}</div><div class="seg">${values.map((v) => `<button data-key="${key}" data-set="${v}" aria-pressed="${state[key] === v}">${v}</button>`).join('')}</div></div>`;
}
function check(key, label, s = state) {
  return `<label class="setting">${label}<input type="checkbox" data-check="${key}" ${s[key] ? 'checked' : ''}><b class="toggle"></b></label>`;
}
function selectBox(key, label, opts, s = state) {
  return `<label class="setting">${label}<select data-select="${key}">${Object.entries(opts)
    .map(([k, v]) => `<option value="${k}" ${k == s[key] ? 'selected' : ''}>${translate(v)}</option>`)
    .join('')}</select></label>`;
}
function charmSummary(kinds) {
  return Object.entries(charmModels)
    .map(([key, name]) => {
      const n = kinds.filter((kind) => kind === key).length;
      return n ? n + ' ' + translate(name).toLocaleLowerCase(I18n.lang) + (I18n.lang === 'en' && n > 1 ? 's' : '') : '';
    })
    .filter(Boolean)
    .join(' · ');
}
function charmControls(s) {
  if (s.charm !== 'mix' && s.charm !== 'custom') return '';
  const kinds = Model.charmKinds(s);
  const summary = `<p id="charmSummary" role="status">${charmSummary(kinds)}</p>`;
  if (s.charm === 'mix') return summary;
  const slots = kinds.map((kind, i) => {
    const options = Object.entries(charmModels)
      .map(([key, name]) => `<option value="${key}" ${key === kind ? 'selected' : ''}>${translate(name)}</option>`)
      .join('');
    return `<div class="charm-slot">
      <button data-locate="${i}" title="${translate('Süs {0} konumunu göster', i + 1)}" aria-label="${translate('{0}. süsü göster', i + 1)}">${Model.pad(i + 1)}</button>
      <select data-charm="${i}" aria-label="${translate('{0}. süs modeli', i + 1)}">${options}</select>
    </div>`;
  });
  return `<div class="field">${summary}<p class="hint">${translate('Süsü öne getirmek için numarasına tıkla.')}</p>
    <div class="charm-grid">${slots.join('')}</div></div>`;
}
function swatch(c, i, label) {
  return `<label class="swatch" style="background:${c}" title="${label}"><input type="color" value="${c}" data-swatch="${i}" aria-label="${label}"></label>`;
}
const settingsTabs = [...document.querySelectorAll('#settingsTabs [role="tab"]')];
let activeTab = settingsTabs[0];
function selectSettingsTab(tab) {
  if (tab !== activeTab) $('controls').scrollTop = 0;
  activeTab = tab;
  $('settingsTitle').textContent = tab.title;
  for (const item of settingsTabs) {
    const selected = item === tab;
    item.setAttribute('aria-label', item.title);
    item.setAttribute('aria-selected', selected);
    item.tabIndex = selected ? 0 : -1;
    $(item.getAttribute('aria-controls')).hidden = !selected;
  }
}
for (const [index, tab] of settingsTabs.entries()) {
  tab.onclick = () => selectSettingsTab(tab);
  tab.onkeydown = (event) => {
    const n = settingsTabs.length;
    const next = { ArrowUp: (index + n - 1) % n, ArrowDown: (index + 1) % n, Home: 0, End: n - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectSettingsTab(settingsTabs[next]);
    settingsTabs[next].focus();
  };
}
function section(name, content) {
  return `<section id="sec-${name}" role="tabpanel" aria-labelledby="tab-${name}"><div class="inside">${content}</div></section>`;
}
function tiles(current, extra = false) {
  return `<div class="tiles">${(extra
    ? ['sky', 'forest', 'space', 'plain']
    : ['sky', 'forest', 'space', 'photo']
  )
    .map(
      (k) =>
        `<button data-theme="${k}" aria-pressed="${k === current}"><span class="tile ${k}">${k === 'photo' ? icon('image-up') : k === 'plain' ? icon('square') : '<canvas width="180" height="180"></canvas>'}${current === k ? '<b>' + icon('check') + '</b>' : ''}</span>${k === 'photo' ? translate('Yükle') : translate(Art.themes[k])}</button>`,
    )
    .join('')}</div>`;
}
function thumbs(scope) {
  scope.querySelectorAll('.tiles canvas').forEach((c) => Art.thumbnail(c, c.closest('button').dataset.theme));
}
function assemblySteps(s) {
  const d = Model.dims(s);
  const steps = [
    translate('Her çıta için aynı numaralı iç ve dış parçayı bas. İki parçanın da düz yüzeyi tablaya gelir.'),
    translate('İç çıtanın çıkıntılarını dış çıtanın yuvalarına oturtup önce kuru dene. Uçları hizala. Düz birleşim yüzeylerine ince bir kat yapıştırıcı sür. Panel kanallarını boş bırak.'),
  ];
  if (d.sections > 1) steps.push(s.joints
    ? translate('Boy ekinde düz pimi dış çıtanın ucundaki kanala 10 mm sok. Diğer bölümü pimin kalan yarısına geçir.')
    : translate('Uzun çıta bölümlerini düz uçlarından birleştir.'));
  if (!s.joints) return [...steps, translate('Çıta kanalları panel kenarlarını alır. Halka uçları ve merkez diski düz birleşir.')];
  return [...steps,
    translate('Halkaları STL’deki yönlerinde, düz yüzeyleri tablaya ve çıta yuvaları yukarı bakacak şekilde bas.'),
    translate('Halka uçlarını yukarıdan kaydırarak birleştir. Üst halkayı birleştirirken kolları aynı anda duy yuvasındaki karşılıklarına geçir.'),
    translate('Çıtaları alt halkadaki yuvalara oturt. Panelleri kanallardan aşağı kaydır. Üst halkayı çevirip yuvaları çıtalara geçir.'),
    translate('Geçmeler hizalama içindir. Önce yapıştırmadan dene. Parçaları sabitlemeden avizeyi asma.'),
  ];
}
function showAssembly() {
  const steps = assemblySteps(state);
  show(
    translate('Montaj sırası'),
    `<ol class="assembly-steps">${steps.map(step => `<li>${step}</li>`).join('')}</ol>
     <p class="hint">${translate('Bu prototipte yük ve ısı dayanımı fiziksel olarak doğrulanmadı.')}</p>`,
    `<button id="seeAssembly" class="primary">${icon('layers-3')}${translate('Parçaları göster')}</button>`,
  );
  $('seeAssembly').onclick = () => {
    modal.close();
    Studio.resetView(true);
  };
}
function controls() {
  const s = state,
    el = $('controls');
  const custom = Object.keys(s.panels).some((i) => +i < s.count);
  const colors = s.colors
    .slice(0, s.count)
    .map((c, i) => swatch(c, i, translate('{0}. çıta', i + 1)))
    .join('');
  el.innerHTML =
    section(
      'body',
      slider('diameter', translate('Avize çapı')) +
        slider('height', translate('Panel yüksekliği')) +
        segment('count', translate('Panel sayısı'), counts),
    ) +
    section(
      'art',
      tiles(custom ? '' : s.pattern.theme) +
        panelStrip(s) +
        `<button class="outline wide" id="edit">${icon('sliders-horizontal')}${translate('Panelleri düzenle')}</button>` +
        selectBox('preview', translate('Önizleme kalitesi'), previewLevels) +
        `<button class="outline wide" id="calibrate">${icon('chart-spline')}${translate('Filament kalibrasyonu')}</button>` +
        (s.filament ? `<span class="profile-summary">${icon('check')}${esc(s.filament.name)}</span>` : ''),
    ) +
    section(
      'colors',
      `<div class="field"><div class="field-head">${translate('Dikey çıtalar')}</div><div class="swatches">${colors}</div></div>
       <label class="setting">${translate('Halkalar')} ${swatch(s.ringColor, 'ring', translate('Halkalar'))}</label>
       <p class="hint">${translate('Renkler önizleme ve proje dosyasında saklanır. STL yalnızca geometri içerir.')}</p>`,
    ) +
    section(
      'charms',
      check('ornaments', translate('Süsleri göster')) +
        (s.ornaments
          ? selectBox('charm', translate('Süs modeli'), types) +
            segment('drops', translate('Panel başına süs'), [1, 2]) +
            charmControls(s) +
            slider('size', translate('Süs genişliği')) +
            slider('length', translate('İp uzunluğu')) +
            check('stagger', translate('Farklı uzunluklar')) +
            slider('hole', translate('Askı deliği')) +
            '<p class="hint" id="charmInfo"></p>'
          : ''),
    ) +
    section(
      'fixture',
      check('joints', translate('Gizli montaj geçmeleri')) +
        `<div class="field"><p class="hint">${translate('Her çıta için aynı numaralı iç ve dış parçayı bas. İki parçanın da düz yüzeyi tablaya gelir.')}</p>
         <p class="hint" id="jointInfo"></p>
         <button id="assembly" class="outline wide">${icon('layers-3')}${translate('Montaj sırası')}</button></div>` +
        slider('gap', translate('Üst açıklık')) +
        slider('width', translate('Çıta genişliği')) +
        slider('depth', translate('Halka ve çıta derinliği')) +
        selectBox('postEdge', translate('Çıta kenarları'), postEdges) +
        (s.postEdge === 'radius'
          ? slider('edgeDiameter', translate('Radyüs çapı (Ø)')) +
            check('radiusRamp', translate('30° taban pahı'))
          : slider('chamferHeight', translate('Pah yüksekliği'))) +
        '<p class="hint" id="edgeInfo" aria-live="polite"></p>' +
        slider('ring', translate('Halka yüksekliği')) +
        slider('arm', translate('Kol genişliği')) +
        slider('bore', translate('Duy deliği çapı')) +
        slider('fit', translate('Geçme payı')) +
        '<button id="sampleFit" class="outline wide">' +
        icon('download') +
        `${translate('Geçme testini indir')}</button><p class="hint">${s.joints
          ? translate('Halka örneğini iki kez bas. Uçları birleştirip çıtayı ortak yuvada, paneli de çıtada dene. Sıkıysa geçme payını artır.')
          : translate('Örnek iç ve dış çıtayı birleştirip paneli kanalda dene.')} ${translate('Duy deliğini kendi duyuna göre ölç.')}</p>`,
    ) +
    section(
      'print',
      selectBox('nozzle', translate('Nozzle çapı'), nozzles) +
        slider('thin', translate('En ince panel bölgesi')) +
        slider('thick', translate('En kalın panel bölgesi')) +
        slider('frame', translate('Çerçeve genişliği')) +
        slider('quality', translate('STL çözünürlüğü')) +
        '<p class="hint" id="qualityInfo"></p>' +
        `<h3>${translate('Baskı hacmi')}</h3>` +
        slider('bedX', translate('Tabla genişliği (X)')) +
        slider('bedY', translate('Tabla derinliği (Y)')) +
        slider('bedZ', translate('Baskı yüksekliği (Z)')) +
        slider('margin', translate('Tabla kenar payı')) +
        check('split', translate('Uzun çıtaları otomatik böl')) +
        `<p class="hint" id="splitInfo"></p><button id="k1c" class="outline wide">${translate('K1C ölçülerine dön')}</button>`,
    );
  selectSettingsTab(activeTab);
  lucide.createIcons();
  thumbs(el);
  paintStrip(el, s);
  $('calibrate').onclick = openCalibration;
  el.querySelectorAll('[data-panel]').forEach(
    (b) => (b.onclick = () => editor(false, Number(b.dataset.panel))),
  );
  function info() {
    const d = Model.dims(state), n = d.sections;
    $('qualityInfo').textContent = Downloads.qualityInfo(s);
    const inner = Model.postEdge(state, d, -1), outer = Model.postEdge(state, d, 1);
    const mm = value => value.toLocaleString(I18n.lang, { maximumFractionDigits: 2 });
    const edgeNotes = [];
    if (inner.rounded) {
      edgeNotes.push(translate('Yarıçap R = {0} mm.', mm(inner.requested)));
      edgeNotes.push(state.radiusRamp
        ? translate('Yay, tabladan 30° pahla başlar. Açı dikey eksenden ölçülür.')
        : translate('Tam yuvarlatma ilk katmanlarda destek gerektirebilir.'));
    } else edgeNotes.push(translate('Pah açısı dikey baskı eksenine göre 30°’dir.'));
    if (Math.min(inner.rise, outer.rise) < inner.requested) {
      edgeNotes.push(translate(inner.rounded
        ? 'Uygulanan yarıçap içte {0} mm, dışta {1} mm. Ölçü çıta kesitine göre sınırlandı.'
        : 'Uygulanan pah yüksekliği içte {0} mm, dışta {1} mm. Ölçü çıta kesitine göre sınırlandı.',
        mm(inner.rise), mm(outer.rise)));
    }
    $('edgeInfo').textContent = edgeNotes.join(' ');
    if (state.joints) {
      const seat = d.seat.toLocaleString(I18n.lang);
      $('jointInfo').textContent =
        translate('Halka uçları ve duy kolları kırlangıç kuyruğuyla birleşir. Çıtalar her iki halkaya {0} mm oturur.', seat) +
        (d.R - d.inner > state.depth + 0.05
          ? ' ' + translate('Yuva duvarı için halka derinliği içe doğru {0} mm’ye genişletildi.', (d.R - d.inner).toLocaleString(I18n.lang, { maximumFractionDigits: 1 }))
          : '');
    } else $('jointInfo').textContent = translate('Çıta kanalları panel kenarlarını alır. Halka uçları ve merkez diski düz birleşir.');
    $('splitInfo').textContent =
      n > 1
        ? state.joints
          ? translate('Her çıta boyuna {0} bölüme ayrıldı. Her bölüm bir iç ve bir dış parçadan oluşur. Her ek için bir pim eklendi.', n)
          : translate('Her çıta boyuna {0} bölüme ayrıldı. İç ve dış parçaları eşleştirip bölümleri düz uçlardan birleştir.', n)
        : translate('Her dikey çıta için bir iç ve bir dış parça hazırlanır. Uzunluk hesabında tablanın X ve Y ölçüleri kullanılır.');
    if ($('charmInfo'))
      $('charmInfo').textContent =
        translate('Uygulanan genişlik {0} mm. Süsler yan yana sığacak şekilde küçültülür. Askı deliği küçük süslerde sınırlanır.', Model.dims(state).size.toLocaleString(I18n.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  }
  info();
  bindSliders(
    el,
    s,
    () => {
      info();
      clearTimeout(timer);
      timer = setTimeout(refresh, 95);
    },
    mark,
    (key) => {
      clearTimeout(timer);
      if (['thin', 'thick', 'frame'].includes(key)) paintStrip(el, s);
      refresh();
    },
  );
  el.querySelectorAll('[data-set]').forEach(
    (b) =>
      (b.onclick = () =>
        apply(
          () => {
            const { key, set } = b.dataset;
            // A manual reduction removes those panels. Resetting only the body keeps their designs.
            if (key === 'count') {
              for (let i = +set; i < s.count; i++) delete s.panels[i];
            }
            s[key] = +set;
            fillPanelSlots(s);
          },
          true,
          b.dataset.key === 'count' ? 0 : undefined,
        )),
  );
  el.querySelectorAll('[data-theme]').forEach(
    (b) =>
      (b.onclick = () => {
        const k = b.dataset.theme;
        if (k === 'photo') {
          const next = Array.from({ length: s.count }, (_, i) => i).find(
            (i) => s.panels[i]?.theme !== 'photo',
          );
          editor(true, next ?? lastPanel);
        } else if (custom || s.pattern.theme === 'photo') editor(false, lastPanel, k);
        else
          apply(() => {
            s.pattern = { ...pattern(), theme: k };
            s.panels = {};
          });
      }),
  );
  el.querySelectorAll('[data-swatch]').forEach((input) => {
    let active = false;
    input.oninput = () => {
      if (!active) {
        mark();
        active = true;
      }
      const i = input.dataset.swatch;
      if (i === 'ring') s.ringColor = input.value;
      else s.colors[i] = input.value;
      input.parentElement.style.background = input.value;
      clearTimeout(timer);
      timer = setTimeout(refresh, 65);
    };
    input.onchange = () => {
      active = false;
      controls();
      refresh();
    };
  });
  el.querySelectorAll('[data-select]').forEach((input) => {
    const key = input.dataset.select;
    input.onchange = () =>
      apply(() => {
        if (key === 'charm' && input.value === 'custom' && !s.charms.length)
          s.charms = Model.charmKinds(s);
        if (key === 'nozzle') {
          const followMinimum = s.thin === s.nozzle;
          s.nozzle = +input.value;
          s.thin = followMinimum ? s.nozzle : Math.max(s.thin, s.nozzle);
        } else s[key] = input.value;
        if (key === 'charm' && s.charm === 'custom' && s.charms.length < s.count * s.drops)
          s.charms = Model.charmKinds(s);
      });
  });
  el.querySelectorAll('[data-locate]').forEach((b) => {
    b.onclick = () => Studio.focusCharm(+b.dataset.locate);
  });
  el.querySelectorAll('[data-charm]').forEach((input) => {
    const i = +input.dataset.charm;
    input.onchange = () => {
      apply(() => (s.charms[i] = input.value), false);
      $('charmSummary').textContent = charmSummary(Model.charmKinds(s));
      Studio.focusCharm(i);
    };
  });
  el.querySelectorAll('[data-check]').forEach(
    (input) => (input.onchange = () => apply(() => (s[input.dataset.check] = input.checked))),
  );
  $('edit').onclick = () => editor(false, lastPanel);
  if ($('assembly')) $('assembly').onclick = showAssembly;
  $('sampleFit').onclick = () => {
    download(fflate.zipSync(Model.samples(s)), 'application/zip', translate('Gecme-testi.zip'));
    toast(s.joints ? translate('Geçme testi hazır. Halka örneğini iki kez bas.') : translate('Panel ve çıta örnekleri hazır'));
  };
  $('k1c').onclick = () => apply(() => Object.assign(s, { bedX: 220, bedY: 220, bedZ: 250, margin: 3 }));
}
async function decode(src) {
  if (Art.images.has(src)) return Art.images.get(src);
  if (!/^data:image\/(png|jpeg|webp);base64,/.test(src)) throw Error(translate('Geçersiz fotoğraf'));
  const img = new Image();
  img.src = src;
  await img.decode();
  Art.images.set(src, img);
  return img;
}
async function photo(file) {
  if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    throw Error(translate('JPG, PNG veya WebP dosyası seç.'));
  const img = await createImageBitmap(file);
  const k = Math.min(1, 3200 / Math.max(img.width, img.height)),
    c = Art.canvas(Math.max(1, Math.round(k * img.width)), Math.max(1, Math.round(k * img.height)));
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const src = c.toDataURL('image/jpeg', 0.94);
  await decode(src);
  return src;
}
function prunePhotos() {
  // Undo and redo must keep their photos available, but discarded drafts need not stay decoded.
  if (modal.open) return;
  const used = new Set();
  for (const doc of [state, ...past, ...future]) {
    if (doc.pattern.src) used.add(doc.pattern.src);
    for (const p of Object.values(doc.panels)) if (p.src) used.add(p.src);
  }
  for (const src of Art.images.keys()) if (!used.has(src)) Art.images.delete(src);
}
function panelStrip(doc, selected = -1) {
  return `<div class="panel-strip" role="group" aria-label="${translate('Panel seçimi')}" style="--columns:${Math.min(6, doc.count)}">${Array.from(
    { length: doc.count },
    (_, i) =>
      `<button type="button" data-panel="${i}" aria-label="Panel ${i + 1}" title="${translate('Panel {0} düzenle', i + 1)}" aria-pressed="${i === selected}"><canvas width="88" height="88"></canvas><span>${i + 1}</span></button>`,
  ).join('')}</div>`;
}
function paintStrip(scope, doc, only) {
  const selector = only === undefined ? '[data-panel]' : `[data-panel="${only}"]`;
  const ratio = Model.dims(doc).arc / doc.height;
  const w = Math.min(176, Math.round(88 * Math.max(1, ratio)));
  const h = Math.min(176, Math.round(88 * Math.max(1, 1 / ratio)));
  for (const btn of scope.querySelectorAll(selector)) {
    const k = Number(btn.dataset.panel),
      p = Art.options(doc, k);
    const thumb = btn.querySelector('canvas');
    thumb.width = w;
    thumb.height = h;
    thumb.getContext('2d').drawImage(Art.texture(doc, k, true, w, h), 0, 0);
    btn.title = `Panel ${k + 1} · ${translate(Art.themes[p.theme])}`;
  }
}
function editor(upload, initial = 0, theme) {
  const draft = clone(state);
  let index = Math.min(initial, draft.count - 1),
    p,
    busy = false,
    frame = 0,
    settle,
    version = 0;
  const d = Model.dims(draft);
  show(
    translate('Panelleri düzenle'),
    `<div class="panel-menu">${panelStrip(draft, index)}</div>
    <div class="editor">
      <div class="panel-overview">
        <div class="panel-title"><h3 id="panelName"></h3><span class="hint">${d.arc.toLocaleString(I18n.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} × ${draft.height} mm</span></div>
        <div class="artview" id="sample"></div>
        <p class="hint" id="cropHint" hidden>${translate('Sol tuşla sürükle, fare tekerleğiyle yakınlaştır veya uzaklaştır.')}</p>
        <input id="image" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden>
        <button id="replace" class="outline wide"></button>
        <p id="panelMessage" class="hint" role="status"></p>
        <div class="copy-actions"><button id="repeat">${translate('Tümüne uygula')}</button><button id="wrap">${translate('Panoramik yay')}</button></div>
      </div>
      <div id="panelControls" class="editor-controls"></div>
    </div>`,
    buttons(translate('Uygula')),
    'large panel-editor',
  );
  const input = $('image'),
    sample = $('sample'),
    controlsEl = $('panelControls'),
    menu = modal.querySelector('.panel-menu');
  const active = () => modal.open && input.isConnected;
  function say(text, error = false) {
    $('panelMessage').textContent = text;
    $('panelMessage').classList.toggle('error', error);
  }
  function draw(quick = false) {
    if (!active()) return;
    const edge = quick ? 184 : { fast: 300, balanced: 520, high: 820 }[draft.preview];
    const scale = edge / Math.max(d.arc, draft.height);
    const c = Art.texture(
      draft,
      index,
      Studio.light,
      Math.round(d.arc * scale),
      Math.round(draft.height * scale),
    );
    c.style.aspectRatio = d.arc + '/' + draft.height;
    sample.replaceChildren(c);
  }
  function cancelDraw() {
    cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(settle);
  }
  function changed() {
    draft.panels[index] = p;
    $('inherit').hidden = false;
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        draw(true);
      });
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (active()) {
        draw();
        paintStrip(menu, draft, index);
      }
    }, 130);
  }
  let sync, drag, wheelDelta = 0;
  function panelPoint(e) {
    // The canvas uses object-fit: contain. Exclude the empty margins from the scale.
    const rect = sample.firstElementChild.getBoundingClientRect();
    const scale = Math.min(rect.width / d.arc, rect.height / draft.height);
    return {
      x: (e.clientX - rect.left - rect.width / 2) / scale + d.arc * (0.5 + (p.wrap ? index : 0)),
      y: (e.clientY - rect.top - rect.height / 2) / scale + draft.height / 2,
    };
  }
  function photoPoint(point) {
    const crop = Art.photoLayout(draft, p, d.arc);
    return { x: (point.x + crop.x) / p.zoom, y: (point.y + crop.y) / p.zoom };
  }
  function placePhoto(anchor, point, zoom) {
    const { extraX, extraY } = Art.photoLayout(draft, p, d.arc, zoom);
    const x = extraX > 1e-8 ? clamp('x', 200 * (anchor.x * zoom - point.x) / extraX - 100) : 0;
    const y = extraY > 1e-8 ? clamp('y', 200 * (anchor.y * zoom - point.y) / extraY - 100) : 0;
    if (x === p.x && y === p.y && zoom === p.zoom) return;
    Object.assign(p, { x, y, zoom });
    sync.x();
    sync.y();
    sync.zoom();
    changed();
  }
  // Capture on the container because draw() replaces the canvas during a drag.
  sample.onpointerdown = (e) => {
    if (busy || p.theme !== 'photo' || e.button !== 0 || !e.isPrimary || e.pointerType === 'touch') return;
    sample.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, anchor: photoPoint(panelPoint(e)) };
    sample.classList.add('dragging');
  };
  sample.onpointermove = (e) => {
    if (drag?.id === e.pointerId) placePhoto(drag.anchor, panelPoint(e), p.zoom);
  };
  function endDrag() {
    if (!drag) return;
    if (sample.hasPointerCapture(drag.id)) sample.releasePointerCapture(drag.id);
    drag = null;
    sample.classList.remove('dragging');
  }
  sample.onpointerup = sample.onpointercancel = sample.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) endDrag();
  };
  sample.addEventListener('wheel', (e) => {
    if (busy || p.theme !== 'photo' || !e.deltaY || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const [min, max, step] = limits.zoom;
    wheelDelta -= e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 300 : 1);
    const steps = Math.trunc(wheelDelta / 50);
    wheelDelta %= 50;
    const zoom = clamp('zoom', p.zoom + steps * step);
    if ((zoom === min && wheelDelta < 0) || (zoom === max && wheelDelta > 0)) wheelDelta = 0;
    if (zoom === p.zoom) return;
    const point = panelPoint(e);
    placePhoto(photoPoint(point), point, zoom);
    if (drag) drag.anchor = photoPoint(point);
  }, { passive: false });
  function choose(i, message = '', preset) {
    endDrag();
    wheelDelta = 0;
    cancelDraw();
    if (p && i !== index) paintStrip(menu, draft, index);
    index = i;
    if (preset) draft.panels[index] = { ...pattern(), theme: preset };
    p = clone(Art.options(draft, index));
    for (const btn of menu.querySelectorAll('[data-panel]'))
      btn.setAttribute('aria-pressed', Number(btn.dataset.panel) === index);
    const hasPhoto = p.theme === 'photo';
    sample.classList.toggle('photo', hasPhoto);
    $('cropHint').hidden = !hasPhoto;
    $('panelName').textContent = 'Panel ' + (index + 1);
    $('replace').innerHTML = icon('image-up') + (hasPhoto ? translate('Fotoğrafı değiştir') : translate('Fotoğraf seç'));
    $('wrap').hidden = !hasPhoto;
    say(
      message ||
        translate('Tek görsel bu panele eklenir. Birden fazla fotoğraf seçersen sırayla sonraki panellere yerleşir.'),
    );
    controlsEl.innerHTML = `${tiles(p.theme, true)}
      ${hasPhoto ? slider('zoom', translate('Yakınlaştırma'), '×', p) + slider('x', translate('Yatay konum'), '%', p) + slider('y', translate('Dikey konum'), '%', p) : ''}
      ${slider('brightness', translate('Parlaklık'), '', p)}${slider('contrast', translate('Kontrast'), '×', p)}
      ${hasPhoto ? slider('gamma', translate('Gamma'), '', p) +
        slider('smoothing', translate('Akıllı yumuşatma'), '%', p) +
        `<p class="hint">${translate('Gamma arttıkça orta tonlar açılır. Yumuşatma, belirgin kenarları koruyarak kabartmadaki küçük farkları azaltır.')}</p>` : ''}
      ${check('invert', translate('Tonları ters çevir'), p)}
      <label class="text">${translate('Panel yazısı')}<input id="inscription" type="text" maxlength="40" placeholder="${translate('İsim veya kısa bir mesaj')}" value="${esc(p.text)}"></label>
      ${selectBox('font', translate('Yazı tipi'), fonts, p)}
      <button class="outline wide" id="inherit" ${draft.panels[index] ? '' : 'hidden'}>${translate('Ortak desene dön')}</button>`;
    lucide.createIcons();
    thumbs(controlsEl);
    draw();
    paintStrip(menu, draft, index);
    controlsEl
      .querySelectorAll('[data-theme]')
      .forEach((b) => (b.onclick = () => choose(index, '', b.dataset.theme)));
    $('inherit').onclick = () => {
      delete draft.panels[index];
      choose(index);
    };
    sync = bindSliders(controlsEl, p, changed);
    controlsEl.querySelector('[data-check]').onchange = (e) => {
      p.invert = e.target.checked;
      changed();
    };
    $('inscription').oninput = (e) => {
      p.text = e.target.value;
      changed();
    };
    controlsEl.querySelector('[data-select]').onchange = (e) => {
      p.font = e.target.value;
      changed();
    };
    modal.querySelector('.modal-body').scrollTop = 0;
    controlsEl.scrollTop = 0;
  }
  function share(wrap) {
    draft.pattern = { ...p, wrap };
    draft.panels = {};
    paintStrip(menu, draft);
    choose(
      index,
      wrap ? translate('Fotoğraf avize çevresine panoramik olarak yayıldı.') : translate('Seçili tasarım tüm panellere uygulandı.'),
    );
  }
  $('repeat').onclick = () => share(false);
  $('wrap').onclick = () => share(true);
  menu.querySelectorAll('[data-panel]').forEach((b) => (b.onclick = () => choose(Number(b.dataset.panel))));
  $('replace').onclick = () => input.click();
  function loading(on) {
    endDrag();
    busy = on;
    menu.inert = controlsEl.inert = modal.querySelector('.copy-actions').inert = on;
    $('okay').disabled = $('replace').disabled = on;
  }
  input.onchange = async () => {
    const files = Array.from(input.files);
    input.value = '';
    if (!files.length || busy) return;
    const start = files.length === draft.count ? 0 : index;
    if (files.length > draft.count - start) {
      say(
        translate('Panel {0}’den itibaren en fazla {1} fotoğraf seçebilirsin. Daha önceki bir panelden başla.', start + 1, draft.count - start),
        true,
      );
      return;
    }
    const token = ++version,
      loaded = [];
    loading(true);
    try {
      for (const [n, file] of files.entries()) {
        say(translate('Fotoğraf yükleniyor · {0} / {1}', n + 1, files.length));
        const src = await photo(file);
        if (!active() || token !== version) return;
        loaded.push({ ...pattern(), theme: 'photo', src });
      }
      loaded.forEach((entry, k) => (draft.panels[start + k] = entry));
      paintStrip(menu, draft);
      choose(
        start,
        files.length === 1
          ? translate('Fotoğraf Panel {0}’e eklendi. Diğer paneller için yukarıdan bir numara seç.', start + 1)
          : translate('{0} fotoğraf {1}–{2}. panellere yerleştirildi.', files.length, start + 1, start + files.length),
      );
    } catch {
      if (active()) say(translate('Fotoğraf okunamadı. JPG, PNG veya WebP dosyası seç. Paneller değiştirilmedi.'), true);
    } finally {
      if (active()) loading(false);
      else prunePhotos();
    }
  };
  $('okay').onclick = () => {
    if (busy) return;
    cancelDraw();
    lastPanel = index;
    modal.close();
    apply(() => (state = draft), true, index);
  };
  modal.addEventListener(
    'close',
    () => {
      version++;
      endDrag();
      cancelDraw();
      prunePhotos();
    },
    { once: true },
  );
  paintStrip(menu, draft);
  choose(index, '', theme);
  if (upload) input.click();
}
// These two controls edit the selected photo, unlike preview-only light settings.
for (const input of $('photoCorrection').querySelectorAll('[data-tone]')) {
  let sliding = false;
  input.oninput = () => {
    const index = Studio.photoIndex;
    if (index < 0 || Art.options(state, index).theme !== 'photo') return;
    if (!sliding) mark();
    sliding = true;
    const photo = state.panels[index] ??= clone(state.pattern);
    photo[input.dataset.tone] = clamp(input.dataset.tone, input.value);
    clearTimeout(timer);
    timer = setTimeout(refresh, 110);
  };
  input.onchange = () => {
    if (!sliding) return;
    sliding = false;
    clearTimeout(timer);
    paintStrip($('controls'), state, Studio.photoIndex);
    refresh();
  };
}
$('undo').onclick = () => historyStep(true);
$('redo').onclick = () => historyStep(false);
$('resetTab').onclick = () => confirmReset(activeTab);
$('reset').onclick = () => confirmReset();
function confirmReset(tab) {
  const key = tab?.id.slice(4);
  const title = translate(tab ? 'Bu sekmeyi sıfırla' : 'Tüm ayarları sıfırla');
  let message = tab
    ? translate('Yalnızca “{0}” sekmesindeki ayarlar başlangıç değerlerine dönecek.', tab.title)
    : translate('Tüm sekmelerdeki ayarlar başlangıç değerlerine dönecek. Proje adı korunacak.');
  if (!tab || key === 'art') {
    if ([state.pattern, ...Object.values(state.panels)].some((p) => p.theme === 'photo'))
      message += ' ' + translate('Yüklenen fotoğraflar projeden kaldırılacak.');
    if (state.filament) message += ' ' + translate('Filament profili kaldırılacak.');
  }
  if (key === 'body' && state.count > tabDefaults.body().count)
    message += ' ' + translate('Panel sayısı {0} olacak. Ek panellerin desenleri projede saklanacak.', tabDefaults.body().count);
  message += ' ' + translate('Bu işlemi geri alabilirsin.');
  show(title, `<p>${esc(message)}</p>`, buttons(translate('Sıfırla')));
  $('okay').onclick = () => {
    modal.close();
    apply(() => {
      if (tab) {
        Object.assign(state, tabDefaults[key](state.count));
        if (key === 'body') fillPanelSlots(state);
      } else {
        state = { ...defaults(), name: state.name };
      }
      if (!tab || key === 'art') lastPanel = 0;
    });
    if (!tab) Studio.resetView();
  };
}
$('rename').onclick = () => {
  show(
    translate('Proje adını değiştir'),
    `<label class="text">${translate('Proje adı')}<input id="newName" maxlength="60" value="${esc(state.name)}"></label>`,
    buttons(translate('Kaydet')),
  );
  $('newName').select();
  $('newName').onkeydown = (e) => {
    if (e.key === 'Enter') $('okay').click();
  };
  $('okay').onclick = () => {
    const value = $('newName').value.trim();
    if (!value) return;
    modal.close();
    apply(() => (state.name = value), false);
  };
};
$('save').onclick = () => {
  download(JSON.stringify({ luma: 1, project: state }), 'application/json', filename() + '.json');
  toast(translate('Proje dosyası hazır'));
};
$('open').onclick = () => $('projectFile').click();
document.addEventListener('keydown', (e) => {
  if (modal.open || e.target.matches('input,select')) return;
  if (e.key === 'Escape') $('studio').classList.remove('full');
  if (e.ctrlKey || e.metaKey) {
    const command = { s: 'save', o: 'open', z: e.shiftKey ? 'redo' : 'undo', y: 'redo' }[e.key.toLowerCase()];
    if (command) {
      e.preventDefault();
      $(command).click();
    }
  }
});
function validate(data) {
  const p = data?.project;
  function require(v) {
    if (!v) throw Error(translate('Geçerli bir Luma proje dosyası seç.'));
  }
  require(data?.luma === 1 && p && typeof p.name === 'string' && p.name.trim() && p.name.length <= 60);
  const s = defaults();
  if (p.nozzle !== undefined) {
    require(Number.isFinite(p.nozzle) && Object.hasOwn(nozzles, p.nozzle));
    s.nozzle = p.nozzle;
  }
  if (p.filament != null) {
    require(Tones.valid(p.filament));
    const { name, reference, readings } = p.filament;
    s.filament = { name: name.trim(), reference, readings: [...readings] };
  }
  if (Object.hasOwn(previewLevels, p.preview)) s.preview = p.preview;
  if (p.postEdge !== undefined) {
    require(typeof p.postEdge === 'string' && Object.hasOwn(postEdges, p.postEdge));
    s.postEdge = p.postEdge;
  }
  for (const key of Object.keys(s)) {
    if (Object.hasOwn(limits, key)) {
      if ((key === 'chamferHeight' || key === 'edgeDiameter') && !Object.hasOwn(p, key)) continue;
      require(Number.isFinite(p[key]));
      s[key] = clamp(key, p[key], s);
    }
    if (typeof s[key] === 'boolean') s[key] = p[key] === true;
  }
  require(
    counts.includes(p.count) &&
      [1, 2].includes(p.drops) &&
      p.quality === s.quality &&
      typeof p.charm === 'string' && Object.hasOwn(types, p.charm),
  );
  for (const k of ['count', 'drops', 'charm', 'name']) s[k] = p[k];
  if (p.charms !== undefined) {
    require(
      Array.isArray(p.charms) &&
        p.charms.length <= Math.max(...counts) * 2 &&
        p.charms.every((kind) => typeof kind === 'string' && Object.hasOwn(charmModels, kind)),
    );
    s.charms = p.charms;
  }
  if (s.charm === 'custom') require(s.charms.length >= s.count * s.drops);
  const validColor = (c) => typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c);
  require(
    Array.isArray(p.colors) &&
      p.colors.length >= p.count &&
      p.colors.length <= 12 &&
      p.colors.every(validColor) &&
      validColor(p.ringColor),
  );
  s.ringColor = p.ringColor;
  s.colors = p.colors;
  function read(o) {
    const v = pattern();
    require(
      o && Object.hasOwn(Art.themes, o.theme) && Object.hasOwn(fonts, o.font) && typeof o.text === 'string',
    );
    for (const k of ['brightness', 'contrast', 'zoom', 'x', 'y', 'gamma', 'smoothing']) {
      if ((k === 'gamma' || k === 'smoothing') && !Object.hasOwn(o, k)) continue;
      require(Number.isFinite(o[k]));
      v[k] = clamp(k, o[k]);
    }
    v.invert = !!o.invert;
    v.wrap = !!o.wrap;
    v.text = o.text.slice(0, 40);
    v.font = o.font;
    v.theme = o.theme;
    if (o.theme === 'photo') {
      require(typeof o.src === 'string');
      v.src = o.src;
    }
    return v;
  }
  s.pattern = read(p.pattern);
  // A body reset can hide extra panels without resetting their designs.
  for (let i = 0; i < Math.max(...counts); i++) if (p.panels?.[i]) s.panels[i] = read(p.panels[i]);
  return s;
}
async function loadProject(data) {
  const s = validate(data);
  for (const p of [s.pattern, ...Object.values(s.panels)]) if (p.src) await decode(p.src);
  return s;
}
$('projectFile').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  try {
    const s = await loadProject(JSON.parse(await file.text()));
    apply(() => (state = s));
    Studio.resetView();
    toast(translate('Proje açıldı'));
  } catch {
    toast(translate('Dosya açılamadı. Luma ile kaydedilmiş bir JSON dosyası seç.'));
  }
};
let saveTimer;
function persist() {
  rev++;
  if (!db) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      const transaction = db.transaction('draft', 'readwrite');
      transaction.onerror = () => toast(translate('Yerel kayıt yapılamadı. Kaydet ile bir kopya indir.'));
      transaction.objectStore('draft').put({ luma: 1, project: state }, 'last');
    } catch {}
  }, 320);
}
function restore() {
  try {
    const initial = rev,
      req = indexedDB.open('luma-design', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('draft');
    req.onsuccess = () => {
      db = req.result;
      const read = db.transaction('draft').objectStore('draft').get('last');
      read.onsuccess = async () => {
        if (!read.result) return;
        try {
          const s = await loadProject(read.result);
          if (initial === rev) {
            state = s;
            controls();
            refresh();
          }
        } catch {}
      };
    };
  } catch {}
}
window.addEventListener('DOMContentLoaded', () => {
  controls();
  refresh();
  restore();
});

document.addEventListener('luma-language', () => {
  $('toast').hidden = true;
  controls();
  Downloads.updateLabels();
  Studio.updateLabels();
});
