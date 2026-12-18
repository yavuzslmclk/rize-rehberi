/* Bütün sayfaların paylaştığı parçalar:
   depolama, tema düğmesi, mobil menü, plan (favoriler), veri çekme, öğe üretme. */

/* ---------- Depolama ---------- */

const ANAHTAR = { tema: 'rize-tema', plan: 'rize-plan', not: 'rize-plan-notu', taslak: 'rize-form-taslagi', mesajlar: 'rize-mesajlar' };

function depodanOku(anahtar, varsayilan) {
  try {
    const ham = localStorage.getItem(anahtar);
    return ham === null ? varsayilan : JSON.parse(ham);
  } catch (hata) {
    return varsayilan;
  }
}

function depoyaYaz(anahtar, deger) {
  try {
    localStorage.setItem(anahtar, JSON.stringify(deger));
    return true;
  } catch (hata) {
    return false;
  }
}

/* ---------- Öğe üretme ---------- */

/* createElement için kısa yol. Metinler her zaman textContent ile yazılır;
   innerHTML hiçbir yerde kullanılmaz, böylece kullanıcı girdisi kod olarak çalışamaz. */
function ogeYap(etiket, ozellikler = {}, cocuklar = []) {
  const oge = document.createElement(etiket);
  for (const [ad, deger] of Object.entries(ozellikler)) {
    if (deger === null || deger === undefined) continue;
    if (ad === 'metin') oge.textContent = deger;
    else if (ad === 'sinif') oge.className = deger;
    else oge.setAttribute(ad, deger);
  }
  oge.append(...[].concat(cocuklar).filter(Boolean));
  return oge;
}

const IKON_YOLLARI = {
  isaret: 'M6 3h12v18l-6-4.5L6 21z',
  kapat: 'M5 5l14 14M19 5L5 19',
  ara: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L21 21'
};

function ikonYap(ad) {
  const SVG = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'ikon');
  svg.setAttribute('aria-hidden', 'true');
  const yol = document.createElementNS(SVG, 'path');
  yol.setAttribute('d', IKON_YOLLARI[ad]);
  svg.append(yol);
  return svg;
}

/* ---------- Biçimleme ---------- */

/* "|| 0": -0,4 yuvarlanınca çıkan "-0" yerine "0" yazılsın. */
const sayiYaz = (sayi) => (Math.round(sayi) || 0).toLocaleString('tr-TR');
const rakimYaz = (yer) => {
  if (yer.rakim === 0) return 'deniz seviyesi';
  return `${yer.rakimYaklasik ? 'yaklaşık ' : ''}${sayiYaz(yer.rakim)} m`;
};

