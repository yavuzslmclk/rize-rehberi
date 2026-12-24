/* Planım sayfası: kaydedilen yerler, harita, notlar. Hepsi localStorage'da durur. */

const planListesi = document.getElementById('plan-listesi');
const planDuzeni = document.getElementById('plan-duzeni');
const bosPlan = document.getElementById('bos-plan');
const planOzeti = document.getElementById('plan-ozeti');
const planUyarisi = document.getElementById('plan-uyarisi');
const planDurumu = document.getElementById('plan-durumu');
const notKutusu = document.getElementById('plan-notu');
const notDurumu = document.getElementById('not-durumu');

const YUKSEK_SINIR = 2000; /* bu yükseklikten sonra yazın da soğuk olur */

let tumYerler = [];
let planHaritasi = null;

function planSatiriYap(yer) {
  const cikar = ogeYap('button', { type: 'button', sinif: 'dugme dugme-ikincil dugme-kucuk', metin: 'Çıkar', 'aria-label': `Çıkar: ${yer.ad}` });
  cikar.addEventListener('click', () => plan.degistir(yer.id));
  const satir = ogeYap('li', { sinif: 'plan-satiri' }, [
    ogeYap('img', { src: yer.gorsel, alt: '', width: 800, height: 500, loading: 'lazy' }),
    ogeYap('div', {}, [
      ogeYap('h2', {}, ogeYap('a', { href: yerAdresi(yer), metin: yer.ad })),
      ogeYap('p', { sinif: 'kart-kunye', metin: `${yer.ilce}, ${rakimYaz(yer)}` }),
      ogeYap('p', { sinif: 'kucuk', metin: `İyi dönem: ${yer.donem}` })
    ]),
    cikar
  ]);
  satir.style.setProperty('--rakim-rengi', yukseklikRengi(yer.rakim));
  return satir;
}

/* Seçilen bütün yerleri içine alan kutu; tek yer seçiliyse çevresine pay bırakılır. */
function haritayiSigdir(secilenler) {
  const boylamlar = secilenler.map((yer) => yer.boylam);
  const enlemler = secilenler.map((yer) => yer.enlem);
  const pay = 0.12;
  const kutu = [Math.min(...boylamlar) - pay, Math.min(...enlemler) - pay, Math.max(...boylamlar) + pay, Math.max(...enlemler) + pay];
  planHaritasi.yerler = secilenler;
  planHaritasi.boyutlandir();
  planHaritasi.kamerayiAyarla(planHaritasi.kutuyaSigdir(kutu, { x: 20, y: 20, en: planHaritasi.en - 40, boy: planHaritasi.boy - 40 }));
}

function planiCiz() {
  const secilenler = tumYerler.filter((yer) => plan.iceriyorMu(yer.id)).sort((a, b) => a.rakim - b.rakim);
  const bos = secilenler.length === 0;
  bosPlan.hidden = !bos;
  planDuzeni.hidden = bos;
  if (bos) return;

  planListesi.replaceChildren(...secilenler.map(planSatiriYap));
  const enYuksek = secilenler.at(-1);
  planOzeti.textContent = `${secilenler.length} yer seçtin. En yükseği ${enYuksek.ad}, ${rakimYaz(enYuksek)}.`;
  planUyarisi.hidden = enYuksek.rakim < YUKSEK_SINIR;
  planUyarisi.textContent = 'Planında 2.000 metrenin üstünde yer var. Yazın bile polar ve yağmurluk al, yola çıkmadan yol durumunu sor.';

  if (!planHaritasi) {
    planHaritasi = new Harita(document.getElementById('plan-harita'));
    planHaritasi.adliIsaretler = true;
    planHaritasi.tiklamayiDinle((yer) => { location.href = yerAdresi(yer); });
    new ResizeObserver(() => haritayiSigdir(planHaritasi.yerler)).observe(planHaritasi.tuval);
  }
  haritayiSigdir(secilenler);
}

let notZamanlayici = 0;
notKutusu.value = depodanOku(ANAHTAR.not, '');
notKutusu.addEventListener('input', () => {
  clearTimeout(notZamanlayici);
  notZamanlayici = setTimeout(() => {
    const kaydedildi = depoyaYaz(ANAHTAR.not, notKutusu.value);
    notDurumu.textContent = kaydedildi ? 'Not kaydedildi.' : 'Tarayıcın kaydetmeye izin vermiyor, not bu sayfa kapanınca silinir.';
  }, 400);
});

document.getElementById('yazdir').addEventListener('click', () => window.print());
document.getElementById('temizle').addEventListener('click', () => {
  if (window.confirm('Plandaki bütün yerler silinsin mi?')) plan.temizle();
});
document.addEventListener('plan-degisti', planiCiz);

async function planSayfasiniBaslat() {
  durumGoster(planDurumu, 'yukleniyor', 'Planın yükleniyor…');
  try {
    tumYerler = (await veriGetir()).yerler;
    durumGoster(planDurumu, 'bitti');
    planiCiz();
  } catch (hata) {
    durumGoster(planDurumu, 'hata', 'Plan yüklenemedi. İnternet bağlantını kontrol edip yeniden dene.', planSayfasiniBaslat);
  }
}

planSayfasiniBaslat();
