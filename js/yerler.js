/* Yerler sayfası: listeleme, arama, tür ve ilçe süzgeci, sıralama. */

const izgara = document.getElementById('yer-izgarasi');
const listeDurumu = document.getElementById('liste-durumu');
const sonucSayisi = document.getElementById('sonuc-sayisi');
const aramaKutusu = document.getElementById('arama');
const siralamaKutusu = document.getElementById('siralama');
const ilceKutusu = document.getElementById('ilce');
const azBilinenKutusu = document.getElementById('az-bilinen');
const turDugmeleri = document.getElementById('tur-dugmeleri');

let veri = { turler: {}, yerler: [] };
let seciliTur = 'hepsi';

const SIRALAMALAR = {
  'rakim-artan': (a, b) => a.rakim - b.rakim,
  'rakim-azalan': (a, b) => b.rakim - a.rakim,
  ad: (a, b) => a.ad.localeCompare(b.ad, 'tr')
};

/* ---------- Süzme ---------- */

/* Bir yerin aranabilir bütün metni; yazım farkları (ş/s, İ/i) giderilmiş hâlde. */
function aramaMetni(yer) {
  return sadelestir([yer.ad, yer.ilce, veri.turler[yer.tur], yer.ozet, ...yer.anlatim, ...yer.bilgiler.map((b) => b.deger)].join(' '));
}

function eslesiyorMu(yer, aranan) {
  if (seciliTur !== 'hepsi' && yer.tur !== seciliTur) return false;
  if (ilceKutusu.value && yer.ilce !== ilceKutusu.value) return false;
  if (azBilinenKutusu.checked && !yer.azBilinen) return false;
  if (!aranan) return true;
  const metin = aramaMetni(yer);
  return aranan.split(/\s+/).every((kelime) => metin.includes(kelime));
}

/* ---------- Liste ---------- */

function bosSonucYap() {
  const temizle = ogeYap('button', { type: 'button', sinif: 'dugme dugme-ikincil', metin: 'Süzgeci temizle' });
  temizle.addEventListener('click', suzgeciTemizle);
  /* Kullanıcının yazdığı metin textContent ile basılır. */
  const yazilan = aramaKutusu.value.trim();
  const ileti = yazilan ? `“${yazilan}” için bu süzgeçle sonuç yok.` : 'Bu süzgece uyan yer yok.';
  return ogeYap('div', { sinif: 'bos-sonuc' }, [ogeYap('p', { metin: ileti }), temizle]);
}

function listeyiCiz() {
  const aranan = sadelestir(aramaKutusu.value.trim());
  const sonuc = veri.yerler.filter((yer) => eslesiyorMu(yer, aranan)).sort(SIRALAMALAR[siralamaKutusu.value]);
  izgara.replaceChildren(...(sonuc.length ? sonuc.map((yer) => yerKartiYap(yer, veri.turler)) : [bosSonucYap()]));
  sonucSayisi.textContent = sonuc.length === veri.yerler.length ? `${sonuc.length} yerin hepsi` : `${veri.yerler.length} yerden ${sonuc.length} tanesi`;
}

function turSec(tur) {
  seciliTur = tur;
  turDugmeleri.querySelectorAll('button').forEach((dugme) => {
    dugme.setAttribute('aria-pressed', String(dugme.dataset.tur === tur));
  });
  listeyiCiz();
}

function suzgeciTemizle() {
  aramaKutusu.value = '';
  ilceKutusu.value = '';
  azBilinenKutusu.checked = false;
  turSec('hepsi');
  aramaKutusu.focus();
}

/* Tür düğmeleri ve ilçe seçenekleri veriden üretilir; yeni yer eklenince kendiliğinden güncellenir. */
function suzgecleriYap() {
  const turler = [['hepsi', 'Hepsi'], ...Object.entries(veri.turler)];
  turDugmeleri.replaceChildren(...turler.map(([tur, ad]) => {
    const dugme = ogeYap('button', { type: 'button', sinif: 'tur-dugmesi', 'aria-pressed': String(tur === seciliTur), metin: ad });
    dugme.dataset.tur = tur;
    return dugme;
  }));
  const ilceler = [...new Set(veri.yerler.map((yer) => yer.ilce))].sort((a, b) => a.localeCompare(b, 'tr'));
  ilceKutusu.append(...ilceler.map((ilce) => ogeYap('option', { value: ilce, metin: ilce })));
}

/* ---------- Olaylar ve başlatma ---------- */

aramaKutusu.addEventListener('input', listeyiCiz);
[siralamaKutusu, ilceKutusu, azBilinenKutusu].forEach((alan) => alan.addEventListener('change', listeyiCiz));
turDugmeleri.addEventListener('click', (olay) => {
  const dugme = olay.target.closest('button');
  if (dugme) turSec(dugme.dataset.tur);
});

async function sayfayiBaslat() {
  durumGoster(listeDurumu, 'yukleniyor', 'Yerler yükleniyor…');
  try {
    veri = await veriGetir();
    durumGoster(listeDurumu, 'bitti');
    suzgecleriYap();
    listeyiCiz();
  } catch (hata) {
    durumGoster(listeDurumu, 'hata', 'Yerler yüklenemedi. İnternet bağlantını kontrol edip yeniden dene.', sayfayiBaslat);
  }
}

sayfayiBaslat();
