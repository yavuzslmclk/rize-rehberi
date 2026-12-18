/* Ana sayfadaki "aynı anda altı ayrı hava" listesi. */

const HAVA_NOKTALARI = [
  { ad: 'Kaçkar zirvesi', rakim: 3937, enlem: 40.8356, boylam: 41.1614 },
  { ad: 'Ovit Yaylası', rakim: 2640, enlem: 40.6244, boylam: 40.8238 },
  { ad: 'Pokut Yaylası', rakim: 2032, enlem: 40.9631, boylam: 41.0253 },
  { ad: 'Ayder Yaylası', rakim: 1350, enlem: 40.95, boylam: 41.0833 },
  { ad: 'Zilkale', rakim: 750, enlem: 40.959, boylam: 40.9622 },
  { ad: 'Rize sahili', rakim: 5, enlem: 41.03, boylam: 40.52 }
];

const havaListesi = document.getElementById('hava-listesi');
const havaDurumu = document.getElementById('hava-durumu');
const havaSaati = document.getElementById('hava-saati');

function havaSatiriYap(nokta, anlik) {
  const satir = ogeYap('li', { sinif: 'hava-satiri' }, [
    ogeYap('span', { sinif: 'hava-ad', metin: nokta.ad }),
    ogeYap('span', { sinif: 'hava-rakim', metin: `${sayiYaz(nokta.rakim)} m` }),
    ogeYap('span', { sinif: 'hava-aciklama', metin: `${havaAciklamasi(anlik.weather_code)}, rüzgâr ${sayiYaz(anlik.wind_speed_10m)} km/sa` }),
    ogeYap('strong', { sinif: 'hava-derece', metin: `${sayiYaz(anlik.temperature_2m)}°` })
  ]);
  satir.style.setProperty('--rakim-rengi', yukseklikRengi(nokta.rakim));
  return satir;
}

async function havayiGoster() {
  durumGoster(havaDurumu, 'yukleniyor', 'Hava durumu yükleniyor…');
  havaListesi.replaceChildren();
  try {
    const sonuclar = await havaGetir(HAVA_NOKTALARI);
    havaListesi.append(...sonuclar.map((anlik, i) => havaSatiriYap(HAVA_NOKTALARI[i], anlik)));
    havaSaati.textContent = `Saat ${sonuclar[0].time.slice(11)} değerleri.`;
    durumGoster(havaDurumu, 'bitti');
  } catch (hata) {
    durumGoster(havaDurumu, 'hata', 'Hava durumu alınamadı. Bağlantını kontrol edip yeniden dene.', havayiGoster);
  }
}

/* İstek, bölüm ekrana yaklaşınca gönderilir; hikâyeyi açan herkese gereksiz yük olmaz. */
const havaGozcusu = new IntersectionObserver((girdiler) => {
  if (!girdiler.some((girdi) => girdi.isIntersecting)) return;
  havaGozcusu.disconnect();
  havayiGoster();
}, { rootMargin: '600px' });
havaGozcusu.observe(document.getElementById('hava'));
