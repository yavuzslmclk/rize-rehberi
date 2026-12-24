# Rize Rehberi: Denizden zirveye Rize

- **Canlı site:** https://yavuzslmclk.github.io/rize-rehberi/
- **GitHub deposu:** https://github.com/yavuzslmclk/rize-rehberi

CEN303 Web Mobil Programlama, final projesi. Hazırlayan: Yavuz Selim Çolak, 231401033

## Sitenin amacı

Rize’de gezilecek 34 yeri, bulundukları yüksekliğe göre tanıtan bir gezi rehberi. Yalnız turların uğradığı yerleri değil, Kalkandere’deki Çağlayan Şelalesi ya da Petran Yaylası gibi az bilinen 20 yeri de anlatır. Ana sayfa Türkiye haritasıyla açılır. Sayfa aşağı kaydıkça aynı ekrandaki harita Rize’ye yaklaşır, sonra denizdeki Kız Kalesi’nden 3.937 metredeki Kaçkar zirvesine kadar yukarı tırmanarak on beş durağı gezer. Haritadaki bir noktaya basınca harita aradaki durakları atlayıp doğrudan oraya uçar, uzun uzun kaydırmak gerekmez.

Renk paletindeki beş renk aynı zamanda haritanın yükseklik ölçeğidir: `#004E64` derin deniz, `#00A5CF` sığ deniz, `#9FFFCB` kıyı, `#25A18E` orman, `#7AE582` yayla.

Hiçbir çerçeve veya kütüphane kullanılmadı. Harita motoru da bu proje için saf JavaScript ve `<canvas>` ile yazıldı.

## Sayfalar

| Sayfa | İçerik |
| --- | --- |
| `index.html` | Kaydırmalı harita yolculuğu (noktaya basınca doğrudan gider), altı farklı yüksekliğin anlık havası, yöresel lezzetler |
| `yerler.html` | 34 yerin listesi; arama, tür, ilçe ve "az bilinen" süzgeci, sıralama |
| `yer.html?yer=…` | Bir yerin ayrıntısı: anlatım, yapılacaklar, ulaşım, ipucu, anlık hava, harita, yakınındakiler |
| `plan.html` | Plana eklenen yerler, haritadaki konumları, kişisel not, yazdırma |
| `iletisim.html` | Doğrulamalı iletişim formu, gönderilen mesajlar |
| `kaynaklar.html` | Bilgi, harita ve fotoğraf kaynakları ile lisansları |

## Çalıştırma

`index.html` çift tıklanarak açılabilir. Tarayıcılar `file://` üzerinden `fetch` isteğini engellediği için yalnız bu durumda `data.json` yerine aynı verinin `js/yedek-veri.js` kopyası yüklenir. Geliştirirken VS Code Live Server kullanılması önerilir.

## Gereksinimler nerede karşılandı?

### HTML

| Gereksinim | Nerede karşılandı |
| --- | --- |
| En az 3 ayrı sayfa | 6 sayfa: `index.html`, `yerler.html`, `yer.html`, `plan.html`, `iletisim.html`, `kaynaklar.html` |
| Ortak gezinme menüsü | Bütün sayfalarda aynı; `index.html`, 26. satır |
| Anlamsal etiketler | `header` 23, `nav` 26, `main` 41, `section` 42, `article` 65, `footer` 128. satır (`index.html`) |
| meta viewport | `index.html`, 5. satır |
| Doğrulama nitelikli form | `iletisim.html`, 47. satır (`required minlength`), 52. satır (`type="email"`), 68. satır (`minlength maxlength`) |
| Anlamlı alt metni | `index.html`, 67. satır; yer fotoğraflarınınki `data/data.json` içindeki `alt` alanından gelir |

### CSS

| Gereksinim | Nerede karşılandı |
| --- | --- |
| Tek harici stil dosyası | `css/style.css` |
| Flexbox | `css/style.css`, 118. satır |
| CSS Grid | `css/style.css`, 272. satır |
| En az iki kırılma noktası | `css/style.css`, 367 (1100 px), 374 (899 px) ve 399. satır (640 px) |
| Mobilde açılıp kapanan menü | `css/style.css`, 403. satır ve `js/ortak.js`, 224. satır |
| CSS değişkenleri | `css/style.css`, 41. satır; koyu tema 69. satır |
| Geçiş ve animasyon | `css/style.css`, 133. satır (`transition`), 175. satır (`@keyframes`) |
| :hover ve :focus | `css/style.css`, 156. satır (`:hover`), 186. satır (`:focus`), 106. satır (`:focus-visible`) |

### JavaScript: DOM ve olaylar