/* İki yer arasındaki kuş uçuşu uzaklık, kilometre (haversine formülü). */
function kusUcusu(a, b) {
  const radyan = (derece) => (derece * Math.PI) / 180;
  const h =
    Math.sin(radyan(b.enlem - a.enlem) / 2) ** 2 +
    Math.cos(radyan(a.enlem)) * Math.cos(radyan(b.enlem)) * Math.sin(radyan(b.boylam - a.boylam) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const yerAdresi = (yer) => `yer.html?yer=${yer.id}`;

/* Arama karşılaştırması için: "ŞELALE", "şelale" ve "selale" aynı sayılır. */
function sadelestir(metin) {
  return metin
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/* ---------- Yükseklik renkleri ---------- */

/* Sitenin ana fikri: renk paleti aynı zamanda yükseklik ölçeğidir.
   Haritadaki kabartma da bu duraklarla boyandı. */
const YUKSEKLIK_RENKLERI = [
  [0, [159, 255, 203]],
  [600, [37, 161, 142]],
  [1400, [30, 142, 120]],
  [2000, [122, 229, 130]],
  [2600, [178, 243, 172]],
  [3300, [236, 255, 247]],
  [4000, [255, 255, 255]]
];

function yukseklikRengi(metre) {
  const sonDurak = YUKSEKLIK_RENKLERI.at(-1);
  if (metre >= sonDurak[0]) return `rgb(${sonDurak[1].join(' ')})`;
  const ust = YUKSEKLIK_RENKLERI.findIndex(([rakim]) => metre < rakim);
  if (ust <= 0) return `rgb(${YUKSEKLIK_RENKLERI[0][1].join(' ')})`;
  const [altRakim, altRenk] = YUKSEKLIK_RENKLERI[ust - 1];
  const [ustRakim, ustRenk] = YUKSEKLIK_RENKLERI[ust];
  const oran = (metre - altRakim) / (ustRakim - altRakim);
  const karisim = altRenk.map((kanal, i) => Math.round(kanal + (ustRenk[i] - kanal) * oran));
  return `rgb(${karisim.join(' ')})`;
}

/* ---------- Veri çekme ---------- */

/* data.json'ı getirir. Dosya çift tıklanarak (file://) açıldıysa tarayıcılar fetch'i
   engeller; yalnızca o durumda aynı verinin js/yedek-veri.js kopyası yüklenir. */
async function veriGetir() {
  try {
    const yanit = await fetch('data/data.json');
    if (!yanit.ok) throw new Error(`Sunucu ${yanit.status} döndürdü`);
    return await yanit.json();
  } catch (hata) {
    if (location.protocol !== 'file:') throw hata;
    return yedekVeriyiYukle();
  }
}

function yedekVeriyiYukle() {
  return new Promise((tamam, basarisiz) => {
    const betik = document.createElement('script');
    betik.src = 'js/yedek-veri.js';
    betik.addEventListener('load', () => tamam(window.YEDEK_VERI));
    betik.addEventListener('error', () => basarisiz(new Error('Yedek veri yüklenemedi')));
    document.head.append(betik);
  });
}

/* "Yükleniyor" ve "hata" durumlarını aynı kutuda gösterir.
   Hata durumunda "Yeniden dene" düğmesi verilen işi tekrar çalıştırır. */
function durumGoster(kutu, tur, metin, yenidenDene) {
  kutu.replaceChildren();
  kutu.hidden = tur === 'bitti';
  kutu.className = `durum durum-${tur}`;
  if (tur === 'bitti') return;
  kutu.setAttribute('role', tur === 'hata' ? 'alert' : 'status');
  kutu.append(ogeYap('p', { metin }));
  if (yenidenDene) {
    const dugme = ogeYap('button', { type: 'button', sinif: 'dugme', metin: 'Yeniden dene' });
    dugme.addEventListener('click', yenidenDene);
    kutu.append(dugme);
  }
}

/* ---------- Plan (favoriler) ---------- */

const plan = {
  oku: () => depodanOku(ANAHTAR.plan, []),
  iceriyorMu: (kimlik) => plan.oku().includes(kimlik),
  degistir(kimlik) {
    const eski = plan.oku();
    const yeni = eski.includes(kimlik) ? eski.filter((k) => k !== kimlik) : [...eski, kimlik];
    depoyaYaz(ANAHTAR.plan, yeni);
    document.dispatchEvent(new CustomEvent('plan-degisti'));
  },
  temizle() {
    depoyaYaz(ANAHTAR.plan, []);
    document.dispatchEvent(new CustomEvent('plan-degisti'));
  }
};

/* Plana ekle / çıkar düğmesi. Kaydedilince dolu işarete döner. */
function planDugmesiYap(yer) {
  const yazi = ogeYap('span');
  const dugme = ogeYap('button', { type: 'button', sinif: 'dugme dugme-plan' }, [ikonYap('isaret'), yazi]);
  const guncelle = () => {
    const ekli = plan.iceriyorMu(yer.id);
    dugme.setAttribute('aria-pressed', String(ekli));
    dugme.setAttribute('aria-label', ekli ? `Planımda: ${yer.ad}. Çıkarmak için bas` : `Planıma ekle: ${yer.ad}`);
    yazi.textContent = ekli ? 'Planımda' : 'Planıma ekle';
  };
  dugme.addEventListener('click', () => plan.degistir(yer.id));
  document.addEventListener('plan-degisti', guncelle);
  guncelle();
  return dugme;
}

function planSayisiniGuncelle() {
  const sayi = plan.oku().length;
  document.querySelectorAll('[data-plan-sayisi]').forEach((oge) => {
    oge.textContent = sayi;
    oge.hidden = sayi === 0;
  });
}

/* Fotoğrafın yazarını ve lisansını, adresi varsa bağlantı olarak verir. */
function fotografKunyesi({ yazar, kaynak, lisans, lisansAdresi }) {
  const parcaYap = (metin, adres) => (adres ? ogeYap('a', { href: adres, metin }) : metin);
  return lisans ? [parcaYap(yazar, kaynak), ', ', parcaYap(lisans, lisansAdresi)] : [parcaYap(yazar, kaynak)];
}

/* ---------- Yer kartı ---------- */

/* Yerler listesinde ve ayrıntı sayfasının "yakınındakiler" bölümünde kullanılır. */
function yerKartiYap(yer, turler, kunye = `${turler[yer.tur]}, ${yer.ilce}`) {
  const kart = ogeYap('article', { sinif: 'yer-karti' }, [
    ogeYap('img', { src: yer.gorsel, alt: yer.alt, width: 800, height: 500, loading: 'lazy' }),
    ogeYap('div', { sinif: 'yer-karti-govde' }, [
      ogeYap('p', { sinif: 'yer-rakimi', metin: rakimYaz(yer) }),
      yer.azBilinen && ogeYap('p', { sinif: 'az-bilinen', metin: 'Az bilinen' }),
      ogeYap('h2', {}, ogeYap('a', { href: yerAdresi(yer), metin: yer.ad })),
      ogeYap('p', { sinif: 'kart-kunye', metin: kunye }),
      ogeYap('p', { sinif: 'yer-ozeti', metin: yer.ozet }),
      planDugmesiYap(yer)
    ])
  ]);
  kart.style.setProperty('--rakim-rengi', yukseklikRengi(yer.rakim));
  return kart;
}

/* ---------- Üst menü ---------- */

function menuyuKur() {
  const dugme = document.querySelector('.menu-dugmesi');
  const menu = document.querySelector('.ana-menu');
  if (!dugme || !menu) return;

  const ayarla = (acik) => {
    menu.classList.toggle('acik', acik);
    dugme.classList.toggle('acik', acik);
    dugme.setAttribute('aria-expanded', String(acik));
    dugme.setAttribute('aria-label', acik ? 'Menüyü kapat' : 'Menüyü aç');
  };

  dugme.addEventListener('click', () => ayarla(!menu.classList.contains('acik')));
  menu.addEventListener('click', (olay) => {
    if (olay.target.closest('a')) ayarla(false);
  });
  document.addEventListener('keydown', (olay) => {
    if (olay.key === 'Escape' && menu.classList.contains('acik')) {
      ayarla(false);
      dugme.focus();
    }
  });
}

function temaDugmesiniKur() {
  const dugme = document.querySelector('.tema-dugmesi');
  if (!dugme) return;
  const kok = document.documentElement;
  const etiketle = () => {
    const koyu = kok.dataset.tema === 'koyu';
    dugme.setAttribute('aria-label', koyu ? 'Açık temaya geç' : 'Koyu temaya geç');
  };
  dugme.addEventListener('click', () => {
    kok.dataset.tema = kok.dataset.tema === 'koyu' ? 'acik' : 'koyu';
    /* Tema düz metin olarak saklanır çünkü tema.js onu JSON çözmeden okur. */
    try { localStorage.setItem(ANAHTAR.tema, kok.dataset.tema); } catch (hata) { /* depolama kapalı */ }
    etiketle();
    document.dispatchEvent(new CustomEvent('tema-degisti'));
  });
  etiketle();
}

menuyuKur();
temaDugmesiniKur();
planSayisiniGuncelle();
document.addEventListener('plan-degisti', planSayisiniGuncelle);
/* Plan başka bir sekmede değişirse bu sekme de güncellensin. */
window.addEventListener('storage', (olay) => {
  if (olay.key === ANAHTAR.plan) document.dispatchEvent(new CustomEvent('plan-degisti'));
});
