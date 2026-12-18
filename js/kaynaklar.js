/* Kaynaklar sayfası: fotoğraf yazarı, lisans ve bilgi kaynağını data.json'dan tabloya döker. */

const kaynakSatirlari = document.getElementById('kaynak-satirlari');
const kaynakDurumu = document.getElementById('kaynak-durumu');

function kaynakSatiriYap({ ad, fotograf, kaynaklar = [] }) {
  return ogeYap('tr', {}, [
    ogeYap('th', { scope: 'row', metin: ad }),
    ogeYap('td', {}, fotograf.kaynak ? ogeYap('a', { href: fotograf.kaynak, metin: fotograf.yazar }) : document.createTextNode(fotograf.yazar)),
    ogeYap('td', {}, fotograf.lisans ? ogeYap('a', { href: fotograf.lisansAdresi, metin: fotograf.lisans }) : document.createTextNode('Belirtilmedi')),
    ogeYap('td', {}, kaynaklar.flatMap((kaynak, i) => [i ? ', ' : '', ogeYap('a', { href: kaynak.adres, metin: kaynak.ad })]))
  ]);
}

async function kaynaklariGoster() {
  durumGoster(kaynakDurumu, 'yukleniyor', 'Kaynaklar yükleniyor…');
  try {
    const { yerler, digerGorseller } = await veriGetir();
    kaynakSatirlari.replaceChildren(...[...yerler, ...digerGorseller].map(kaynakSatiriYap));
    durumGoster(kaynakDurumu, 'bitti');
  } catch (hata) {
    durumGoster(kaynakDurumu, 'hata', 'Kaynak listesi yüklenemedi. Bağlantını kontrol edip yeniden dene.', kaynaklariGoster);
  }
}

kaynaklariGoster();