| Gereksinim | Nerede karşılandı |
| --- | --- |
| Harici .js, satır içi olay yok | `js/` klasörü; HTML içinde `onclick` benzeri nitelik yok |
| En az 3 farklı olay | `click` (`js/ortak.js`, 151), `input` (`js/yerler.js`, 85), `change` (`js/yerler.js`, 86), `submit` (`js/iletisim.js`, 84), `scroll` (`js/hikaye.js`, 198), `pointermove` (`js/harita.js`, 220), `keydown` (`js/ortak.js`, 240) |
| createElement ile dinamik öğeler | Yardımcı: `js/ortak.js`, 30. satır; kullanım: `js/ortak.js`, 206. satır, `js/hikaye.js`, 32. satır |
| Arama ve filtreleme | `js/yerler.js`, 28. satır (arama, tür, ilçe ve "az bilinen" süzgeci); sıralama 15. satır |
| classList ile görünüm değiştirme | `js/ortak.js`, 230. satır; `js/hikaye.js`, 174. satır |

### JavaScript: veri

| Gereksinim | Nerede karşılandı |
| --- | --- |
| fetch ve async/await | `js/ortak.js`, 119. satır (`data.json`) ve `js/hava.js`, 19. satır (Open-Meteo) |
| Yükleniyor ve hata durumları | `js/ortak.js`, 142. satır; hata kutusunda "Yeniden dene" düğmesi var |
| localStorage | Plan: `js/ortak.js`, 158. satır; tema: `js/tema.js`; not: `js/plan.js`, 71. satır; form taslağı: `js/iletisim.js`, 77. satır |

### JavaScript: form

| Gereksinim | Nerede karşılandı |
| --- | --- |
| preventDefault ile doğrulama | `js/iletisim.js`, 85. satır; kurallar 13. satır |
| Hata mesajı alanın yanında | `js/iletisim.js`, 28. satır |
| Başarılı gönderimde bildirim | `js/iletisim.js`, 100. satır |

### Güvenli kodlama

| Gereksinim | Nerede karşılandı |
| --- | --- |
| textContent kullanımı | `js/ortak.js`, 34. satır; `innerHTML` hiç kullanılmadı |
| API anahtarı | Yok. Open-Meteo anahtarsız çalışır |

### Kod yönetimi

| Gereksinim | Nerede karşılandı |
| --- | --- |
| Klasör yapısı | `css/`, `js/`, `img/`, `data/`, `fonts/` |

## Yeni yer nasıl eklenir?

`data/data.json` içindeki `yerler` dizisine bir nesne eklemek yeterli; liste, süzgeçler, harita işareti, ayrıntı sayfası ve yakındakiler bu veriden üretilir. Fotoğraf `img/yerler/` klasörüne 800 x 500 piksel konur. Sunucusuz açılışta da görünmesi için aynı nesne `js/yedek-veri.js` dosyasına da eklenir.

## Harita nasıl çalışıyor?

1. **İzdüşüm:** Enlem ve boylam, Web Mercator formülüyle 0-1 arası dünya koordinatına çevrilir (`js/harita.js`, 12. satır).
2. **Kamera:** Ekranın ortasındaki dünya noktası ve ölçekten oluşur. `kutuyaSigdir`, verilen bölgeyi kartın kaplamadığı boş alana oturtur (`js/harita.js`, 153. satır).
3. **Kaydırma:** Her karede ekranın ortasının hangi iki bölüm arasında kaldığı bulunur; 2,4 gibi bir sayı "2. bölümle 3. bölüm arasının %40’ı" demektir (`js/hikaye.js`, 116. satır).
4. **Uçuş:** Ara kamera, önce uzaklaşıp sonra yaklaşan van Wijk ve Nuij eğrisiyle hesaplanır (`js/harita.js`, 76. satır).
5. **Çizim:** Kabartma görüntüleri, göller, odak dışını karartan katman, sınırlar, adlar ve işaretler `<canvas>` üzerine sırayla çizilir (`js/harita.js`, 243. satır).

Hareketi azaltmayı seçmiş kullanıcılarda (`prefers-reduced-motion`) kamera uçmaz, doğrudan durağa geçer.

## Kullanılan API ve veriler

