/* Ana sayfadaki kaydırmalı harita hikâyesi.
   Sayfa aşağı kaydıkça hangi bölümün ekranın ortasında olduğu hesaplanır,
   harita kamerası ve yükseklik göstergesi o konuma göre ara değer alır. */

const TURKIYE_KUTUSU = [25.6, 35.7, 44.9, 42.2]; /* batı, güney, doğu, kuzey */
const RIZE_KUTUSU = [40.3, 40.5, 41.42, 41.36];
const EN_YUKSEK = 3937;
const KISA_YOL_SURESI = 1600; /* haritadan bir durağa doğrudan uçuşun süresi, ms */

const hikayeBolumu = document.getElementById('hikaye');
const duraklarKutusu = document.getElementById('duraklar');
const durumKutusu = document.getElementById('hikaye-durumu');
const altimetre = document.getElementById('altimetre');
const altimetreDeger = document.getElementById('altimetre-deger');
const altimetreCubuk = document.getElementById('altimetre-cubuk');
const altimetreIbre = document.getElementById('altimetre-ibre');

const harita = new Harita(document.getElementById('harita'));
const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)');

let bolumler = []; /* { oge, rakim, yerKimligi, kamera } */
let ucuslar = [];
let konum = 0; /* ekranda gösterilen bölüm konumu, ör. 2.4 = 2 ile 3 arasında */
let hedefKonum = 0;
let oncekiZaman = 0;
let kareBekliyor = false;
let gosterilenMetre = 0;
let kisaYol = null; /* haritadan seçilen durağa doğrudan uçuş: { ucus, baslangic, hedef, oncekiMetre } */

/* ---------- Durak kartları ---------- */

function durakKartiYap(yer) {
  const baslikKimligi = `baslik-${yer.id}`;
  const resim = ogeYap('img', { src: yer.gorsel, alt: yer.alt, width: 800, height: 500, loading: 'lazy' });
  const ayrinti = ogeYap('a', { sinif: 'dugme dugme-ikincil', href: yerAdresi(yer), metin: 'Ayrıntılar' });
  ayrinti.setAttribute('aria-label', `Ayrıntılar: ${yer.ad}`);

  const kart = ogeYap('div', { sinif: 'kart' }, [
    resim,
    ogeYap('div', { sinif: 'kart-govde' }, [
      ogeYap('h2', { id: baslikKimligi, metin: yer.ad }),
      ogeYap('p', { sinif: 'kart-kunye', metin: `${yer.ilce}, ${rakimYaz(yer)}` }),
      ogeYap('p', { metin: yer.ozet }),
      yer.azBilinen && ogeYap('p', { sinif: 'az-bilinen', metin: 'Az bilinen' }),
      ogeYap('div', { sinif: 'kart-dugmeler' }, [planDugmesiYap(yer), ayrinti])
    ])
  ]);
  kart.style.setProperty('--rakim-rengi', yukseklikRengi(yer.rakim));
  return ogeYap('article', { sinif: 'bolum durak', id: `durak-${yer.id}`, 'aria-labelledby': baslikKimligi }, kart);
}

/* ---------- Yükseklik göstergesi ---------- */

const cubukKonumu = (metre) => `${(sinirla(metre / EN_YUKSEK, 0, 1) * 100).toFixed(2)}%`;

function altimetreDuraklariniEkle(duraklar) {
  duraklar.forEach((yer) => {
    const baglanti = ogeYap('a', {
      href: `#durak-${yer.id}`,
      sinif: 'altimetre-durak',
      title: yer.ad,
      'aria-label': `${yer.ad}, ${rakimYaz(yer)}`
    });
    baglanti.dataset.kimlik = yer.id;
    baglanti.style.bottom = cubukKonumu(yer.rakim);
    altimetreCubuk.append(baglanti);
  });
}

/* ---------- Kamera konumları ---------- */

/* Geniş ekranda kart solda ve dikeyde ortada; dar ekranda ekranın altında durur. */
const genisEkranMi = () => harita.en >= 900;

/* Kartın kaplamadığı, haritanın görünür kaldığı alan. */
function bosAlan() {
  const genis = genisEkranMi();
  const ustBosluk = 76;
  if (genis) {
    const kartEni = Math.min(520, harita.en * 0.38);
    return { x: kartEni + 30, y: ustBosluk, en: harita.en - kartEni - 150, boy: harita.boy - ustBosluk - 40 };
  }
  const kart = duraklarKutusu.querySelector('.kart');
  const kartBoyu = Math.min(kart ? kart.offsetHeight + 28 : 400, harita.boy * 0.66);
  return { x: 16, y: ustBosluk, en: harita.en - 32, boy: Math.max(120, harita.boy - ustBosluk - kartBoyu) };
}

function acilisAlani() {
  const genis = genisEkranMi();
  const baslik = document.querySelector('.acilis h1').getBoundingClientRect();
  const kutu = document.querySelector('.acilis').getBoundingClientRect();
  const baslikAlti = baslik.bottom - kutu.top;
  const metinBoyu = document.querySelector('.acilis-metin').offsetHeight;
  const altBosluk = genis ? 46 : metinBoyu + 30;
  return { x: genis ? 40 : 10, y: baslikAlti + (genis ? 4 : 24), en: harita.en - (genis ? 80 : 20), boy: harita.boy - baslikAlti - altBosluk };
}

