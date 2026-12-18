# Luma

[English](README.md) · **Türkçe** · [Luma’yı aç](https://e-caliskan.github.io/luma/)

Luma ile tarayıcıda avize tasarlayabilir, parçaları 3D baskı için STL olarak indirebilirsiniz. Kavisli panellerin her birine farklı bir litofan fotoğrafı yerleştirip avizeyi döndürerek görsellerin birleşim yerlerini inceleyebilirsiniz.

## Altı panelli bir avize tasarlayın

1. Tam daire için altı panel seçin. Her panel 60° yer kaplar. Çapı ve yüksekliği milimetre cinsinden ayarlayın.
2. Bir desen seçin veya litofan moduna geçin. Her panele ayrı bir fotoğraf ekleyin. Modeli döndürürken takılma olursa önizleme kalitesini düşürün.
3. Sarkıt süsleri düzenleyin. Yazıcının baskı alanını girerken tabla kenar payını hesaba katın. Örneğin 220 mm genişliğindeki bir tablada iki yandan 3’er mm pay bıraktığınızda 214 mm kullanılabilir alan kalır.
4. Tasarımı daha sonra düzenlemek için projeyi JSON olarak kaydedin. Baskı için gereken parçaları seçip STL dosyalarını tek tek veya ZIP arşivi halinde indirin.
5. STL dosyalarını dilimleyicide milimetre birimiyle açın. Tüm parçaları basmadan önce yönlerini ve katman önizlemesini kontrol edin.

## Yerel kurulum

Uygulama statik bir web sitesi olarak çalışır. Yazı tipleri ve kütüphaneler projeye dahildir. Derleme gerekmez. Git ve Python 3 kuruluysa aşağıdaki komutları çalıştırın.

```sh
git clone https://github.com/e-caliskan/luma.git
cd luma
python -m http.server 8000 --bind 127.0.0.1
```

WebGL destekli bir tarayıcıda [localhost:8000](http://localhost:8000/) adresini açın. Windows’ta `python` komutu bulunamazsa `py` kullanabilirsiniz.

## Proje yapısı

| Dosyalar | İşlev |
| --- | --- |
| `index.html`, `style.css` | Arayüz ve sayfa düzeni |
| `app.js`, `i18n.js` | Proje ayarları, Türkçe ve İngilizce metinler |
| `geometry.js`, `patterns.js` | Parça geometrisi ve yüzey desenleri |
| `preview.js`, `export.js` | 3D önizleme, STL ve ZIP çıktıları |
| `vendor/` | Kütüphaneler ve lisansları |
