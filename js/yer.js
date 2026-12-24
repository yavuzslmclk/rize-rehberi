/* Bir yerin ayrıntı sayfası. Hangi yer olduğu adresten okunur: yer.html?yer=zilkale */

const yerDurumu = document.getElementById('yer-durumu');
const yerIcerigi = document.getElementById('yer-icerigi');
const YAKIN_SAYISI = 3;

const bul = (kimlik) => document.getElementById(kimlik);

/* ---------- Bölümler ---------- */

function basligiDoldur(yer, turler) {
  document.title = `${yer.ad} | Rize Rehberi`;
  bul('yer-adi').textContent = yer.ad;
  bul('yer-kunyesi').textContent = `${turler[yer.tur]}, ${yer.ilce}`;
  bul('yer-ozeti').textContent = yer.ozet;
  bul('yer-rakimi').textContent = rakimYaz(yer);
  bul('yer-az-bilinen').hidden = !yer.azBilinen;
  yerIcerigi.style.setProperty('--rakim-rengi', yukseklikRengi(yer.rakim));

  const resim = bul('yer-resmi');
  /* Dikey fotoğrafı olan yerde, kartlardaki kırpılmış hâli yerine tamamı gösterilir. */
  const tam = yer.gorselDikey ?? { adres: yer.gorsel, en: 800, boy: 500 };
  resim.fetchPriority = 'high';
  resim.src = tam.adres;
  resim.width = tam.en;
  resim.height = tam.boy;
  resim.alt = yer.alt;
  bul('yer-gorselleri').classList.toggle('dikey', Boolean(yer.gorselDikey));
  /* Fotoğrafı olmayan yerde yalnız canlı harita gösterilir, bütün genişliği kaplar. */
  resim.hidden = yer.gorselTuru === 'harita';
  bul('yer-gorselleri').classList.toggle('yalniz-harita', resim.hidden);
  bul('yer-resim-kaynagi').replaceChildren(
    yer.gorselTuru === 'harita' ? 'Bu yerin açık lisanslı fotoğrafı bulunamadı, yerine harita konuldu. ' : 'Fotoğraf: ',
    ...fotografKunyesi(yer.fotograf),
    '.'
  );
}

function metniDoldur(yer) {
  bul('yer-anlatimi').replaceChildren(...yer.anlatim.map((paragraf) => ogeYap('p', { metin: paragraf })));
  bul('yer-yapilacaklar').replaceChildren(...yer.yapilacaklar.map((madde) => ogeYap('li', { metin: madde })));
  bul('yer-ulasimi').textContent = yer.ulasim;
  bul('yer-ipucu').textContent = yer.ipucu;
  const kunye = [...yer.bilgiler, { baslik: 'İyi dönem', deger: yer.donem }];
  bul('yer-bilgileri').replaceChildren(...kunye.map(({ baslik, deger }) =>
    ogeYap('div', {}, [ogeYap('dt', { metin: baslik }), ogeYap('dd', { metin: deger })])));
  bul('yer-kaynaklari').replaceChildren('Bilgi: ', ...yer.kaynaklar.flatMap(({ ad, adres }, i) =>
    [i ? ', ' : '', ogeYap('a', { href: adres, metin: ad })]), '.');
}

function dugmeleriDoldur(yer) {
  bul('yer-dugmeleri').replaceChildren(
    planDugmesiYap(yer),
    ogeYap('a', {
      sinif: 'dugme dugme-ikincil',
      href: `https://www.google.com/maps/search/?api=1&query=${yer.enlem},${yer.boylam}`,
      target: '_blank',
      rel: 'noopener',
      metin: 'Yol tarifi al'
    }),
    ...(yer.durak ? [ogeYap('a', { sinif: 'dugme dugme-ikincil', href: `index.html#durak-${yer.id}`, metin: 'Yolculukta gör' })] : [])
  );
}

function haritayiKur(yer, yerler) {
  const harita = new Harita(bul('yer-harita'));
  harita.yerler = yerler;
  harita.etkinKimlik = yer.id;
  harita.etkinlik = 1;
  const odakla = () => {
    harita.boyutlandir();
    harita.kamerayiAyarla(harita.noktayaOdaklan(yer, 0.42, { x: 0, y: 0, en: harita.en, boy: harita.boy }));
  };
  new ResizeObserver(odakla).observe(harita.tuval);
  odakla();
  /* Haritadaki başka bir yere basınca onun sayfası açılır. */
  harita.tiklamayiDinle((secilen) => {
    if (secilen.id !== yer.id) location.href = yerAdresi(secilen);
  });
}