function kameralariHesapla() {
  kisaYol = null;
  harita.boyutlandir();
  harita.etiketSagPayi = genisEkranMi() ? 130 : 52; /* yükseklik göstergesinin altında kalmasın */
  const alan = bosAlan();
  bolumler.forEach((bolum) => {
    if (bolum.tur === 'turkiye') bolum.kamera = harita.kutuyaSigdir(TURKIYE_KUTUSU, acilisAlani());
    else if (bolum.tur === 'rize') bolum.kamera = harita.kutuyaSigdir(RIZE_KUTUSU, alan);
    else bolum.kamera = harita.noktayaOdaklan(bolum.yer, bolum.yer.gorusGenisligi, alan);
  });
  ucuslar = bolumler.slice(1).map((bolum, i) => ucusYap(bolumler[i].kamera, bolum.kamera, harita.en));
  kaydirmayiOku();
  konum = hedefKonum;
  sahneyiCiz();
}

/* ---------- Kaydırma ---------- */

function kaydirmayiOku() {
  const orta = window.innerHeight / 2;
  /* Her bölümün "dinlenme noktası": geniş ekranda bölümün ortası, dar ekranda alt kenarı. */
  const merkezler = bolumler.map(({ oge, tur }) => {
    const kutu = oge.getBoundingClientRect();
    return genisEkranMi() || tur === 'turkiye' ? kutu.top + kutu.height / 2 : kutu.bottom - orta;
  });
  let i = merkezler.findIndex((merkez) => merkez > orta);
  if (i === -1) i = merkezler.length;
  if (i === 0) {
    hedefKonum = 0;
    return;
  }
  const onceki = i - 1;
  const oran = i < merkezler.length ? (orta - merkezler[onceki]) / (merkezler[i] - merkezler[onceki]) : 0;
  hedefKonum = onceki + oran;
}

/* Kart ortadayken kamera dursun, iki kart arasındayken uçsun. */
function duraklamaliOran(oran) {
  if (azHareket.matches) return oran < 0.5 ? 0 : 1;
  return yumusakGecis(0.12, 0.86, oran);
}

/* Bir konumun hangi iki bölüm arasında olduğu ve o andaki kamera. */
function konumuCoz(k) {
  const i = Math.min(Math.floor(k), bolumler.length - 1);
  const sonraki = Math.min(i + 1, bolumler.length - 1);
  const oran = i === sonraki ? 0 : duraklamaliOran(k - i);
  const kamera = i === sonraki ? bolumler[i].kamera : ucuslar[i](oran);
  return { i, sonraki, oran, kamera };
}

function sahneyiCiz(zaman = performance.now()) {
  if (!ucuslar.length) return;
  const { i, sonraki, oran, kamera } = konumuCoz(konum);

  const yakin = bolumler[oran < 0.5 ? i : sonraki];
  harita.etkinKimlik = yakin.yer ? yakin.yer.id : null;
  harita.etkinlik = Math.abs(oran - 0.5) * 2;
  harita.adliIsaretler = yakin.tur === 'rize' && yakin.son === true;
  let metre = bolumler[i].rakim + (bolumler[sonraki].rakim - bolumler[i].rakim) * oran;

  if (kisaYol) {
    /* Aradaki durakları gezmeden, eski kameradan hedefe tek uçuş. */
    const t = sinirla((zaman - kisaYol.baslangic) / KISA_YOL_SURESI, 0, 1);
    const ilerleme = yumusakGecis(0, 1, t);
    harita.kamerayiAyarla(kisaYol.ucus(ilerleme));
    harita.etkinlik *= yumusakGecis(0.7, 1, t);
    metre = kisaYol.oncekiMetre + (metre - kisaYol.oncekiMetre) * ilerleme;
    if (t === 1) kisaYol = null;
  } else {
    harita.kamerayiAyarla(kamera);
  }

  gosterilenMetre = metre;
  altimetreDeger.textContent = `${sayiYaz(metre)} m`;
  altimetreIbre.style.bottom = cubukKonumu(metre);
  altimetre.classList.toggle('gorunur', konum > 0.7 && konum < bolumler.length - 1.3);
  altimetreCubuk.querySelectorAll('.altimetre-durak').forEach((durak) => {
    durak.classList.toggle('etkin', durak.dataset.kimlik === harita.etkinKimlik);
  });
}

function kare(zaman) {
  kareBekliyor = false;
  const gecen = sinirla(zaman - oncekiZaman, 0, 60);
  oncekiZaman = zaman;
  const fark = hedefKonum - konum;
  /* Üstel yumuşatma: ekran yenileme hızından bağımsız, fare tekerleği adımlarını gizler. */
  if (azHareket.matches || Math.abs(fark) < 0.0004) konum = hedefKonum;
  else konum += fark * (1 - Math.exp(-gecen / 110));
  sahneyiCiz(zaman);
  if (kisaYol || konum !== hedefKonum) kareIste();
}

