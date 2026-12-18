'use strict';
const I18n = (() => {
  const english = {
    "Proje adını değiştir": "Rename project",
    "Geri al (Ctrl+Z)": "Undo (Ctrl+Z)",
    "Yinele (Ctrl+Y)": "Redo (Ctrl+Y)",
    "Projeyi aç": "Open project",
    "Projeyi JSON olarak kaydet": "Save project as JSON",
    "Kaydet": "Save",
    "STL indir": "Download STL",
    "Tasarım ayarları": "Design settings",
    "Ayarları sıfırla": "Reset settings",
    "Avize önizlemesi": "Chandelier preview",
    "Görünüm": "View",
    "3B Görünüm": "3D view",
    "Parçalar": "Parts",
    "Aydınlatmayı değiştir": "Toggle lighting",
    "Işık": "Light",
    "Parça seç": "Select part",
    "Seçili parçayı indir": "Download selected part",
    "Tüm parçaları göster": "Show all parts",
    "Uzaklaştır": "Zoom out",
    "Yakınlaştırmayı sıfırla": "Reset zoom",
    "Yakınlaştır": "Zoom in",
    "Görünümü sıfırla": "Reset view",
    "Otomatik döndür": "Auto-rotate",
    "Ölçüleri göster": "Show dimensions",
    "Tam ekran": "Full screen",
    "Baskı alanını kontrol et": "Check build volume",
    "Dil": "Language",
    "Otomatik": "Automatic",
    "Ay Işığı": "Moonlight",
    "Avize": "Chandelier",
    "Hızlı": "Fast",
    "Dengeli": "Balanced",
    "Yüksek": "High",
    "Taslak · 1 mm": "Draft · 1 mm",
    "Normal · 0,5 mm": "Normal · 0.5 mm",
    "İnce · 0,25 mm": "Fine · 0.25 mm",
    "Yıldız": "Star",
    "Bulut": "Cloud",
    "Balon": "Balloon",
    "Kalp": "Heart",
    "Karışık": "Mixed",
    "Tek tek seç": "Choose individually",
    "Klasik": "Classic",
    "Sade": "Simple",
    "El yazısı": "Handwriting",
    "Kapat": "Close",
    "Vazgeç": "Cancel",
    "Süsü öne getirmek için numarasına tıkla.": "Click a number to bring that ornament to the front.",
    "Yükle": "Upload",
    "Gövde ölçüleri": "Body dimensions",
    "Avize çapı": "Chandelier diameter",
    "Panel yüksekliği": "Panel height",
    "Panel sayısı": "Panel count",
    "Panel desenleri": "Panel designs",
    "Panelleri düzenle": "Edit panels",
    "Önizleme kalitesi": "Preview quality",
    "Renkler": "Colors",
    "Dikey çıtalar": "Vertical posts",
    "Halkalar": "Rings",
    "Varsayılan renkler": "Default colors",
    "Renkler önizleme ve proje dosyasında saklanır. STL yalnızca geometri içerir.": "Colors appear in the preview and are saved in the project file. STL files contain geometry only.",
    "Sarkıt süsler": "Hanging ornaments",
    "Süsleri göster": "Show ornaments",
    "Süs modeli": "Ornament style",
    "Panel başına süs": "Ornaments per panel",
    "Süs genişliği": "Ornament width",
    "İp uzunluğu": "String length",
    "Farklı uzunluklar": "Stagger lengths",
    "Askı deliği": "Hanging hole",
    "Bağlantı parçaları": "Connectors",
    "Üst açıklık": "Top gap",
    "Çıta genişliği": "Post width",
    "Halka ve çıta derinliği": "Ring and post depth",
    "Halka yüksekliği": "Ring height",
    "Kol genişliği": "Arm width",
    "Duy deliği çapı": "Socket hole diameter",
    "Geçme payı": "Fit clearance",
    "Geçme testini indir": "Download fit test",
    "18 mm yüksekliğindeki çıta ve panel örneğiyle geçme payını dene. Duy deliğini kendi duyuna göre ölç. Her iki halka panel sayısı kadar parçaya ayrılır. Halka uçları ve duy yuvası düz yapıştırma yüzeylidir.": "Test the fit with the 18 mm tall post and panel samples. Measure your socket to size the hole. Each ring has one segment per panel. The ring ends and socket mount have flat surfaces for gluing.",
    "Baskı ayarları": "Print settings",
    "En ince panel bölgesi": "Minimum panel thickness",
    "En kalın panel bölgesi": "Maximum panel thickness",
    "Çerçeve genişliği": "Frame width",
    "STL çözünürlüğü": "STL resolution",
    "Baskı hacmi": "Build volume",
    "Tabla genişliği (X)": "Bed width (X)",
    "Tabla derinliği (Y)": "Bed depth (Y)",
    "Baskı yüksekliği (Z)": "Build height (Z)",
    "Tabla kenar payı": "Bed edge margin",
    "Uzun çıtaları otomatik böl": "Auto-split long posts",
    "K1C ölçülerine dön": "Restore K1C dimensions",
    "Çıtalar tek parça olarak hazırlanacak.": "Each post will print in one piece.",
    "Gecme-testi.zip": "Fit-test.zip",
    "Panel ve çıta örnekleri hazır": "Panel and post samples are ready",
    "Geçersiz fotoğraf": "Invalid photo",
    "JPG, PNG veya WebP dosyası seç.": "Choose a JPG, PNG or WebP file.",
    "Panel seçimi": "Panel selection",
    "Tümüne uygula": "Apply to all",
    "Panoramik yay": "Wrap panorama",
    "Uygula": "Apply",
    "Fotoğrafı değiştir": "Replace photo",
    "Fotoğraf seç": "Choose photo",
    "Tek görsel bu panele eklenir. Birden fazla fotoğraf seçersen sırayla sonraki panellere yerleşir.": "A single photo goes on this panel. Select multiple photos to fill consecutive panels starting here.",
    "Yakınlaştırma": "Zoom",
    "Yatay konum": "Horizontal position",
    "Dikey konum": "Vertical position",
    "Parlaklık": "Brightness",
    "Kontrast": "Contrast",
    "Tonları ters çevir": "Invert tones",
    "Panel yazısı": "Panel text",
    "İsim veya kısa bir mesaj": "Name or short message",
    "Yazı tipi": "Font",
    "Ortak desene dön": "Restore shared design",
    "Fotoğraf avize çevresine panoramik olarak yayıldı.": "The photo now wraps around the chandelier.",
    "Seçili tasarım tüm panellere uygulandı.": "Design applied to all panels.",
    "Fotoğraf okunamadı. JPG, PNG veya WebP dosyası seç. Paneller değiştirilmedi.": "Could not read the photo. Choose a JPG, PNG or WebP file. Panels are unchanged.",
    "Tüm ölçüler, desenler ve renkler başlangıç değerlerine dönecek. Bu işlemi geri alabilirsin.": "All dimensions, designs and colors will return to their defaults. You can undo this.",
    "Sıfırla": "Reset",
    "Proje adı": "Project name",
    "Proje dosyası hazır": "Project file is ready",
    "Geçerli bir Luma proje dosyası seç.": "Choose a valid Luma project file.",
    "Proje açıldı": "Project opened",
    "Dosya açılamadı. Luma ile kaydedilmiş bir JSON dosyası seç.": "Could not open the file. Choose a JSON file saved in Luma.",
    "Yerel kayıt yapılamadı. Kaydet ile bir kopya indir.": "Could not save locally. Use Save to download a copy.",
    "Gökyüzü": "Sky",
    "Orman": "Forest",
    "Uzay": "Space",
    "Düz": "Plain",
    "Fotoğraf": "Photo",
    "Dikey çıta": "Vertical post",
    "Üst halka": "Top ring",
    "Alt halka": "Bottom ring",
    "Duy yuvası": "Socket mount",
    "3B görünüm için WebGL gerekiyor. Tarayıcının donanım hızlandırmasını açıp sayfayı yeniden yükle. STL indirmeye devam edebilirsin.": "The 3D view requires WebGL. Enable hardware acceleration in your browser and reload. You can still download STL files.",
    "Tüm parçalar": "All parts",
    "Gövde": "Body",
    "01-Paneller": "01-Panels",
    "02-Citalar": "02-Posts",
    "03-Ust-halka": "03-Top-ring",
    "04-Duy": "04-Socket",
    "05-Alt-halka": "05-Bottom-ring",
    "06-Susler": "06-Ornaments",
    "cita": "post",
    "ust-halka": "top-ring",
    "alt-halka": "bottom-ring",
    "duy-yuvasi": "socket-mount",
    "yildiz": "star",
    "bulut": "cloud",
    "balon": "balloon",
    "kalp": "heart",
    "cita-test.stl": "post-test.stl",
    " hazır": " is ready",
    " mevcut baskı alanına sığmıyor": " exceeds the current build volume",
    "STL üretilemedi. Çözünürlüğü düşürüp tekrar dene.": "Could not generate the STL. Lower the resolution and try again.",
    "Sığmıyor": "Does not fit",
    "Parçayı incele": "Inspect part",
    "Bir adet STL indir": "Download one STL",
    "Tüm parçalar seçili baskı alanına sığıyor.": "All parts fit the selected build volume.",
    "Baskı alanı": "Build volume",
    "Kenar payı": "Edge margin",
    "Her parça ayrı bir STL dosyasıdır. Renkler ve askı ipleri STL’ye dahil edilmez.": "Each part has its own STL file. Colors and hanging strings are excluded.",
    "Önizleme kalitesi STL dosyalarını etkilemez.": "Preview quality does not affect STL files.",
    "Seçimi kaldır": "Deselect all",
    "Tümünü seç": "Select all",
    "Ölçüler baskı yönünde X × Y × Z olarak gösterilir. Her satırdaki indirme düğmesi tek örnek verir. ZIP, seçilen adetlerin tamamını ve fotoğraflı proje dosyanı içerir.": "Dimensions are shown as X × Y × Z in print orientation. Each row downloads one copy. The ZIP includes all selected copies and the project file with photos.",
    "Prototip modeldir. Duy ve askı bağlantıları için fiziksel uyum, yük ve ısı dayanımı doğrulanmadı.": "Prototype only. The socket and suspension connections have not been tested for fit, load capacity or heat resistance.",
    "ZIP indir": "Download ZIP",
    "STL dosyaları hazırlanıyor": "Preparing STL files",
    "İptal": "Cancel",
    "STL birimi mm. Aynı isim grubundaki numaralar montaj sırasını gösterir.": "STL units are millimeters. Numbers within each group indicate assembly order.",
    "Çıta kanalları panel kenarlarını alır. Halka uçları ve merkez diski düz birleşir.": "Slide panel edges into the post grooves. The ring ends and center disc join flush.",
    "Duy deliği Ø ": "Socket hole Ø ",
    " mm. Kablo, ampul, duy ve ipler baskıya dahil değildir.": " mm. Cable, bulb, socket and strings are excluded from the print.",
    "Bu prototipte yük ve ısı dayanımı fiziksel olarak doğrulanmadı.": "This prototype has not been physically tested for load capacity or heat resistance.",
    "   [Baskı alanını aşıyor]": "   [Exceeds build volume]",
    "Proje.json": "Project.json",
    "Parca-listesi.txt": "Parts-list.txt",
    "İndirme tamamlanamadı": "Download failed",
    "STL çözünürlüğünü düşür veya daha az parça seçip tekrar dene.": "Lower the STL resolution or select fewer parts and try again.",
    "Süs {0} konumunu göster": "Locate ornament {0}",
    "{0}. süsü göster": "Show ornament {0}",
    "{0}. süs modeli": "Ornament {0} style",
    "{0}. çıta": "Post {0}",
    "Her çıta {0} eşit bölüme ayrıldı. Düz uçlardan birleştir.": "Each post is split into {0} equal sections. Join the flat ends.",
    "Uygulanan genişlik {0} mm. Süsler yan yana sığacak şekilde küçültülür. Askı deliği küçük süslerde sınırlanır.": "Actual width is {0} mm. Ornaments shrink to fit side by side. Smaller ornaments have a limited hole size.",
    "Panel {0} düzenle": "Edit panel {0}",
    "Panel {0}’den itibaren en fazla {1} fotoğraf seçebilirsin. Daha önceki bir panelden başla.": "From panel {0}, you can select up to {1} photos. Start at an earlier panel.",
    "Fotoğraf yükleniyor · {0} / {1}": "Loading photo · {0} / {1}",
    "Fotoğraf Panel {0}’e eklendi. Diğer paneller için yukarıdan bir numara seç.": "Photo added to panel {0}. Select another panel above to continue.",
    "{0} fotoğraf {1}–{2}. panellere yerleştirildi.": "Added {0} photos to panels {1}–{2}.",
    "{0} grubunu seç": "Select group {0}",
    "{0} parça baskı alanını aşıyor. Ölçüleri küçült, panel sayısını artır veya baskı alanını kontrol et.": "Parts outside the build volume: {0}. Reduce dimensions, increase the panel count or check the build volume.",
    "{0} parça": "{0} parts",
    "{0} parça seçildi": "Selected parts: {0}",
    "{0} STL dosyası ZIP olarak hazır": "ZIP ready. STL files: {0}"
  };
  const key = 'luma.language';
  const select = document.getElementById('language');
  function systemLanguage() {
    try {
      const tag = navigator.language || navigator.languages?.[0];
      return /^tr(?:[-_]|$)/i.test(tag) ? 'tr' : 'en';
    } catch {
      return 'en';
    }
  }
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'tr' || saved === 'en') select.value = saved;
  } catch {}
  let lang;
  function text(source, ...values) {
    const message = lang === 'en' ? english[source] ?? source : source;
    return message.replace(/\{(\d+)\}/g, (_, i) => values[i]);
  }
  // Remember only static interface labels, never project content or generated markup.
  const labels = [];
  for (const el of document.querySelectorAll('header *, main, main *')) {
    for (const attr of ['title', 'aria-label']) {
      const source = el.getAttribute(attr);
      if (source) labels.push(() => el.setAttribute(attr, text(source)));
    }
    if (el.id === 'title') continue;
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const source = node.data.trim();
      if (Object.hasOwn(english, source)) labels.push(() => node.data = text(source));
    }
  }
  function update() {
    lang = select.value === 'auto' ? systemLanguage() : select.value;
    document.documentElement.lang = lang;
    labels.forEach(render => render());
    document.getElementById('languageCode').textContent = lang.toUpperCase();
  }
  update();
  select.onchange = () => {
    try {
      localStorage.setItem(key, select.value);
    } catch {}
    update();
    document.dispatchEvent(new Event('luma-language'));
  };
  return { text, get lang() { return lang; } };
})();
const translate = I18n.text;