function yakindakileriDoldur(yer, yerler, turler) {
  const yakinlar = yerler
    .filter((diger) => diger.id !== yer.id)
    .map((diger) => ({ diger, km: kusUcusu(yer, diger) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, YAKIN_SAYISI);
  bul('yer-yakinlari').replaceChildren(...yakinlar.map(({ diger, km }) =>
    yerKartiYap(diger, turler, `${turler[diger.tur]}, kuş uçuşu ${km < 10 ? km.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : sayiYaz(km)} km`)));
}

/* Yerler yükseklik sırasında dizili; önceki daha alçak, sonraki daha yüksek. */
function komsulariDoldur(yer, yerler) {
  const sirali = [...yerler].sort((a, b) => a.rakim - b.rakim || a.ad.localeCompare(b.ad, 'tr'));
  const i = sirali.findIndex(({ id }) => id === yer.id);
  const baglantiYap = (komsu, yon) => komsu && ogeYap('a', { href: yerAdresi(komsu), sinif: `komsu komsu-${yon}` }, [
    ogeYap('span', { metin: yon === 'alcak' ? 'Biraz aşağısı' : 'Biraz yukarısı' }),
    ogeYap('strong', { metin: komsu.ad }),
    ogeYap('span', { metin: rakimYaz(komsu) })
  ]);
  bul('yer-komsulari').replaceChildren(...[baglantiYap(sirali[i - 1], 'alcak'), baglantiYap(sirali[i + 1], 'yuksek')].filter(Boolean));
}

/* Haritayı, ekrana yaklaşınca kurar. Telefonda harita fotoğrafın altında kaldığı için
   sayfa açılırken çizilmez, fotoğraf ve metin daha çabuk görünür. */
function haritayiGorununceKur(yer, yerler) {
  const gozcu = new IntersectionObserver((girdiler) => {
    if (!girdiler.some(({ isIntersecting }) => isIntersecting)) return;
    gozcu.disconnect();
    haritayiKur(yer, yerler);
  }, { rootMargin: '150px' });
  gozcu.observe(bul('yer-harita'));
}

async function havayiDoldur(yer) {
  const kutu = bul('yer-havasi');
  kutu.textContent = 'Hava durumu yükleniyor…';
  try {
    const [anlik] = await havaGetir([yer]);
    kutu.replaceChildren(
      ogeYap('strong', { metin: `${sayiYaz(anlik.temperature_2m)}°` }),
      ogeYap('span', { metin: `${havaAciklamasi(anlik.weather_code)}, rüzgâr ${sayiYaz(anlik.wind_speed_10m)} km/sa` })
    );
  } catch (hata) {
    const dugme = ogeYap('button', { type: 'button', sinif: 'dugme dugme-ikincil dugme-kucuk', metin: 'Yeniden dene' });
    dugme.addEventListener('click', () => havayiDoldur(yer));
    kutu.replaceChildren(ogeYap('span', { metin: 'Hava durumu alınamadı.' }), dugme);
  }
}

/* ---------- Başlatma ---------- */

async function yerSayfasiniBaslat() {
  durumGoster(yerDurumu, 'yukleniyor', 'Yer yükleniyor…');
  try {
    const { yerler, turler } = await veriGetir();
    const yer = yerler.find(({ id }) => id === new URLSearchParams(location.search).get('yer'));
    if (!yer) {
      durumGoster(yerDurumu, 'hata', 'Bu adreste bir yer yok. Bağlantı eksik ya da yanlış olabilir.');
      yerDurumu.append(ogeYap('a', { sinif: 'dugme', href: 'yerler.html', metin: 'Bütün yerleri gör' }));
      return;
    }
    durumGoster(yerDurumu, 'bitti');
    yerIcerigi.hidden = false;
    basligiDoldur(yer, turler);
    metniDoldur(yer);
    dugmeleriDoldur(yer);
    yakindakileriDoldur(yer, yerler, turler);
    komsulariDoldur(yer, yerler);
    haritayiGorununceKur(yer, yerler);
    havayiDoldur(yer);
  } catch (hata) {
    durumGoster(yerDurumu, 'hata', 'Yer bilgisi yüklenemedi. İnternet bağlantını kontrol edip yeniden dene.', yerSayfasiniBaslat);
  }
}

yerSayfasiniBaslat();
