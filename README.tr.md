# Luma

[English](README.md) · **Türkçe** · [Luma’yı aç](https://e-caliskan.github.io/luma/)

Luma ile tarayıcıda avize tasarlayabilir, parçaları 3D baskı için STL olarak indirebilirsiniz. Kavisli panellerin her birine farklı bir litofan fotoğrafı yerleştirip avizeyi döndürerek görsellerin birleşim yerlerini inceleyebilirsiniz.

## Altı panelli bir avize tasarlayın

1. Tam daire için altı panel seçin. Her panel 60° yer kaplar. Çapı ve yüksekliği milimetre cinsinden ayarlayın.
2. Bir desen seçin veya litofan moduna geçin. Her panele ayrı bir fotoğraf ekleyin. Modeli döndürürken takılma olursa önizleme kalitesini düşürün.
3. Sarkıt süsleri düzenleyin. Yazıcının baskı alanını girerken tabla kenar payını hesaba katın. Örneğin 220 mm genişliğindeki bir tablada iki yandan 3’er mm pay bıraktığınızda 214 mm kullanılabilir alan kalır.
4. Tasarımı daha sonra düzenlemek için projeyi JSON olarak kaydedin. Baskı için gereken parçaları seçip STL dosyalarını tek tek veya ZIP arşivi halinde indirin.
5. STL dosyalarını dilimleyicide milimetre birimiyle açın. Tüm parçaları basmadan önce yönlerini ve katman önizlemesini kontrol edin.

## Baskı ayarları

**Nozzle çapı** ve **En ince panel bölgesi** yeni projelerde 0,4 mm’dir. Seçtiğiniz nozzle çapı (0,2 / 0,4 / 0,6 / 0,8 mm) panel kalınlığının alt sınırını belirler. Kalınlık önceki alt sınırdaysa yeni sınıra geçer. Elle seçtiğiniz daha yüksek kalınlıklar korunur. Kaydedilmiş projeler kendi kalınlıklarıyla açılır.

**STL çözünürlüğü** panel yüzeyindeki örnekleme aralığıdır. Baskı ayarlarında veya STL indirme ekranında 0,01 ile 1 mm arasında 0,01 mm adımlarla değiştirin. Varsayılan değer 0,5 mm’dir. Aralık küçüldükçe dosya büyür. Kaydırıcının altında panel başına dosya boyutunu görebilirsiniz. 400 MB ve üzerindeki panelleri masaüstü Chrome veya Edge’de her panelin kendi indirme düğmesiyle ayrı ayrı kaydedin.

## Panelden test baskısı alma

1. **Baskı ayarları → Panel test baskısı** seçeneğini açın. Tek bir paneli incelerken **Test baskısı** düğmesini de kullanabilirsiniz.
2. Üst sıradan paneli seçin. Kutuyu sürükleyin, köşelerinden boyutlandırın veya ölçüleri milimetreyle girin. **Soldan** ve **Üstten** değerleri kutunun sol üst köşesini belirler. Genişlik panelin yayı boyunca ölçülür.
3. **STL olarak indir** ile yalnızca seçili bölgeyi kaydedin. Dosya adı panel numarasını, boyutları ve konumu içerir. Parçayı dik basın.

Örnek panelin kavisini, desen ölçeğini, kalınlık ayarlarını ve STL çözünürlüğünü korur. Çerçeve yalnızca seçime giren yerlerde bulunur. Test baskısı projeyi değiştirmez.

## Litofan önizlemesi

Sağ üstte **Litofan** seçeneğini açın. **Görünürlük → Paneller** altında bir panel adına tıklayın. **Işık** düğmesini kapatıp paneli yandan inceleyin. Düğmeyi tekrar açtığınızda ışığın aynı kabartmadan nasıl geçtiğini görebilirsiniz. Normal görünüm ışık kaybını yerel kalınlıktan tahmin eder. Her iki görünümde de incelen bölgeler daha çok ışık geçirir.

Tek panelde **Yüksek** kalite ve katman görünümü, çok yoğun modellerde yaklaşık iki milyon yüzey örneğiyle sınırlıdır. Bu durumda çözünürlük ayarının altında bir uyarı görünür. STL dosyası seçilen aralıkla üretilir.

Tek panelde kabartmaya tıkladığınızda duvar kalınlığını, ışık kaynağının merkezinden gelen ışının plastik içinde aldığı yolu ve bu ışının tahmini geçirgenliğini görürsünüz. Eğik ışınlarda kalınlık ve yol farklı olabilir. Simülasyon, ampulün üç noktasından gelen ışınların plastik içindeki yollarını hesaplar. Tek panelde ve ayrılmış parçalarda ışık panelin arkasında ortalanır. Birleşik görünümde avizedeki ampulün konumu kullanılır.

Litofan ayarlarında ışık şiddeti, renk ve filament opaklığı yalnızca önizlemeyi etkiler. Opaklığı %100’de bıraktığınızda simülasyon, etkin profilin ölçümlerini veya profil yoksa varsayılan ışık kaybı modelini kullanır. 4 mm’den uzun ışık yollarında son iki ölçümden tahmin yapılır. Baskı katmanlarındaki saçılma modellenmez.

## Fotoğrafı döndürme ve kırpma

**Panel desenleri → Panelleri düzenle** bölümünde fotoğraflı bir panel seçin. Fotoğrafın altındaki oklarla 90° sola veya sağa döndürün. Yanlarındaki düğmelerle yatay veya dikey çevirin. Ufku düzeltmek için **İnce döndürme** ayarını kullanın.

Yeni fotoğraflarda **Sığdır** seçilidir. Fotoğrafın tamamı çerçevenin ve çıta kanallarının içinde kalan görünür alana yerleşir. Fotoğrafla bu alanın oranları farklıysa iki kenarda açık renkli boşluk kalır. **Doldur** boşlukları gidermek için fotoğrafın kenarlarını kırpar. İki düğme de fotoğrafı ortalar ve döndürme açısını koruyarak yakınlaştırmayı 1× yapar. Panoramik yayma, tüm panellerin görünür alanlarını birlikte doldurur.

**Kırp** düğmesi fotoğrafın tamamını renkli gösterir. Çerçeveyi sürükleyin veya köşelerinden boyutlandırın. Çerçevenin iç alanının en-boy oranı korunur. **Bitti** ile litofan görünümüne dönün. Bu görünümde fotoğrafı sürükleyebilir ve tekerlekle 8 kata kadar yakınlaştırabilirsiniz.

Araç çubuğunun sonundaki düğme yönü ve kadrajı sıfırlar. Ton ayarları ve panel yazısı korunur. **Uygula** ile değişiklikleri projeye aktarın. Proje dosyası, fotoğrafı ve düzenleme ayarlarını ayrı sakladığından kırpılan alanları daha sonra geri getirebilirsiniz.

## Fotoğraftaki ton geçişlerini düzenleme

**Panel desenleri → Panelleri düzenle** bölümünde fotoğrafı seçin. Tek fotoğraf panelini incelerken **Litofan ayarları → Fotoğraf ve STL** altında aynı ayarlara ulaşabilirsiniz. Değişiklikler seçili panelin kabartmasına, katman kesitlerine ve STL dosyasına yansır.

- **Gamma** orta tonların kalınlığını değiştirir. 1,00’ın üzerinde orta tonlar incelip daha çok ışık geçirir. Siyah ve beyazın kalınlık sınırları korunur.
- **Akıllı yumuşatma** komşu yüzeylerdeki küçük kalınlık farklarını azaltırken belirgin kenarları korur. Ayrıntı kaybını kontrol etmek için düşük bir değerle başlayın.

Eski projeler gamma 1,00 ve yumuşatma %0 ile açılır. Profil uygulanmadığı sürece bu değerler mevcut geometriyi korur.

## Filament kalibrasyonu

1. **Panel desenleri → Filament kalibrasyonu → Test parçasını indir** yoluyla STL’yi alın. 100 × 4 × 20 mm boyutundaki parçayı panelle aynı filament ve dilimleyici ayarlarını kullanarak dik basın. Her biri 10 mm genişliğindeki on basamağın kalınlıkları 0,4 mm’den 4,0 mm’ye çıkar.
2. Işığı ve sensörü sabitleyin, çevreden gelen ışığı engelleyin. Önce parça olmadan ölçün. Ardından parçayı kaydırarak her basamağın ortasından geçen ışığı ölçün. Aynı birimi kullanın. Yüzde giriyorsanız parçasız ölçüme 100 yazın. Değerlerin tümü pozitif olmalı ve kalınlık arttıkça azalmalıdır.
3. Profile ad verip **Profili uygula** düğmesine basın. Luma tüm panellerde ölçülen geçirgenliğe göre gri tonları seçtiğiniz kalınlık sınırları arasında yeniden dağıtır. Profil projeyle birlikte kaydedilir. Başka bir projede kullanmak için **Profili indir** ve **Profil aç** düğmelerini kullanın. **Profili kaldır** varsayılan hesaba döner.

## Fotoğraf panelini katman katman inceleme

Fotoğraf yüklü bir paneli tek başına açın ve parça adının yanındaki **Katmanlar** düğmesine basın. Katman yüksekliği başlangıçta 0,12 mm’dir. Sağdaki iki tutamacı sürükleyin veya doğrudan katman numaralarını yazın. Numaraların altında tabladan ölçülen yükseklik görünür. **Tek katman** seçili üst katmanı üstten gösterir. Tutamaç üzerinde fare tekerleğiyle veya tutamaç seçiliyken yön tuşlarıyla ilerleyebilirsiniz.

Kesitler, STL geometrisinin her katmanın orta yüksekliğinde kesilmesiyle hesaplanır. Son katman panel yüksekliğinde biter. Geniş aralıklarda üst katmanın altındaki bölüm, performans için kesilmiş gövde olarak çizilir. Bu görünüm nozül yolları ve dolgu deseni üretmez. Katman yüksekliği sadece önizlemeyi etkiler.

## İki parçalı dikey çıtalar

**Görünürlük → Çıtalar** altında bir iç veya dış çıta seçin. **İki yarıyı indir** aynı numaralı iki STL’yi tek ZIP dosyasında verir. Yanındaki indirme simgesi yalnızca seçili yarıyı indirir. Tam proje arşivinde çiftler `02-Citalar` klasöründedir.

**Bağlantı parçaları → Çıta kenarları** altında uzun kenarlar için **Pah (30°)** veya **Radyüs** seçin. Pah yüksekliği varsayılan olarak 1,6 mm’dir. Açı dikey baskı ekseninden ölçülür. Radyüs için çapı girin. Örneğin Ø 4 mm, 2 mm yarıçap verir. Tam yuvarlatma ilk katmanlarda destek gerektirebilir. **30° taban pahı** seçeneğiyle yay, tablaya yakın kısımda düz bir pahlı yüzeye bağlanır. Çıta kesiti ölçüyü sınırlarsa uygulanan iç ve dış ölçüler ayarın altında görünür.

1. İç ve dış çıtayı STL’deki yönlerinde, düz sırtları tablaya gelecek şekilde yatay basın. Çıkıntı ve yuvalar yukarı bakar. Önce **Bağlantı parçaları → Geçme testini indir** ile kısa örnekleri deneyin.
2. İç çıtadaki kılavuzları dış çıtadaki yuvalara oturtun. Uçların aynı hizada olduğunu ve panelin iki yandaki kanallarda serbestçe kaydığını kontrol edin. Gerekirse **Geçme payı** ayarını değiştirip iki parçayı yeniden üretin.
3. Parçaları ayırıp düz birleşim yüzeylerine ince bir kat yapıştırıcı sürün. Kanallara ve pim yuvalarına taşırmadan birleştirin. Yapıştırıcı sertleşene kadar uçları hizada tutun.

**Uzun çıtaları otomatik böl** açıkken tabla kenar payı düşüldükten sonra X veya Y yönüne sığmayan çıtalar eşit uzunluklara bölünür. Her bölüm için ayrı bir iç ve dış parça üretilir. Gizli montaj geçmeleri açıksa boy ekleri için ayrıca düz pim verilir.

## Gizli montaj geçmeleri

**Bağlantı parçaları → Gizli montaj geçmeleri** yeni tasarımlarda açıktır. Daha önce kaydedilen projelerde eski düz uçları korumak için kapalıdır. Geçme ayarını değiştirdiğinizde birbirine oturan parçaları aynı ayarlarla yeniden dışa aktarın.

1. **Geçme testini indir** ile kısa örnekleri alın. Halka örneğini iki kez basın. Uçları yukarıdan birbirine geçirin, çıtayı ortak yuvaya oturtun ve paneli kanalında deneyin. Sıkıysa **Geçme payı** değerini artırın. Gevşekse azaltın.
2. Alt ve üst halkaları STL yönünde, yuvalar yukarı bakacak şekilde basın. Kırlangıç kuyruğu geçmeler düz tabandan başlar. Üst halkayı birleştirirken kolları da duy yuvasına yukarıdan geçirin.
3. Boy eklerinde 20 mm’lik düz pimi dış çıtaların uçlarındaki kanallara 10’ar mm sokun. Çıtaları alt halkaya yerleştirin, panelleri kanallardan aşağı kaydırın. Üst halkayı ters çevirip çıtalara oturtun.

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
| `photo-editor.js` | Panel fotoğrafını döndürme, çevirme ve kırpma |
| `tones.js`, `calibration.js` | Ton düzeltme, yumuşatma ve filament profili |
| `lithophane.js`, `slicer.js` | Işık geçirgenliği ve katman kesitleri |
| `preview.js`, `export.js` | 3D önizleme, STL ve ZIP çıktıları |
| `panel-test.js` | Panelden test baskısı için bölge seçimi |
| `vendor/` | Kütüphaneler ve lisansları |