- **[Open-Meteo](https://open-meteo.com/):** anlık sıcaklık, hava ve rüzgâr. Anahtarsız, CC BY 4.0.
- **`data/data.json`:** yerlerin metinleri, koordinatları, yükseklikleri ve fotoğraf künyeleri. Bilgiler başta Vikipedi olmak üzere `kaynaklar.html` sayfasındaki kaynaklardan derlendi.
- **Kabartma görüntüleri (`img/harita/`):** [AWS Open Data Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) yükseklik verisi, sitenin paletiyle renklendirilip gölgelendirilerek üretildi.
- **Sınırlar ve göller:** [Natural Earth](https://www.naturalearthdata.com/), kamu malı.
- **Fotoğraflar:** Wikimedia Commons. Yazar ve lisanslar `kaynaklar.html` sayfasında ve her yerin ayrıntı sayfasında yazar. Çağlayan Şelalesi’nin ve Dev Çay Bardağı’nın fotoğraflarını ben sağladım. Açık lisanslı fotoğrafı bulunamayan Kıble Dağı için sitenin kendi haritası kullanıldı.
- **Koordinatlar:** Vikipedi ve [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları (ODbL).
- **Yazı tipi:** Google Fonts’taki Sofia Sans ailesi, `fonts/` klasöründen yüklenir (SIL OFL 1.1).

## Yapay zekâ ve hazır kaynak beyanı

Bu projede yapay zekâ aracı olarak **Claude (Anthropic)** kullanıldı.

- **Bana ait olanlar:** konu seçimi, "Türkiye haritasından başlayıp kaydırdıkça Rize’ye ve gezilecek yerlere inme" fikri, renk paleti, Kalkandere’deki Çağlayan Şelalesi’ni ve az bilinen yerleri ekleme kararı, Dev Çay Bardağı’nı ekleme ve haritadaki noktaya basınca doğrudan gitme isteği, Çağlayan Şelalesi ve Dev Çay Bardağı fotoğrafları.
- **Claude ile üretilenler:** HTML, CSS ve JavaScript kodu, sayfa tasarımı, yer metinlerinin derlenip yazılması, harita görüntülerinin hazırlanması, öbür fotoğrafların seçilmesi, testler ve bu README.
- **Esin kaynağı:** Kaydırdıkça ilerleyen harita fikri için [digidem/maplibre-storymap](https://github.com/digidem/maplibre-storymap) projesi incelendi. Kütüphane yasak olduğu için bu projenin kodu ve MapLibre kullanılmadı.
- **Tasarım kontrol listesi:** Erişilebilirlik ve arayüz kontrolleri için "ui-ux-pro-max" adlı açık kaynak yönerge dosyasından yararlanıldı.

## Ekran görüntüleri

Hava durumu görüntülerindeki değerler 18.12.2026, saat 19:30’da Open-Meteo’dan alındı.

| Sayfa | Masaüstü | Telefon |
| --- | --- | --- |
| Ana sayfa, açılış | <img src="img/ekran/masaustu-1-turkiye.webp" alt="Ana sayfa, açılış, masaüstü" width="560"> | <img src="img/ekran/telefon-1-turkiye.webp" alt="Ana sayfa, açılış, telefon" width="180"> |
| Rize iline iniş | <img src="img/ekran/masaustu-2-rize.webp" alt="Rize iline iniş, masaüstü" width="560"> | <img src="img/ekran/telefon-2-rize.webp" alt="Rize iline iniş, telefon" width="180"> |
| Bir durak | <img src="img/ekran/masaustu-3-durak.webp" alt="Bir durak, masaüstü" width="560"> | <img src="img/ekran/telefon-3-durak.webp" alt="Bir durak, telefon" width="180"> |
| Anlık hava | <img src="img/ekran/masaustu-4-hava.webp" alt="Anlık hava, masaüstü" width="560"> | <img src="img/ekran/telefon-4-hava.webp" alt="Anlık hava, telefon" width="180"> |
| Yerler | <img src="img/ekran/masaustu-5-yerler.webp" alt="Yerler, masaüstü" width="560"> | <img src="img/ekran/telefon-5-yerler.webp" alt="Yerler, telefon" width="180"> |
| Yer ayrıntısı | <img src="img/ekran/masaustu-6-ayrinti.webp" alt="Yer ayrıntısı, masaüstü" width="560"> | <img src="img/ekran/telefon-6-ayrinti.webp" alt="Yer ayrıntısı, telefon" width="180"> |
| Çağlayan Şelalesi | <img src="img/ekran/masaustu-11-caglayan.webp" alt="Çağlayan Şelalesi, masaüstü" width="560"> | <img src="img/ekran/telefon-11-caglayan.webp" alt="Çağlayan Şelalesi, telefon" width="180"> |
| Planım | <img src="img/ekran/masaustu-7-plan.webp" alt="Planım, masaüstü" width="560"> | <img src="img/ekran/telefon-7-plan.webp" alt="Planım, telefon" width="180"> |
| İletişim, form hataları | <img src="img/ekran/masaustu-8-iletisim.webp" alt="İletişim, form hataları, masaüstü" width="560"> | <img src="img/ekran/telefon-8-iletisim.webp" alt="İletişim, form hataları, telefon" width="180"> |
| Kaynaklar | <img src="img/ekran/masaustu-9-kaynaklar.webp" alt="Kaynaklar, masaüstü" width="560"> | <img src="img/ekran/telefon-9-kaynaklar.webp" alt="Kaynaklar, telefon" width="180"> |
| Koyu tema | <img src="img/ekran/masaustu-10-koyu-tema.webp" alt="Koyu tema, masaüstü" width="560"> | <img src="img/ekran/telefon-10-koyu-tema.webp" alt="Koyu tema, telefon" width="180"> |
