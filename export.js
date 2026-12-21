const Downloads = (() => {
  const folders = {
    panel: '01-Paneller',
    post: '02-Citalar',
    pin: '02-Citalar',
    top: '03-Ust-halka',
    hub: '04-Duy',
    base: '05-Alt-halka',
    charm: '06-Susler',
  };
  let rows = [];
  // The in-memory path holds the height map, mesh and STL simultaneously.
  const streamAt = 400e6;
  function sizeLabel(bytes) {
    const gb = bytes >= 1e9;
    return (bytes / (gb ? 1e9 : 1e6)).toLocaleString(I18n.lang, { maximumFractionDigits: 2 }) +
      (gb ? ' GB' : ' MB');
  }
  function qualityInfo(s) {
    const { bytes, reduced } = Model.panelGrid(s, Infinity);
    const notes = [translate('Panel başına {0}. Küçük değerler daha fazla ayrıntı verir.', sizeLabel(bytes))];
    if (reduced) notes.push(translate('Önizleme sadeleştirildi. STL seçilen çözünürlükte kaydedilir.'));
    if (bytes >= streamAt) notes.push(largeFileHint());
    return notes.join(' ');
  }
  function largeFileHint() {
    return window.showSaveFilePicker
      ? translate('Büyük panelleri satırdaki indirme düğmesiyle tek tek kaydet.')
      : translate('Bu boyutta bir paneli kaydetmek için masaüstü Chrome veya Edge kullan ya da mm değerini artır.');
  }
  function grid(s, part, rough = false, start = 0, n) {
    if (part.type !== 'panel') return;
    if (rough) return { width: 49, height: 2, data: new Uint8Array(49 * 8) };
    const crop = part.crop;
    if (crop) return Art.map(s, part.id - 1, crop.source.width, crop.source.height, false,
      crop.x.first + start, n ?? crop.width, crop.y.first, crop.height);
    const { width, height } = Model.panelGrid(s);
    return Art.map(s, part.id - 1, width, height, false, start, n ?? width);
  }
  function check() {
    const s = state,
      cache = new Map();
    rows = Model.parts(s).map((p) => {
      if (!cache.has(p.kind)) {
        const geo = Model.build(s, p, grid(s, p, true));
        cache.set(p.kind, Model.printSize(p, geo));
      }
      const size = cache.get(p.kind),
        [x, y, z] = size;
      const fit =
        x <= s.bedX - 2 * s.margin + 0.0001 && y <= s.bedY - 2 * s.margin + 0.0001 && z <= s.bedZ + 0.0001;
      return { ...p, size, fit };
    });
    $('warning').hidden = rows.every((p) => p.fit);
  }
  // Only the height field crosses the worker boundary, never the source photo.
  // A Blob worker also works when index.html is opened directly from disk.
  function renderPanel() {
    const model = createModel();
    self.onmessage = ({ data: { s, p, image } }) => {
      const result = model.stl(p, model.build(s, p, image));
      self.postMessage(result, [result.buffer]);
    };
  }
  function bytes(part, s = state) {
    const local = () => Model.stl(part, Model.build(s, part, grid(s, part)));
    if (part.type !== 'panel' || !window.Worker) return local();
    const image = grid(s, part);
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(
        new Blob([createModel.toString(), '\n(', renderPanel.toString(), ')()'], { type: 'text/javascript' }),
      );
      let worker;
      function cleanup() {
        worker?.terminate();
        URL.revokeObjectURL(url);
      }
      function fallback() {
        cleanup();
        try {
          resolve(local());
        } catch (err) {
          reject(err);
        }
      }
      try {
        worker = new Worker(url);
        worker.onmessage = (e) => {
          cleanup();
          resolve(e.data);
        };
        worker.onerror = (e) => {
          e.preventDefault();
          fallback();
        };
        const buffers = [image.data.buffer];
        if (image.tones) buffers.push(image.tones.buffer);
        worker.postMessage({ s: { ...s, pattern: null, panels: null }, p: part, image }, buffers);
      } catch {
        fallback();
      }
    });
  }
  async function saveLargePanel(s, part) {
    if (!window.showSaveFilePicker) return toast(largeFileHint());
    const { bytes } = part.crop || Model.panelGrid(s);
    let handle;
    try {
      handle = await window.showSaveFilePicker({ suggestedName: part.file });
    } catch (err) {
      if (err.name === 'AbortError') return;
      throw err;
    }
    show(translate('STL dosyaları hazırlanıyor'),
      `<progress max="${bytes}" value="0"></progress><p class="hint">${part.name} · ${sizeLabel(bytes)}</p>`,
      `<button data-cancel class="outline">${translate('İptal')}</button>`);
    const progress = modal.querySelector('progress');
    const read = (start, n) => grid(s, part, false, start, n);
    let file;
    try {
      file = await handle.createWritable();
      for (const chunk of Model.panelSTL(s, part, read)) {
        if (!modal.open || !progress.isConnected) return await file.abort();
        await file.write(chunk);
        progress.value += chunk.byteLength;
      }
      if (!modal.open || !progress.isConnected) return await file.abort();
      await file.close();
      toast(part.name + translate(' hazır'));
    } catch (err) {
      await file?.abort().catch(() => {});
      throw err;
    } finally {
      if (progress.isConnected) modal.close();
    }
  }
  async function panelTest(s, index, area, button) {
    const crop = Model.cropGrid(s, area);
    const id = index + 1;
    const mm = n => +n.toFixed(2);
    const file = `panel-${Model.pad(id)}-test-${mm(area.width)}x${mm(area.height)}mm-x${mm(area.x)}-y${mm(area.y)}.stl`;
    const part = { type: 'panel', id, crop, file, name: translate('Panel test baskısı') };
    if (crop.bytes >= streamAt) return saveLargePanel(s, part);
    const data = await bytes(part, s);
    if (!modal.open || !button.isConnected) return;
    download(data, 'model/stl', file);
    modal.close();
    toast(part.name + translate(' hazır'));
  }
  async function one(key) {
    const p = rows.find((x) => x.key === key);
    if (!p) return;
    try {
      if (p.type === 'panel' && Model.panelGrid(state).bytes >= streamAt)
        return await saveLargePanel(state, p);
      download(await bytes(p), 'model/stl', p.file);
      toast(p.name + (p.fit ? translate(' hazır') : translate(' mevcut baskı alanına sığmıyor')));
    } catch {
      toast(translate('STL üretilemedi. Çözünürlüğü düşürüp tekrar dene.'));
    }
  }
  function postPair(key) {
    const current = rows.find(p => p.key === key && p.type === 'post');
    if (!current) return;
    const pair = rows.filter(p => p.type === 'post' && p.id === current.id);
    const files = Object.fromEntries(pair.map(p => [p.file, bytes(p)]));
    const name = translate('cita') + '-' + Model.pad(current.id);
    download(fflate.zipSync(files), 'application/zip', name + '.zip');
    toast(translate('İç ve dış çıta hazır. Düz yüzeyleri tablaya yerleştir.'));
  }
  function showParts() {
    const s = state,
      warn = rows.filter((p) => !p.fit);
    const groups = new Map();
    for (const p of rows) {
      const k = p.type === 'panel' ? p.key : p.kind;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(p);
    }
    const html = Array.from(groups.values())
      .map((group) => {
        const p = group[0];
        return `<div class="part-row">
        <input type="checkbox" aria-label="${translate('{0} grubunu seç', p.name)}" data-keys="${group.map((x) => x.key).join(',')}" checked>
        <div class="space"><strong>${p.name.replace(/ \d+$/, group.length > 1 ? '' : ' ' + Model.pad(p.id))}${group.length > 1 ? ' × ' + group.length : ''}</strong>
        <div class="hint ${p.fit ? '' : 'bad'}">${p.size.map((n) => +n.toFixed(1)).join(' × ')} mm${p.fit ? '' : ' · ' + translate('Sığmıyor')}</div></div>
        <button class="icon" data-view="${p.key}" title="${translate('Parçayı incele')}">${icon('eye')}</button>
        <button class="icon" data-one="${p.key}" title="${translate('Bir adet STL indir')}">${icon('download')}</button>
      </div>`;
      })
      .join('');
    const note = warn.length
      ? translate('{0} parça baskı alanını aşıyor. Ölçüleri küçült, panel sayısını artır veya baskı alanını kontrol et.', warn.length)
      : translate('Tüm parçalar seçili baskı alanına sığıyor.');
    show(
      translate('STL indir'),
      `<div class="notice ${warn.length ? '' : 'ok'}">${note}</div>
      <div class="hint">${translate('Baskı alanı')} ${s.bedX} × ${s.bedY} × ${s.bedZ} mm · ${translate('Kenar payı')} ${s.margin} mm<br>${translate('Her parça ayrı bir STL dosyasıdır. Renkler ve askı ipleri STL’ye dahil edilmez.')}</div>
      <p class="hint">${translate('Her çıta için aynı numaralı iç ve dış parçayı bas. İki parçanın da düz yüzeyi tablaya gelir.')}</p>
      <div class="print-level">${slider('quality', translate('STL çözünürlüğü'), 'mm', s, 'export-quality')}
      <p class="hint" id="exportQualityInfo"></p></div>
      <div class="export-summary"><strong>${translate('{0} parça', rows.length)}</strong><button class="outline" id="all">${translate('Seçimi kaldır')}</button></div>
      ${html}<br><p class="hint">${translate('Ölçüler baskı yönünde X × Y × Z olarak gösterilir. Her satırdaki indirme düğmesi tek örnek verir. ZIP, seçilen adetlerin tamamını ve fotoğraflı proje dosyanı içerir.')}</p>
      <br><p class="hint">${translate('Prototip modeldir. Duy ve askı bağlantıları için fiziksel uyum, yük ve ısı dayanımı doğrulanmadı.')}</p>`,
      `<span class="hint" id="total"></span><button class="primary" id="zip">${icon('archive')}${translate('ZIP indir')}</button>`,
      'exports',
    );
    const boxes = [...modal.querySelectorAll('[data-keys]')];
    bindSliders(modal, s, count, mark, () => {
      controls();
      refresh();
    });
    function chosen() {
      const keys = new Set(boxes.filter((x) => x.checked).flatMap((x) => x.dataset.keys.split(',')));
      return rows.filter((p) => keys.has(p.key));
    }
    function count() {
      const list = chosen(), { bytes } = Model.panelGrid(s);
      const size = list.filter((p) => p.type === 'panel').length * bytes;
      const tooLarge = size > 0 && (bytes >= streamAt || size >= 2 ** 31);
      $('exportQualityInfo').textContent = tooLarge
        ? bytes >= streamAt ? largeFileHint() : translate('ZIP için daha az panel seç veya mm değerini artır.')
        : translate('Önizleme kalitesi STL dosyalarını etkilemez.');
      $('total').textContent =
        translate('{0} parça seçildi', list.length) + (size ? ' · ~' + sizeLabel(size) + ' STL' : '');
      $('zip').disabled = !list.length || tooLarge;
      $('all').textContent = list.length === rows.length ? translate('Seçimi kaldır') : translate('Tümünü seç');
    }
    modal.querySelectorAll('[data-one]').forEach((b) => (b.onclick = () => one(b.dataset.one)));
    modal.querySelectorAll('[data-view]').forEach(
      (b) =>
        (b.onclick = () => {
          modal.close();
          Studio.select(b.dataset.view);
        }),
    );
    boxes.forEach((b) => (b.onchange = count));
    $('all').onclick = () => {
      const checked = chosen().length !== rows.length;
      boxes.forEach((x) => (x.checked = checked));
      count();
    };
    $('zip').onclick = () => archive(chosen());
    count();
  }
  async function archive(selected) {
    const s = state;
    show(
      translate('STL dosyaları hazırlanıyor'),
      `<progress max="${selected.length}" value="0"></progress><p class="hint" id="progress"></p>`,
      `<button data-cancel class="outline">${translate('İptal')}</button>`,
    );
    const label = $('progress'),
      progress = modal.querySelector('progress'),
      chunks = [];
    const active = () => modal.open && label.isConnected;
    try {
      const zip = new fflate.Zip((err, data) => {
        if (err) throw err;
        chunks.push(data);
      });
      async function add(path, data) {
        const stream = new fflate.ZipDeflate(path, { level: 1 });
        zip.add(stream);
        const size = 2 ** 21;
        for (let start = 0; start < data.length && active(); start += size) {
          stream.push(data.subarray(start, start + size), start + size >= data.length);
          if (start + size < data.length) await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
      const manifest = [
        'Luma — ' + s.name,
        translate('STL birimi mm. Aynı isim grubundaki numaralar montaj sırasını gösterir.'),
        translate('Montaj sırası'),
        ...assemblySteps(s).map((step, i) => (i + 1) + '. ' + step),
        translate('Duy deliği Ø ') + s.bore + translate(' mm. Kablo, ampul, duy ve ipler baskıya dahil değildir.'),
        translate('Bu prototipte yük ve ısı dayanımı fiziksel olarak doğrulanmadı.'),
        '',
      ];
      for (const [i, p] of selected.entries()) {
        label.textContent = i + 1 + ' / ' + selected.length + ' · ' + p.name;
        await new Promise((resolve) => setTimeout(resolve, 15));
        if (!active()) return;
        const path = translate(folders[p.type]) + '/' + p.file;
        await add(path, await bytes(p));
        if (!active()) return;
        manifest.push(
          path +
            '   ' +
            p.size.map((v) => +v.toFixed(1)).join(' × ') +
            ' mm' +
            (p.fit ? '' : translate('   [Baskı alanını aşıyor]')),
        );
        progress.value = i + 1;
      }
      await add(translate('Proje.json'), fflate.strToU8(JSON.stringify({ luma: 1, project: s })));
      await add(translate('Parca-listesi.txt'), fflate.strToU8(manifest.join('\r\n')));
      if (!active()) return;
      zip.end();
      download(new Blob(chunks), 'application/zip', filename() + '.zip');
      modal.close();
      toast(translate('{0} STL dosyası ZIP olarak hazır', selected.length));
    } catch (err) {
      console.error(err);
      show(
        translate('İndirme tamamlanamadı'),
        `<p>${translate('STL çözünürlüğünü düşür veya daha az parça seçip tekrar dene.')}</p>`,
        `<button data-cancel class="outline">${translate('Kapat')}</button>`,
      );
    }
  }
  $('export').onclick = $('warning').onclick = showParts;
  return {
    one,
    panelTest,
    sizeLabel,
    streamAt,
    largeFileHint,
    qualityInfo,
    postPair,
    check,
    printSize(key) {
      return rows.find(p => p.key === key)?.size;
    },
    updateLabels() {
      const parts = Model.parts(state);
      rows.forEach((row, i) => {
        row.name = parts[i].name;
        row.file = parts[i].file;
      });
    },
  };
})();
