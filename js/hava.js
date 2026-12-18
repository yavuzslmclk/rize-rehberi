/* Hava servisi: Open-Meteo'dan (anahtarsız, ücretsiz API) anlık hava bilgisini çeker.
   Ana sayfadaki liste (hava-listesi.js) ve ayrıntı sayfası (yer.js) bunu kullanır. */

/* Dünya Meteoroloji Örgütü hava kodları. */
function havaAciklamasi(kod) {
  if (kod === 0) return 'Açık';
  if (kod <= 2) return 'Parçalı bulutlu';
  if (kod === 3) return 'Kapalı';
  if (kod <= 48) return 'Sisli';
  if (kod <= 57) return 'Çiseliyor';
  if (kod <= 67) return 'Yağmurlu';
  if (kod <= 77) return 'Kar yağıyor';
  if (kod <= 82) return 'Sağanak yağmurlu';
  if (kod <= 86) return 'Kar sağanağı';
  return 'Gök gürültülü';
}

/* Verilen noktaların havasını, her birinin kendi yüksekliğine göre getirir. */
async function havaGetir(noktalar) {
  const birlestir = (alan) => noktalar.map((nokta) => nokta[alan]).join(',');
  const sorgu = new URLSearchParams({
    latitude: birlestir('enlem'),
    longitude: birlestir('boylam'),
    elevation: birlestir('rakim'),
    current: 'temperature_2m,weather_code,wind_speed_10m',
    timezone: 'Europe/Istanbul'
  });
  const yanit = await fetch(`https://api.open-meteo.com/v1/forecast?${sorgu}`, { signal: AbortSignal.timeout(10000) });
  if (!yanit.ok) throw new Error(`Hava servisi ${yanit.status} döndürdü`);
  const sonuc = await yanit.json();
  /* Servis tek nokta için nesne, birden çok nokta için dizi döndürüyor. */
  return [].concat(sonuc).map(({ current }) => current);
}
