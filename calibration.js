// Profile data stays in the project. Standalone JSON allows reuse across projects.
function openCalibration() {
  const t = translate;
  const mm = v => v.toLocaleString(I18n.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fields = Tones.steps.map((value, i) =>
    `<label class="reading"><span>${mm(value)} mm</span>
      <input inputmode="decimal" id="reading-${i}" placeholder="—" autocomplete="off">
      <output></output></label>`).join('');
  show(t('Filament kalibrasyonu'), `
    <div class="test-strip">
      <div class="step-illustration" aria-hidden="true">${Tones.steps.map((_, i) =>
        `<b style="height:${(i + 1) * 10}%"></b>`).join('')}</div>
      <div><strong>100 × 4 × 20 mm</strong><p>${t('Panelle aynı filament ve baskı ayarlarını kullan. Parçayı dik bas.')}</p></div>
      <button class="outline" id="coupon">${icon('download')}${t('Test parçasını indir')}</button>
    </div>
    <div class="profile-files">
      <button id="openProfile">${icon('folder-open')}${t('Profil aç')}</button>
      <input type="file" accept=".json" id="profileFile" hidden>
      <button id="saveProfile">${icon('download')}${t('Profili indir')}</button>
    </div>
    <div class="profile-fields">
      <label>${t('Profil adı')}<input id="profileName" maxlength="60" placeholder="${t('Örn. Beyaz PLA')}"></label>
      <label>${t('Parçasız ölçüm')}<input id="reference" inputmode="decimal" placeholder="—"></label>
    </div>
    <h3>${t('Kalınlık ve ölçüm')}</h3>
    <p class="hint">${t('Işığı ve sensörü sabit tut. Önce arada parça olmadan, sonra her basamağın ortasından ışığı ölç.')}
      ${t('Tüm ölçümleri aynı birimde gir. Yüzde kullanıyorsan parçasız ölçüme 100 yaz.')}</p>
    <div class="readings">${fields}</div>
    <div id="profileStatus" role="status"></div>
    <p class="hint">${t('Profil tüm panellere uygulanır ve projeyle kaydedilir.')}</p>`,
    (state.filament ? `<button class="remove-profile" id="removeProfile">${t('Profili kaldır')}</button>` : '') +
      buttons(t('Profili uygula')), 'large calibration');
  const name = $('profileName'), ref = $('reference'), status = $('profileStatus');
  const fieldsList = [...modal.querySelectorAll('.reading input')];
  const inputs = [name, ref, ...fieldsList];
  const read = input => Number(input.value.trim().replace(',', '.'));
  const display = n => String(n).replace('.', I18n.lang === 'tr' ? ',' : '.');
  function profile() {
    return { name: name.value.trim(), reference: read(ref), readings: fieldsList.map(read) };
  }
  function report(input, message) {
    input?.setAttribute('aria-invalid', 'true');
    input?.focus();
    status.className = 'error';
    status.textContent = message;
  }
  function check() {
    const p = profile();
    if (!p.name) return report(name, t('Profil adı gir.'));
    if (!Number.isFinite(p.reference) || p.reference <= 0)
      return report(ref, t('Parçasız ölçüm sıfırdan büyük olmalı.'));
    let prev = p.reference;
    for (const [i, value] of p.readings.entries()) {
      if (!(value > 0 && value < prev))
        return report(fieldsList[i], t('{0} mm ölçümü sıfırdan büyük ve önceki ölçümden küçük olmalı.', mm(Tones.steps[i])));
      prev = value;
    }
    return p;
  }
  function render() {
    const p = profile();
    for (const input of inputs) input.removeAttribute('aria-invalid');
    for (const [i, input] of fieldsList.entries()) {
      const ratio = p.readings[i] / p.reference;
      const output = input.nextElementSibling;
      const valid = ratio > 0 && ratio < 1;
      output.textContent = valid ? ratio.toLocaleString(I18n.lang, { style: 'percent', maximumSignificantDigits: 3 }) : '';
      output.style.setProperty('--transmission', valid ? ratio * 100 + '%' : '0%');
    }
    status.textContent = '';
    status.className = '';
    if (!Tones.valid(p)) return;
    const mid = Tones.transfer({ ...state, filament: p }, 1)[128];
    const wall = state.thick - (state.thick - state.thin) * mid;
    status.textContent = t('Orta gri için hesaplanan kalınlık') + ' · ' +
      wall.toLocaleString(I18n.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' mm';
  }
  function populate(p) {
    name.value = p.name;
    ref.value = display(p.reference);
    fieldsList.forEach((el, i) => el.value = display(p.readings[i]));
    render();
  }
  if (state.filament) populate(state.filament);
  for (const [i, field] of inputs.entries()) {
    field.oninput = render;
    field.onkeydown = e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        (inputs[i + 1] || $('okay')).focus();
      }
    };
  }
  $('coupon').onclick = () => download(Model.calibration(), 'model/stl', 'Luma-calibration.stl');
  $('saveProfile').onclick = () => {
    const p = check();
    if (p) download(JSON.stringify({ lumaFilament: 1, profile: p }, null, 2), 'application/json',
      'Luma-' + p.name.replace(/[\\/:*?"<>|]/g, '-') + '.json');
  };
  $('openProfile').onclick = () => $('profileFile').click();
  $('profileFile').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data?.lumaFilament !== 1 || !Tones.valid(data.profile)) throw Error();
      populate(data.profile);
    } catch {
      report(null, t('Geçerli bir Luma filament profili seç.'));
    }
  };
  function commit(p) {
    modal.close();
    apply(() => state.filament = p);
    toast(t(p ? 'Filament profili uygulandı.' : 'Filament profili kaldırıldı.'));
  }
  $('okay').onclick = () => {
    const p = check();
    if (p) commit(p);
  };
  if ($('removeProfile')) $('removeProfile').onclick = () => commit(null);
}