function kareIste() {
  if (kareBekliyor) return;
  kareBekliyor = true;
  requestAnimationFrame(kare);
}

window.addEventListener('scroll', () => {
  kaydirmayiOku();
  /* Uçuş sürerken kullanıcı kendisi kaydırırsa uçuş bırakılır. */
  if (kisaYol && Math.abs(hedefKonum - kisaYol.hedef) > 0.02) kisaYol = null;
  if (!kareBekliyor) oncekiZaman = performance.now();
  kareIste();
}, { passive: true });

/* ---------- Haritadan ya da göstergeden durağa atlama ---------- */

/* Sayfayı bölüme hemen kaydırır; harita da aradaki durakları gezmeden oraya uçar. */
function bolumeGit(bolum) {
  const baslangicKamerasi = { ...harita.kamera };
  const oncekiMetre = gosterilenMetre;
  bolum.scrollIntoView({ behavior: 'instant' });
  history.replaceState(null, '', `#${bolum.id}`);
  kaydirmayiOku();
  konum = hedefKonum;
  if (!azHareket.matches) {
    const hedefKamerasi = konumuCoz(konum).kamera;
    kisaYol = { ucus: ucusYap(baslangicKamerasi, hedefKamerasi, harita.en), baslangic: performance.now(), hedef: hedefKonum, oncekiMetre };
  }
  kareIste();
}

harita.tiklamayiDinle((yer) => {
  const bolum = document.getElementById(yer.id === 'rize' ? 'rize-ili' : `durak-${yer.id}`);
  /* Durak olmayan yerin kendi sayfası açılır. */
  if (bolum) bolumeGit(bolum);
  else location.href = yerAdresi(yer);
});

/* "Rize’ye in" ve yükseklik göstergesindeki durak bağlantıları da uzun kaydırma yerine doğrudan gider. */
hikayeBolumu.addEventListener('click', (olay) => {
  const baglanti = olay.target.closest('a[href^="#"]');
  const bolum = baglanti && document.getElementById(baglanti.getAttribute('href').slice(1));
  if (!bolum || !bolum.classList.contains('bolum')) return;
  olay.preventDefault();
  bolumeGit(bolum);
  /* Klavyeyle gelen, sonraki Tab'da bölümün içinden devam etsin. */
  bolum.tabIndex = -1;
  bolum.focus({ preventScroll: true });
});

/* Mobil tarayıcıda adres çubuğu gizlenince yalnız yükseklik değişir; harita o zaman yeniden ölçülmez. */
let sonEn = 0;
new ResizeObserver(() => {
  const { clientWidth, clientHeight } = harita.tuval;
  if (!bolumler.length || (clientWidth === sonEn && Math.abs(clientHeight - harita.boy) < 2)) return;
  sonEn = clientWidth;
  kameralariHesapla();
}).observe(harita.tuval);

/* ---------- Başlatma ---------- */

function bolumleriTopla(duraklar) {
  bolumler = [
    { tur: 'turkiye', oge: document.getElementById('turkiye'), rakim: 0 },
    { tur: 'rize', oge: document.getElementById('rize-ili'), rakim: 0 },
    ...duraklar.map((yer) => ({ tur: 'durak', oge: document.getElementById(`durak-${yer.id}`), rakim: yer.rakim, yer })),
    { tur: 'rize', oge: document.getElementById('hikaye-sonu'), rakim: 0, son: true }
  ];
  if (!duraklar.length) bolumler.pop();
}

async function hikayeyiBaslat() {
  durumGoster(durumKutusu, 'yukleniyor', 'Duraklar yükleniyor…');
  try {
    const veri = await veriGetir();
    const duraklar = veri.yerler.filter((yer) => yer.durak).sort((a, b) => a.durak - b.durak);
    durumGoster(durumKutusu, 'bitti');
    duraklarKutusu.replaceChildren(...duraklar.map(durakKartiYap));
    altimetreDuraklariniEkle(duraklar);
    harita.yerler = veri.yerler;
    document.getElementById('yer-sayisi').textContent = veri.yerler.length;
    document.getElementById('hikaye-sonu').hidden = false;
    bolumleriTopla(duraklar);
    kameralariHesapla();
    /* Kartlar sonradan eklendiği için adresteki #durak-... hedefine biz gidiyoruz. */
    const hedef = location.hash.startsWith('#durak-') && document.getElementById(location.hash.slice(1));
    if (hedef) {
      hedef.scrollIntoView({ behavior: 'instant' });
      kameralariHesapla();
    }
  } catch (hata) {
    bolumleriTopla([]);
    kameralariHesapla();
    durumGoster(durumKutusu, 'hata', 'Duraklar yüklenemedi. İnternet bağlantını kontrol edip yeniden dene.', hikayeyiBaslat);
  }
}

/* Veri gelene kadar da Türkiye haritası görünsün. */
bolumleriTopla([]);
document.fonts.ready.then(() => kameralariHesapla());
kameralariHesapla();
hikayeyiBaslat();
