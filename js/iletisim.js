/* İletişim formu: alan doğrulama, taslak saklama, başarı bildirimi. */

const form = document.getElementById('iletisim-formu');
const basariKutusu = document.getElementById('basari');
const mesajSayaci = document.getElementById('mesaj-sayaci');
const gonderilenListesi = document.getElementById('gonderilen-listesi');
const gonderilenBos = document.getElementById('gonderilen-bos');
const mesajlariSil = document.getElementById('mesajlari-sil');

const EPOSTA_DESENI = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* Her kural: değer geçerliyse boş metin, değilse kullanıcıya gösterilecek hata. */
const KURALLAR = {
  ad: (deger) => (deger.length >= 2 ? '' : 'Adını yaz, en az 2 harf olmalı.'),
  eposta: (deger) => {
    if (!deger) return 'E-posta adresini yaz.';
    return EPOSTA_DESENI.test(deger) ? '' : 'E-posta adresi ad@ornek.com biçiminde olmalı.';
  },
  konu: (deger) => (deger ? '' : 'Listeden bir konu seç.'),
  mesaj: (deger) => (deger.length >= 10 ? '' : `Mesaj en az 10 karakter olmalı, şu an ${deger.length}.`)
};
const alanlar = Object.keys(KURALLAR);

/* Tarayıcının kendi uyarı balonları yerine hataları alanların altında gösteriyoruz.
   JavaScript çalışmazsa HTML doğrulama nitelikleri devrede kalır. */
form.noValidate = true;

function alaniDogrula(ad) {
  const alan = form.elements[ad];
  const hata = KURALLAR[ad](alan.value.trim());
  document.getElementById(`${ad}-hata`).textContent = hata;
  alan.classList.toggle('hatali', Boolean(hata));
  if (hata) alan.setAttribute('aria-invalid', 'true');
  else alan.removeAttribute('aria-invalid');
  return !hata;
}

function formuOku() {
  return Object.fromEntries(alanlar.map((ad) => [ad, form.elements[ad].value.trim()]));
}

function sayaciGuncelle() {
  mesajSayaci.textContent = `${form.elements.mesaj.value.length} / 500`;
}

/* ---------- Taslak ---------- */

function taslagiYukle() {
  const taslak = depodanOku(ANAHTAR.taslak, {});
  alanlar.forEach((ad) => {
    if (typeof taslak[ad] === 'string') form.elements[ad].value = taslak[ad];
  });
  sayaciGuncelle();
}

/* ---------- Gönderilen mesajlar ---------- */

function mesajlariCiz() {
  const mesajlar = depodanOku(ANAHTAR.mesajlar, []);
  gonderilenBos.hidden = mesajlar.length > 0;
  mesajlariSil.hidden = mesajlar.length === 0;
  /* Kullanıcıdan gelen her metin ogeYap içinde textContent ile yazılır. */
  gonderilenListesi.replaceChildren(...mesajlar.map((mesaj) =>
    ogeYap('li', {}, [
      ogeYap('strong', { metin: mesaj.konu }),
      ogeYap('p', { metin: mesaj.mesaj }),
      ogeYap('p', { sinif: 'kucuk', metin: `${mesaj.ad}, ${new Date(mesaj.tarih).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' })}` })
    ])));
}

/* ---------- Olaylar ---------- */

form.addEventListener('input', (olay) => {
  if (olay.target.name === 'mesaj') sayaciGuncelle();
  /* Hata verilmiş alan düzeltilirken uyarı anında güncellenir. */
  if (olay.target.classList.contains('hatali')) alaniDogrula(olay.target.name);
  depoyaYaz(ANAHTAR.taslak, Object.fromEntries(alanlar.map((ad) => [ad, form.elements[ad].value])));
});

form.addEventListener('focusout', (olay) => {
  if (alanlar.includes(olay.target.name) && olay.target.value.trim()) alaniDogrula(olay.target.name);
});

form.addEventListener('submit', (olay) => {
  olay.preventDefault();
  basariKutusu.hidden = true;
  const gecersizler = alanlar.filter((ad) => !alaniDogrula(ad));
  if (gecersizler.length) {
    form.elements[gecersizler[0]].focus();
    return;
  }

  const mesaj = { ...formuOku(), tarih: new Date().toISOString() };
  const kaydedildi = depoyaYaz(ANAHTAR.mesajlar, [mesaj, ...depodanOku(ANAHTAR.mesajlar, [])].slice(0, 10));
  form.reset();
  sayaciGuncelle();
  depoyaYaz(ANAHTAR.taslak, {});
  mesajlariCiz();

  basariKutusu.replaceChildren(
    ogeYap('p', { metin: `Teşekkürler ${mesaj.ad}, mesajın alındı.` }),
    ogeYap('p', { metin: kaydedildi ? 'Aşağıdaki listede bu tarayıcıda saklanıyor.' : 'Tarayıcın kaydetmeye izin vermediği için mesaj saklanamadı.' })
  );
  basariKutusu.hidden = false;
  basariKutusu.focus();
});

mesajlariSil.addEventListener('click', () => {
  depoyaYaz(ANAHTAR.mesajlar, []);
  basariKutusu.hidden = true;
  mesajlariCiz();
});

taslagiYukle();
mesajlariCiz();
