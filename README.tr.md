# Luma

[English](README.md) · **Türkçe** · [Luma’yı aç](https://e-caliskan.github.io/luma/)

Luma ile tarayıcıda avize tasarlayabilir, parçaları 3D baskı için STL olarak indirebilirsiniz. Kavisli panellerin her birine farklı bir litofan fotoğrafı yerleştirip avizeyi döndürerek görsellerin birleşim yerlerini inceleyebilirsiniz.

## Altı panelli bir avize tasarlayın

1. Tam daire için altı panel seçin. Her panel 60° yer kaplar. Çapı ve yüksekliği milimetre cinsinden ayarlayın.
2. Bir desen seçin veya litofan moduna geçin. Her panele ayrı bir fotoğraf ekleyin. Modeli döndürürken takılma olursa önizleme kalitesini düşürün.
3. Sarkıt süsleri düzenleyin. Yazıcının baskı alanını girerken tabla kenar payını hesaba katın. Örneğin 220 mm genişliğindeki bir tablada iki yandan 3’er mm pay bıraktığınızda 214 mm kullanılabilir alan kalır.
4. Tasarımı daha sonra düzenlemek için projeyi JSON olarak kaydedin. Baskı için gereken parçaları seçip STL dosyalarını tek tek veya ZIP arşivi halinde indirin.
5. STL dosyalarını dilimleyicide milimetre birimiyle açın. Tüm parçaları basmadan önce yönlerini ve katman önizlemesini kontrol edin.

## Litofan önizlemesi

Sağ üstte **Litofan** seçeneğini açın. **Görünürlük → Paneller** altında bir panel adına tıklayın. **Işık** düğmesini kapatıp paneli yandan inceleyin. Düğmeyi tekrar açtığınızda ışığın aynı kabartmadan nasıl geçtiğini görebilirsiniz. Tek panelde **Yüksek** önizleme kalitesi, STL için üretilen üçgenlerin tamamını kullanır. Diğer kalitelerde ve toplu görünümde performans için üçgen sayısı sınırlanır.

Tek panelde kabartmaya tıkladığınızda duvar kalınlığını, ışık kaynağının merkezinden gelen ışının plastik içinde aldığı yolu ve bu ışının tahmini geçirgenliğini görürsünüz. Eğik ışınlarda kalınlık ve yol farklı olabilir. Simülasyon, ampulün üç noktasından gelen ışınların plastik içindeki yollarını hesaplar. Tek panelde ve ayrılmış parçalarda ışık panelin arkasında ortalanır. Birleşik görünümde avizedeki ampulün konumu kullanılır.

Litofan ayarlarından ışık şiddetini, rengini ve filament opaklığını değiştirin. Yüzdeler varsayılan ayara göredir. Işık kaybı yaklaşık olarak hesaplanır. Model, belirli bir filament için kalibre edilmemiştir ve baskı katmanlarındaki saçılmayı hesaba katmaz. Simülasyon ayarları STL ve proje dosyasını değiştirmez.

## Fotoğraf panelini katman katman inceleme

Fotoğraf yüklü bir paneli tek başına açın ve parça adının yanındaki **Katmanlar** düğmesine basın. Katman yüksekliği başlangıçta 0,12 mm’dir. Sağdaki iki tutamacı sürükleyin veya doğrudan katman numaralarını yazın. Numaraların altında tabladan ölçülen yükseklik görünür. **Tek katman** seçili üst katmanı üstten gösterir. Tutamaç üzerinde fare tekerleğiyle veya tutamaç seçiliyken yön tuşlarıyla ilerleyebilirsiniz.

Kesitler, STL geometrisinin her katmanın orta yüksekliğinde kesilmesiyle hesaplanır. Son katman panel yüksekliğinde biter. Geniş aralıklarda üst katmanın altındaki bölüm, performans için kesilmiş gövde olarak çizilir. Bu görünüm nozül yolları ve dolgu deseni üretmez. Katman yüksekliği sadece önizlemeyi etkiler.

## Gizli montaj geçmeleri

**Bağlantı parçaları → Gizli montaj geçmeleri** yeni tasarımlarda açıktır. Daha önce kaydedilen projelerde eski düz uçları korumak için kapalıdır. Geçme ayarını değiştirdiğinizde birbirine oturan parçaları aynı ayarlarla yeniden dışa aktarın.

1. **Geçme testini indir** ile kısa örnekleri alın. Halka örneğini iki kez basın. Uçları yukarıdan birbirine geçirin, çıtayı ortak yuvaya oturtun ve paneli kanalında deneyin. Sıkıysa **Geçme payı** değerini artırın. Gevşekse azaltın.
2. Alt ve üst halkaları STL yönünde, yuvalar yukarı bakacak şekilde basın. Kırlangıç kuyruğu geçmeler düz tabandan başlar. Üst halkayı birleştirirken kolları da duy yuvasına yukarıdan geçirin.
3. Bölünmüş çıtalarda 20 mm’lik pimi her iki parçaya 10’ar mm sokun. Çıtaları alt halkaya yerleştirin, panelleri kanallardan aşağı kaydırın. Üst halkayı ters çevirip çıtalara oturtun.

Geçmeler montajı hizalar. Önce yapıştırmadan deneyin. Bağlantıların yük ve ısı dayanımı fiziksel olarak doğrulanmadı. Prototipi yalnızca bu geçmelere güvenerek asmayın.

Geometri, litofan ve katman testleri için proje dizininde `node --test tests/*.test.cjs` çalıştırın.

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
