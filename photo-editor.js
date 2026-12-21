// Panel-local edits only change layout parameters. Keep the uploaded pixels intact.
const PhotoEditor = (() => {
  const defaults = { turns: 0, tilt: 0, flipX: false, flipY: false, zoom: 1, x: 0, y: 0, placement: 'contain' };

  function transform(p, action) {
    if (action === 'reset') return Object.assign(p, defaults);
    if (action === 'contain' || action === 'cover')
      return Object.assign(p, { placement: action, zoom: 1, x: 0, y: 0 });
    if (action === 'flipX' || action === 'flipY') {
      p[action] = !p[action];
      p.tilt = -p.tilt;
      if (action === 'flipX') p.x = -p.x;
      else p.y = -p.y;
      return;
    }
    // Rotate the position and mirror axes with the image.
    const direction = action === 'right' ? 1 : -1;
    p.turns = (p.turns + direction + 4) % 4;
    [p.x, p.y] = [-direction * p.y, direction * p.x];
    [p.flipX, p.flipY] = [p.flipY, p.flipX];
  }

  function toolbar() {
    const tool = (key, symbol, label) =>
      `<button type="button" class="icon" data-photo="${key}" title="${translate(label)}" aria-label="${translate(label)}">${icon(symbol)}</button>`;
    return `<div id="photoTools" role="group" aria-label="${translate('Fotoğrafı düzenle')}" hidden>
      <button type="button" id="cropMode" aria-pressed="false" aria-controls="sample">
        ${icon('crop')}<span>${translate('Kırp')}</span>
      </button>
      <span class="line"></span>
      ${tool('left', 'rotate-ccw', '90° sola döndür')}
      ${tool('right', 'rotate-cw', '90° sağa döndür')}
      <span class="line"></span>
      ${tool('flipX', 'flip-horizontal-2', 'Yatay çevir')}
      ${tool('flipY', 'flip-vertical-2', 'Dikey çevir')}
      <span class="line"></span>
      ${tool('reset', 'history', 'Döndürme, çevirme ve kırpmayı sıfırla')}
    </div>
    <p class="hint" id="cropHint" hidden></p>
    <div class="seg" id="photoPlacement" role="group" aria-label="${translate('Fotoğraf yerleşimi')}" hidden>
      <button type="button" data-photo="contain" title="${translate('Fotoğrafın tamamını çerçeveye sığdır')}">${translate('Sığdır')}</button>
      <button type="button" data-photo="cover" title="${translate('Kenarları kırparak çerçeveyi doldur')}">${translate('Doldur')}</button>
    </div>`;
  }

  function attach(doc, d, changed) {
    const sample = $('sample'), tools = $('photoTools'), toggle = $('cropMode');
    const placement = $('photoPlacement');
    const color = Art.canvas(1, 1), box = document.createElement('div');
    box.className = 'crop-box';
    box.innerHTML = ['nw', 'ne', 'sw', 'se'].map(c => `<b data-corner="${c}"></b>`).join('');
    let p, index, sync, cropping = false, drag, wheelDelta = 0, colorKey;
    const layout = zoom => Art.photoLayout(doc, p, d, zoom);

    function syncPlacement() {
      placement.hidden = p.theme !== 'photo' || p.wrap;
      for (const button of placement.children)
        button.setAttribute('aria-pressed', button.dataset.photo === p.placement);
    }

    function setMode(on) {
      stop();
      cropping = on;
      modal.classList.toggle('cropping', on);
      toggle.setAttribute('aria-pressed', on);
      toggle.querySelector('span').textContent = translate(on ? 'Bitti' : 'Kırp');
      $('cropHint').textContent = on
        ? translate('Çerçeveyi taşı veya köşelerinden boyutlandır. İç alanın oranı korunur.')
        : translate('Fotoğrafı sürükle, fare tekerleğiyle yakınlaştır veya uzaklaştır.');
      if (on) {
        render(sample.firstElementChild);
        sample.replaceChildren(color, box);
        colorKey = null;
        drawCrop();
      } else if (sample.contains(box)) {
        sample.replaceChildren($('cropPreview').firstElementChild);
      }
    }
    function select(i, photo, sliders) {
      index = i;
      p = photo;
      sync = sliders;
      const enabled = p.theme === 'photo';
      tools.hidden = $('cropHint').hidden = !enabled;
      syncPlacement();
      sample.classList.toggle('photo', enabled);
      setMode(false);
    }
    function render(canvas) {
      (cropping ? $('cropPreview') : sample).replaceChildren(canvas);
    }
    function scaleForCrop(l) {
      // Keep the full opening and its handles in view at 1×, even when
      // there are blank margins. The source stays still during resizing.
      return Math.min(
        (sample.clientWidth - 36) / Math.max(l.boundsW, l.span * l.zoom),
        (sample.clientHeight - 36) / Math.max(l.boundsH, l.spanH * l.zoom),
      );
    }
    function drawCrop() {
      if (!cropping || !sample.clientWidth) return;
      const l = layout(), scale = scaleForCrop(l);
      const w = sample.clientWidth, h = sample.clientHeight;
      // The source fits the same bounds while the crop frame moves or resizes.
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const key = [w, h, ratio, p.placement, p.turns, p.tilt, p.flipX, p.flipY].join('/');
      if (key !== colorKey) {
        colorKey = key;
        color.width = Math.round(w * ratio);
        color.height = Math.round(h * ratio);
        const g = color.getContext('2d');
        g.translate(color.width / 2, color.height / 2);
        g.scale(scale * ratio, scale * ratio);
        g.imageSmoothingQuality = 'high';
        Art.drawPhoto(g, Art.images.get(p.src), p, l, 0, 0);
      }
      Object.assign(box.style, {
        width: l.span * scale + 'px', height: l.spanH * scale + 'px',
        left: w / 2 + (l.cx - l.span / 2) * scale + 'px',
        top: h / 2 + (l.cy - l.spanH / 2) * scale + 'px',
      });
      box.style.setProperty('--columns', p.wrap ? doc.count : 3);
      // Leave a draggable centre when a tight crop makes the handles overlap.
      box.classList.toggle('compact', Math.min(l.span, l.spanH) * scale < 44);
    }
    const observer = new ResizeObserver(drawCrop);
    observer.observe(sample);
    toggle.onclick = () => setMode(!cropping);
    function update() {
      for (const key of ['tilt', 'zoom', 'x', 'y']) sync[key]();
      changed();
    }
    for (const button of modal.querySelectorAll('[data-photo]')) {
      button.onclick = () => {
        stop();
        transform(p, button.dataset.photo);
        syncPlacement();
        update();
      };
    }
    // Pointers are expressed in panel millimetres, with the whole panorama
    // centred at (0,0). In crop mode the origin is the full photo centre.
    function point(e, l) {
      const rect = (cropping ? sample : sample.firstElementChild).getBoundingClientRect();
      const scale = cropping ? scaleForCrop(l) : Math.min(rect.width / d.arc, rect.height / doc.height);
      return {
        x: (e.clientX - rect.left - rect.width / 2) / scale +
          (!cropping && p.wrap ? (index + 0.5) * l.panelW - l.span / 2 : 0),
        y: (e.clientY - rect.top - rect.height / 2) / scale,
      };
    }
    function place(zoom, cx, cy) {
      const pos = Art.photoPosition(layout(zoom), cx, cy);
      const x = clamp('x', pos.x), y = clamp('y', pos.y);
      if (x === p.x && y === p.y && zoom === p.zoom) return;
      Object.assign(p, { x, y, zoom });
      update();
    }
    function resize(start, pt) {
      // Project the dragged corner onto the diagonal, keeping its opposite
      // corner fixed until the edge of the photograph is reached.
      const { dx, dy, anchor, zoom } = start;
      const fraction = 1 + ((pt.x - start.pt.x) * dx + (pt.y - start.pt.y) * dy) / (dx * dx + dy * dy);
      const z = clamp('zoom', zoom / Math.max(0.001, fraction));
      place(z, anchor.x * z / zoom + dx / 2, anchor.y * z / zoom + dy / 2);
    }
    sample.onpointerdown = e => {
      if (sample.inert || p.theme !== 'photo' || e.button !== 0 || !e.isPrimary) return;
      const l = layout(), pt = point(e, l), corner = e.target.dataset.corner;
      sample.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, pt, cx: l.cx, cy: l.cy, zoom: p.zoom, corner };
      if (corner) {
        drag.dx = corner.endsWith('e') ? l.span : -l.span;
        drag.dy = corner.startsWith('s') ? l.spanH : -l.spanH;
        drag.anchor = { x: l.cx - drag.dx / 2, y: l.cy - drag.dy / 2 };
      } else {
        if (cropping && !box.contains(e.target)) {
          place(p.zoom, pt.x, pt.y);
          const next = layout();
          drag.cx = next.cx;
          drag.cy = next.cy;
        }
        sample.classList.add('dragging');
      }
    };
    sample.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      const pt = point(e, layout(drag.zoom));
      if (drag.corner) {
        resize(drag, pt);
        return;
      }
      const sign = cropping ? 1 : -1;
      place(p.zoom, drag.cx + sign * (pt.x - drag.pt.x), drag.cy + sign * (pt.y - drag.pt.y));
    };
    function stop() {
      wheelDelta = 0;
      if (!drag) return;
      if (sample.hasPointerCapture(drag.id)) sample.releasePointerCapture(drag.id);
      drag = null;
      sample.classList.remove('dragging');
    }
    sample.onpointerup = sample.onpointercancel = sample.onlostpointercapture = e => {
      if (drag?.id === e.pointerId) stop();
    };
    sample.addEventListener('wheel', e => {
      if (sample.inert || p.theme !== 'photo' || !e.deltaY || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (drag?.corner) return;
      wheelDelta -= e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 300 : 1);
      const steps = Math.trunc(wheelDelta / 50);
      wheelDelta %= 50;
      const zoom = clamp('zoom', p.zoom + steps * 0.05);
      if (zoom === p.zoom) return;
      const l = layout(), pt = point(e, l), delta = zoom / p.zoom - 1;
      const x = cropping ? pt.x : pt.x + l.cx, y = cropping ? pt.y : pt.y + l.cy;
      place(zoom, l.cx + x * delta, l.cy + y * delta);
      if (drag) {
        const next = layout();
        Object.assign(drag, { pt: point(e, next), cx: next.cx, cy: next.cy, zoom });
      }
    }, { passive: false });
    return { select, render, drawCrop, stop, destroy() { stop(); observer.disconnect(); } };
  }
  return { defaults, transform, toolbar, attach };
})();
