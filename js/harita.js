/* Kütüphanesiz harita motoru.

   Nasıl çalışır?
   1. Enlem/boylam, Web Mercator izdüşümüyle 0-1 arası "dünya" koordinatına çevrilir.
   2. Kamera = { x, y, olcek }: ekranın ortasındaki dünya noktası ve 1 dünya biriminin kaç piksel ettiği.
   3. Her karede önce kabartma görüntüleri, sonra göller, karartma, sınırlar, adlar ve işaretler
      <canvas> üzerine sırayla çizilir.
   4. İki kamera arasında gezinirken "önce uzaklaş, kay, sonra yaklaş" eğrisi kullanılır
      (van Wijk ve Nuij, 2003: Smooth and Efficient Zooming and Panning). */

const dunyaX = (boylam) => (boylam + 180) / 360;
const dunyaY = (enlem) => 0.5 - Math.log(Math.tan(Math.PI / 4 + (enlem * Math.PI) / 360)) / (2 * Math.PI);

const sinirla = (deger, enAz, enCok) => Math.min(enCok, Math.max(enAz, deger));
/* a ile b arasında 0'dan 1'e yumuşak geçiş. */
const yumusakGecis = (a, b, deger) => {
  const t = sinirla((deger - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/* Kabartma katmanları. "dunya" = [sol, üst, genişlik, yükseklik] / o yakınlıktaki dünya pikseli. */
const KATMANLAR = [
  { dosya: 'img/harita/genis.webp', dunya: [2048, 1234, 800, 500], piksel: 4096, enAz: 0 },
  { dosya: 'img/harita/turkiye.webp', dunya: [18405, 11890, 2400, 1000], piksel: 32768, enAz: 0 },
  { dosya: 'img/harita/dogu-karadeniz.webp', dunya: [79990, 48607, 800, 1000], piksel: 131072, enAz: 260 },
  { dosya: 'img/harita/rize.webp', dunya: [319627, 195776, 3200, 2000], piksel: 524288, enAz: 420 }
].map((katman) => ({ ...katman, dunya: katman.dunya.map((v) => v / katman.piksel) }));

/* Haritadaki yer adları. "gorunum": adın göründüğü en dar ve en geniş ekran açıklığı (derece). */
const ADLAR = [
  { ad: 'İstanbul', enlem: 41.01, boylam: 28.97, tur: 'sehir', gorunum: [8, 60] },
  { ad: 'Ankara', enlem: 39.93, boylam: 32.86, tur: 'sehir', gorunum: [8, 60] },
  { ad: 'İzmir', enlem: 38.42, boylam: 27.14, tur: 'sehir', gorunum: [8, 60] },
  { ad: 'Antalya', enlem: 36.89, boylam: 30.7, tur: 'sehir', gorunum: [8, 60], enAzEn: 700 },
  { ad: 'Samsun', enlem: 41.29, boylam: 36.33, tur: 'sehir', gorunum: [4, 60], enAzEn: 700 },
  { ad: 'Diyarbakır', enlem: 37.91, boylam: 40.22, tur: 'sehir', gorunum: [8, 60], enAzEn: 700 },
  { ad: 'Trabzon', enlem: 41.0, boylam: 39.72, tur: 'sehir', gorunum: [2.2, 8] },
  { ad: 'Artvin', enlem: 41.18, boylam: 41.82, tur: 'sehir', gorunum: [2.2, 8] },
  { ad: 'Erzurum', enlem: 39.9, boylam: 41.27, tur: 'sehir', gorunum: [2.4, 60], enAzEn: 700 },
  { ad: 'Karadeniz', enlem: 41.27, boylam: 40.55, tur: 'deniz', gorunum: [1, 4.5] },
  { ad: 'Rize', enlem: 41.025, boylam: 40.52, tur: 'ilce', gorunum: [0, 4], il: true },
  { ad: 'Kalkandere', enlem: 40.9281, boylam: 40.4419, tur: 'ilce', gorunum: [0, 1.6] },
  { ad: 'Çayeli', enlem: 41.0925, boylam: 40.7292, tur: 'ilce', gorunum: [0, 2.9] },
  { ad: 'Pazar', enlem: 41.178, boylam: 40.884, tur: 'ilce', gorunum: [0, 2.9], altta: true },
  { ad: 'Ardeşen', enlem: 41.1914, boylam: 40.9856, tur: 'ilce', gorunum: [0, 2.9] },
  { ad: 'Fındıklı', enlem: 41.273, boylam: 41.14, tur: 'ilce', gorunum: [0, 2.9] },
  { ad: 'Çamlıhemşin', enlem: 41.0458, boylam: 41.0053, tur: 'ilce', gorunum: [0, 2.9] },
  { ad: 'İkizdere', enlem: 40.7772, boylam: 40.5608, tur: 'ilce', gorunum: [0, 2.9] }
];

const RIZE = { enlem: 41.025, boylam: 40.52 };
/* Türkiye görünümündeki Rize işaretine basılınca dönen hedef. */
const RIZE_HEDEFI = { id: 'rize', ad: 'Rize' };
/* İşarete bu kadar piksel yakın basmak yeter; parmakla da tutturulabilsin diye işaretten geniş. */
const DOKUNMA_PAYI = 20;
/* Yol çizimlerinde sayılar büyüsün diye başlangıç noktası Rize'ye taşınır (ondalık hassasiyeti için). */
const YOL_OLCEGI = 10000;
const YOL_X = dunyaX(RIZE.boylam);
const YOL_Y = dunyaY(RIZE.enlem);

function yolYap(cizgiler, kapali) {
  const yol = new Path2D();
  for (const cizgi of cizgiler) {
    cizgi.forEach(([boylam, enlem], i) => {
      const x = (dunyaX(boylam) - YOL_X) * YOL_OLCEGI;
      const y = (dunyaY(enlem) - YOL_Y) * YOL_OLCEGI;
      if (i === 0) yol.moveTo(x, y);
      else yol.lineTo(x, y);
    });
    if (kapali) yol.closePath();
  }
  return yol;
}

/* İki kamera arasındaki uçuş. Dönen fonksiyon t (0-1) alır, ara kamerayı verir. */
function ucusYap(a, b, ekranEni) {
  const ro = 1.25;
  const ro2 = ro * ro;
  const w0 = ekranEni / a.olcek;
  const w1 = ekranEni / b.olcek;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const uzaklik = Math.hypot(dx, dy);

  if (uzaklik < w0 * 1e-4) {
    const s = Math.log(w1 / w0);
    return (t) => ({ x: a.x + dx * t, y: a.y + dy * t, olcek: ekranEni / (w0 * Math.exp(s * t)) });
  }

  const b0 = (w1 * w1 - w0 * w0 + ro2 * ro2 * uzaklik * uzaklik) / (2 * w0 * ro2 * uzaklik);
  const b1 = (w1 * w1 - w0 * w0 - ro2 * ro2 * uzaklik * uzaklik) / (2 * w1 * ro2 * uzaklik);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
  const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const S = (r1 - r0) / ro;

  return (t) => {
    if (t <= 0) return a;
    if (t >= 1) return b;
    const s = t * S;
    const u = (w0 / (ro2 * uzaklik)) * (Math.cosh(r0) * Math.tanh(ro * s + r0) - Math.sinh(r0));
    const w = (w0 * Math.cosh(r0)) / Math.cosh(ro * s + r0);
    return { x: a.x + dx * u, y: a.y + dy * u, olcek: ekranEni / w };
  };
}

class Harita {
  constructor(tuval) {
    this.tuval = tuval;
    this.cizer = tuval.getContext('2d');
    this.kamera = { x: YOL_X, y: YOL_Y, olcek: 20000 };
    this.yerler = [];
    this.etkinKimlik = null;
    this.etkinlik = 0; /* etkin işaretin belirginliği, 0-1 */
    this.adliIsaretler = false; /* true ise bütün işaretlerin adı yazılır */
    this.etiketSagPayi = 12; /* etiketin sağ kenara en az uzaklığı, piksel */
    this.uzerindekiKimlik = null; /* farenin üstünde durduğu işaret */
    this.ulkeGorunumu = 0; /* son karede Türkiye katmanının belirginliği, 0-1 */
    this.isaretGorunumu = 0; /* son karede yer işaretlerinin belirginliği, 0-1 */
    this.etiketKutulari = []; /* son karede yazılan adlar: { yer, kutu: [sol, üst, sağ, alt] } */
    this.cizimBekliyor = false;

    this.yollar = {
      ulke: yolYap(HARITA_VERISI.ulke, true),
      iller: yolYap(HARITA_VERISI.iller, false),
      goller: yolYap(HARITA_VERISI.goller, true),
      rizeMaske: yolYap(HARITA_VERISI.rizeMaske, true),
      rizeSinir: yolYap(HARITA_VERISI.rizeSinir, false)
    };

    this.resimler = KATMANLAR.map((katman) => {
      const resim = new Image();
      resim.addEventListener('load', () => this.cizimIste());
      resim.src = katman.dosya;
      return { ...katman, resim };
    });

    this.boyutlandir();
    document.fonts?.ready.then(() => this.cizimIste());
    document.addEventListener('tema-degisti', () => this.cizimIste());
  }

  boyutlandir() {
    const { clientWidth, clientHeight } = this.tuval;
    this.en = clientWidth;
    this.boy = clientHeight;
    this.yogunluk = Math.min(window.devicePixelRatio || 1, 2);
    this.tuval.width = Math.round(this.en * this.yogunluk);
    this.tuval.height = Math.round(this.boy * this.yogunluk);
    this.cizimIste();
  }

  /* Verilen kutuyu (batı, güney, doğu, kuzey) ekrandaki "alan" dikdörtgenine sığdıran kamera. */
  kutuyaSigdir([bati, guney, dogu, kuzey], alan) {
    const x0 = dunyaX(bati);
    const x1 = dunyaX(dogu);
    const y0 = dunyaY(kuzey);
    const y1 = dunyaY(guney);
    const olcek = Math.min(alan.en / (x1 - x0), alan.boy / (y1 - y0));
    /* Alan ekranın ortasında değilse kamera o kadar kaydırılır. */
    const kaymaX = alan.x + alan.en / 2 - this.en / 2;
    const kaymaY = alan.y + alan.boy / 2 - this.boy / 2;
    return { x: (x0 + x1) / 2 - kaymaX / olcek, y: (y0 + y1) / 2 - kaymaY / olcek, olcek };
  }

  /* Bir noktayı, çevresinde "genislik" derece görünecek biçimde ortalayan kamera. */
  noktayaOdaklan(yer, genislik, alan) {
    const yari = genislik / 2;
    const yariEnlem = yari * 0.62;
    return this.kutuyaSigdir([yer.boylam - yari, yer.enlem - yariEnlem, yer.boylam + yari, yer.enlem + yariEnlem], alan);
  }

  ekranaCevir(boylam, enlem) {
    const { x, y, olcek } = this.kamera;
    return [(dunyaX(boylam) - x) * olcek + this.en / 2, (dunyaY(enlem) - y) * olcek + this.boy / 2];
  }

  kamerayiAyarla(kamera) {
    const { x, y, olcek } = this.kamera;
    /* Harita kayarsa işaret farenin altından çıkar. */
    if (this.uzerindekiKimlik && (kamera.x !== x || kamera.y !== y || kamera.olcek !== olcek)) this.uzerindekiniAyarla(null);
    this.kamera = kamera;
    this.cizimIste();
  }

  /* Ekrandaki (x, y) noktasında bir işaret ya da ad varsa o yeri verir, yoksa null. */
  noktadakiYer(x, y) {
    if (this.ulkeGorunumu > 0.5) {
      const [rizeX, rizeY] = this.ekranaCevir(RIZE.boylam, RIZE.enlem);
      const adinUstunde = Math.abs(x - rizeX) < 45 && y > rizeY - 54 && y < rizeY;
      if (Math.hypot(x - rizeX, y - rizeY) < DOKUNMA_PAYI + 6 || adinUstunde) return RIZE_HEDEFI;
    }
    if (this.isaretGorunumu < 0.5) return null;

    let enYakin = null;
    let enAzUzaklik = DOKUNMA_PAYI;
    for (const yer of this.yerler) {
      const [isaretX, isaretY] = this.ekranaCevir(yer.boylam, yer.enlem);
      const uzaklik = Math.hypot(x - isaretX, y - isaretY);
      if (uzaklik < enAzUzaklik) {
        enYakin = yer;
        enAzUzaklik = uzaklik;
      }
    }
    if (enYakin) return enYakin;
    const ad = this.etiketKutulari.find(({ kutu: [sol, ust, sag, alt] }) => x >= sol && x <= sag && y >= ust && y <= alt);
    return ad ? ad.yer : null;
  }

  /* İşarete ya da adına basılınca secilince(yer) çağrılır. Fare bir işaretin üstüne gelince
     imleç el olur ve adı yazılır. */
  tiklamayiDinle(secilince) {
    const tuvaldekiYer = (olay) => {
      const kutu = this.tuval.getBoundingClientRect();
      return this.noktadakiYer(olay.clientX - kutu.left, olay.clientY - kutu.top);
    };
    this.tuval.addEventListener('click', (olay) => {
      const yer = tuvaldekiYer(olay);
      if (yer) secilince(yer);
    });
    this.tuval.addEventListener('pointermove', (olay) => {
      if (olay.pointerType === 'mouse') this.uzerindekiniAyarla(tuvaldekiYer(olay));
    });
    this.tuval.addEventListener('pointerleave', () => this.uzerindekiniAyarla(null));
  }

  uzerindekiniAyarla(yer) {
    this.tuval.classList.toggle('tiklanir', Boolean(yer));
    const kimlik = yer ? yer.id : null;
    if (kimlik === this.uzerindekiKimlik) return;
    this.uzerindekiKimlik = kimlik;
    this.cizimIste();
  }

  cizimIste() {
    if (this.cizimBekliyor) return;
    this.cizimBekliyor = true;
    requestAnimationFrame(() => {
      this.cizimBekliyor = false;
      this.ciz();
    });
  }

  ciz() {
    const c = this.cizer;
    const aciklik = (this.en / this.kamera.olcek) * 360; /* ekranda görünen boylam aralığı, derece */
    const koyuTema = document.documentElement.dataset.tema === 'koyu';
    this.etiketKutulari = [];

    c.setTransform(this.yogunluk, 0, 0, this.yogunluk, 0, 0);
    c.fillStyle = '#014357';
    c.fillRect(0, 0, this.en, this.boy);
    c.imageSmoothingQuality = 'high';
    this.kabartmayiCiz(c);

    const yolDonusumu = () => {
      const k = this.kamera.olcek / YOL_OLCEGI;
      const kayX = (YOL_X - this.kamera.x) * this.kamera.olcek + this.en / 2;
      const kayY = (YOL_Y - this.kamera.y) * this.kamera.olcek + this.boy / 2;
      c.setTransform(k * this.yogunluk, 0, 0, k * this.yogunluk, kayX * this.yogunluk, kayY * this.yogunluk);
      return 1 / k; /* bu dönüşümde 1 ekran pikselinin uzunluğu */
    };

    const ulkeGorunumu = yumusakGecis(5, 13, aciklik);
    const ilGorunumu = 1 - yumusakGecis(2.6, 7, aciklik);
    const yakinlik = 1 - yumusakGecis(0.8, 1.7, aciklik);
    this.ulkeGorunumu = ulkeGorunumu;
    this.isaretGorunumu = ilGorunumu;

    c.save();
    const piksel = yolDonusumu();
    c.globalAlpha = yumusakGecis(1.6, 4, aciklik);
    c.fillStyle = '#0a8fb5';
    c.fill(this.yollar.goller);

    /* Odak dışını karart: önce Türkiye, yaklaştıkça Rize öne çıkar. */
    this.disariyiKarart(c, this.yollar.ulke, 0.66 * ulkeGorunumu);
    this.disariyiKarart(c, this.yollar.rizeMaske, (0.52 - 0.3 * yakinlik) * ilGorunumu);
    if (koyuTema) this.disariyiKarart(c, null, 0.2);

    c.lineJoin = 'round';
    c.strokeStyle = '#eafff6';
    c.lineWidth = 0.7 * piksel;
    c.globalAlpha = 0.34 * ulkeGorunumu;
    c.stroke(this.yollar.iller);
    c.lineWidth = 1.1 * piksel;
    c.globalAlpha = 0.75 * ulkeGorunumu;
    c.stroke(this.yollar.ulke);
    c.lineWidth = 2 * piksel;
    c.globalAlpha = 0.9 * ilGorunumu * (1 - 0.55 * yakinlik);
    c.stroke(this.yollar.rizeSinir);
    c.restore();

    c.setTransform(this.yogunluk, 0, 0, this.yogunluk, 0, 0);
    this.adlariCiz(c, aciklik);
    if (ulkeGorunumu > 0.02) this.rizeIsaretiniCiz(c, ulkeGorunumu);
    if (ilGorunumu > 0.02) this.isaretleriCiz(c, ilGorunumu);
  }

  kabartmayiCiz(c) {
    for (const { resim, dunya, enAz } of this.resimler) {
      if (!resim.complete || !resim.naturalWidth) continue;
      const en = dunya[2] * this.kamera.olcek;
      if (en < enAz) continue;
      const x = (dunya[0] - this.kamera.x) * this.kamera.olcek + this.en / 2;
      const y = (dunya[1] - this.kamera.y) * this.kamera.olcek + this.boy / 2;
      /* Ayrıntılı katman belirli bir büyüklükten sonra yavaşça belirir. */
      c.globalAlpha = enAz ? yumusakGecis(enAz, enAz * 1.8, en) : 1;
      c.drawImage(resim, x, y, en, dunya[3] * this.kamera.olcek);
    }
    c.globalAlpha = 1;
  }

  disariyiKarart(c, yol, saydamlik) {
    if (saydamlik < 0.01) return;
    const ters = new Path2D();
    const buyuk = YOL_OLCEGI * 2;
    ters.rect(-buyuk, -buyuk, buyuk * 2, buyuk * 2);
    if (yol) ters.addPath(yol);
    c.globalAlpha = saydamlik;
    c.fillStyle = '#00232e';
    c.fill(ters, 'evenodd');
  }

  yaziYaz(c, metin, x, y, dolgu = '#ffffff') {
    c.lineJoin = 'round';
    c.lineWidth = 3.5;
    c.strokeStyle = 'rgba(0, 35, 46, 0.78)';
    c.strokeText(metin, x, y);
    c.fillStyle = dolgu;
    c.fillText(metin, x, y);
  }

  adlariCiz(c, aciklik) {
    const etkin = this.yerler.find((yer) => yer.id === this.etkinKimlik);
    const etkinNokta = etkin && this.ekranaCevir(etkin.boylam, etkin.enlem);
    c.textBaseline = 'middle';

    for (const { ad, enlem, boylam, tur, gorunum, enAzEn = 0, il, altta } of ADLAR) {
      if (this.en < enAzEn || aciklik < gorunum[0] || aciklik > gorunum[1]) continue;
      const pay = (gorunum[1] - gorunum[0]) * 0.12;
      const belirme = Math.min(
        gorunum[0] ? yumusakGecis(gorunum[0], gorunum[0] + pay, aciklik) : 1,
        gorunum[1] < 60 ? 1 - yumusakGecis(gorunum[1] - pay, gorunum[1], aciklik) : 1
      );
      const [x, y] = this.ekranaCevir(boylam, enlem);
      if (x < -80 || y < -20 || x > this.en + 80 || y > this.boy + 20) continue;
      /* Etkin durağın adıyla çakışan ilçe adını gizle. */
      if (etkinNokta && this.etkinlik > 0.3 && Math.abs(etkinNokta[0] - x) < 120 && Math.abs(etkinNokta[1] - y) < 34) continue;
      if (this.adliIsaretler && tur === 'ilce') continue;

      c.globalAlpha = belirme;
      if (tur === 'deniz') {
        c.font = 'italic 500 20px "Sofia Sans", sans-serif';
        c.textAlign = 'center';
        if ('letterSpacing' in c) c.letterSpacing = '5px';
        c.fillStyle = 'rgba(225, 250, 255, 0.72)';
        c.fillText(ad, x, y);
        if ('letterSpacing' in c) c.letterSpacing = '0px';
        continue;
      }
      c.font = `${il ? 700 : 500} ${il ? 17 : 15}px "Sofia Sans", sans-serif`;
      c.textAlign = 'left';
      c.fillStyle = '#ffffff';
      c.fillRect(x - 2.5, y - 2.5, 5, 5);
      if (altta) this.yaziYaz(c, ad, x - 4, y + 19);
      else this.yaziYaz(c, ad, x + 9, y);
    }
    c.globalAlpha = 1;
  }

  rizeIsaretiniCiz(c, saydamlik) {
    const [x, y] = this.ekranaCevir(RIZE.boylam, RIZE.enlem);
    c.globalAlpha = saydamlik;
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 13, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(x, y, 5.5, 0, Math.PI * 2);
    c.fill();
    c.font = '800 34px "Sofia Sans Extra Condensed", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    this.yaziYaz(c, 'Rize', x, y - 22);
    c.globalAlpha = 1;
  }

  isaretleriCiz(c, saydamlik) {
    /* Etkin ve farenin altındaki işaret en son çizilir, ötekilerin üstünde kalsın. */
    const onem = (yer) => (yer.id === this.etkinKimlik ? 2 : yer.id === this.uzerindekiKimlik ? 1 : 0);
    const sirali = [...this.yerler].sort((a, b) => onem(a) - onem(b));
    for (const yer of sirali) {
      const [x, y] = this.ekranaCevir(yer.boylam, yer.enlem);
      if (x < -60 || y < -60 || x > this.en + 60 || y > this.boy + 60) continue;
      const vurgu = yer.id === this.etkinKimlik ? this.etkinlik : 0;
      const ustunde = yer.id === this.uzerindekiKimlik;
      c.globalAlpha = saydamlik;
      if (vurgu > 0) {
        c.strokeStyle = '#ffffff';
        c.lineWidth = 2.5;
        c.globalAlpha = saydamlik * vurgu;
        c.beginPath();
        c.arc(x, y, 12 + 8 * vurgu, 0, Math.PI * 2);
        c.stroke();
        c.globalAlpha = saydamlik;
      }
      c.beginPath();
      c.arc(x, y, 6 + 4 * vurgu + (ustunde ? 2 : 0), 0, Math.PI * 2);
      c.fillStyle = '#004e64';
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = '#ffffff';
      c.stroke();

      if (!this.adliIsaretler && vurgu > 0.05) {
        c.globalAlpha = saydamlik * vurgu;
        c.textBaseline = 'middle';
        c.font = '800 30px "Sofia Sans Extra Condensed", sans-serif';
        /* Ad önce sağa, sığmazsa sola, o da olmazsa işaretin üstüne yazılır. */
        const yaziEni = c.measureText(yer.ad).width;
        if (x + 30 + yaziEni < this.en - this.etiketSagPayi) {
          c.textAlign = 'left';
          this.yaziYaz(c, yer.ad, x + 30, y);
          this.etiketKutusuEkle(yer, x + 30, y - 17, x + 30 + yaziEni, y + 17);
        } else if (x - 30 - yaziEni > 8) {
          c.textAlign = 'right';
          this.yaziYaz(c, yer.ad, x - 30, y);
          this.etiketKutusuEkle(yer, x - 30 - yaziEni, y - 17, x - 30, y + 17);
        } else {
          c.textAlign = 'center';
          this.yaziYaz(c, yer.ad, x, y - 40);
          this.etiketKutusuEkle(yer, x - yaziEni / 2, y - 57, x + yaziEni / 2, y - 23);
        }
      } else if (!this.adliIsaretler && ustunde) {
        this.fareninAdiniYaz(c, yer, x, y);
      }
    }
    if (this.adliIsaretler) this.butunAdlariYaz(c, saydamlik);
    c.globalAlpha = 1;
  }

  etiketKutusuEkle(yer, sol, ust, sag, alt) {
    this.etiketKutulari.push({ yer, kutu: [sol, ust, sag, alt] });
  }

  /* Farenin üstünde durduğu işaretin adı: sağına, sığmazsa soluna. */
  fareninAdiniYaz(c, yer, x, y) {
    c.font = '700 17px "Sofia Sans", sans-serif';
    c.textBaseline = 'middle';
    const yaziEni = c.measureText(yer.ad).width;
    const sagda = x + 16 + yaziEni < this.en - this.etiketSagPayi;
    c.textAlign = sagda ? 'left' : 'right';
    this.yaziYaz(c, yer.ad, sagda ? x + 16 : x - 16, y);
    const sol = sagda ? x + 16 : x - 16 - yaziEni;
    this.etiketKutusuEkle(yer, sol, y - 11, sol + yaziEni, y + 11);
  }

  /* Bütün yerlerin adını, birbirinin ve işaretlerin üstüne binmeden yazar.
     Her ad için sağ, sol, üst ve alt sırayla denenir; hiçbiri boş değilse ad yazılmaz. */
  butunAdlariYaz(c, saydamlik) {
    c.globalAlpha = saydamlik;
    c.font = '600 15px "Sofia Sans", sans-serif';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    const noktalar = this.yerler.map((yer) => ({ yer, konum: this.ekranaCevir(yer.boylam, yer.enlem) }));
    const dolu = noktalar.map(({ konum: [x, y] }) => [x - 9, y - 9, x + 9, y + 9]);
    const cakisir = (k) => dolu.some((d) => k[0] < d[2] && k[2] > d[0] && k[1] < d[3] && k[3] > d[1]);

    for (const { yer, konum: [x, y] } of noktalar) {
      const en = c.measureText(yer.ad).width;
      const adaylar = [[x + 13, y], [x - 13 - en, y], [x - en / 2, y - 20], [x - en / 2, y + 20], [x + 11, y - 16], [x + 11, y + 16], [x - 11 - en, y - 16], [x - 11 - en, y + 16]];
      const yeri = adaylar.find(([sol, orta]) => {
        const kutu = [sol - 2, orta - 8, sol + en + 2, orta + 8];
        return kutu[0] > 4 && kutu[2] < this.en - 4 && !cakisir(kutu);
      });
      if (!yeri) continue;
      dolu.push([yeri[0] - 2, yeri[1] - 8, yeri[0] + en + 2, yeri[1] + 8]);
      this.etiketKutusuEkle(yer, yeri[0] - 2, yeri[1] - 9, yeri[0] + en + 2, yeri[1] + 9);
      this.yaziYaz(c, yer.ad, yeri[0], yeri[1]);
    }
    c.globalAlpha = 1;
  }
}
