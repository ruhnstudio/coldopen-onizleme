// Ağırdan · etiketin adı, eki ve şişesi
// Her şey tarayıcıda olur, yazılan ad hiçbir yere gitmez.

// a, e, ı, i, o, ö, u, ü ve şapkalı üç harf
const UNLULER = "aeıioöuüâîû";
const HARF_DISI = /[^a-zçğıöşüâîû]/g;

// Kalın ünlüyle bitip ince ek alan yerleşik adlar (Kemal’in, Hilal’in)
const INCE_L = new Set([
  "kemal", "cemal", "celal", "bilal", "hilal", "nihal", "zuhal", "ikbal", "visal", "zülal", "icmal"
]);

/** Ada doğru iyelik ekini takar: Ayşe’nin, Murat’ın, Umut’un, Ümit’in. */
export function payMetni(hamAd) {
  const ad = String(hamAd || "").trim().replace(/\s+/g, " ");
  if (!ad) return { ust: "Kimin", alt: "payı?", tam: "Kimin payı?" };

  const son = ad.toLocaleLowerCase("tr-TR").split(" ").pop().replace(HARF_DISI, "");
  let ek = "in";
  if (son === "su") {
    ek = "yun";
  } else if (son && !INCE_L.has(son)) {
    const unluler = [...son].filter((h) => UNLULER.includes(h));
    const u = unluler.length ? unluler[unluler.length - 1] : "e";
    if ("aı".includes(u)) ek = "ın";
    else if ("ou".includes(u)) ek = "un";
    else if ("öüû".includes(u)) ek = "ün";
    if (UNLULER.includes(son[son.length - 1])) ek = "n" + ek;
  }
  return { ust: `${ad}’${ek}`, alt: "payı", tam: `${ad}’${ek} payı` };
}

const EN = 1200;
const BOY = 1600;
const YAZI = '"Roboto Flex", sans-serif';

function markaYollari() {
  return [...document.querySelectorAll("#kelime-agirdan path")].map((p) => new Path2D(p.getAttribute("d")));
}

/** Yalnız mürekkep: marka, sızan yağ, ad. Baskıda da şişede de aynı çizim kullanılır. */
function murekkep(ctx, metin, yollar) {
  ctx.save();
  const olcek = 1.06;
  ctx.translate((EN - 532 * olcek) / 2 - 18, 168);
  ctx.scale(olcek, olcek);
  ctx.fillStyle = "#a39d12";
  ctx.fill(new Path2D("M134 157C136 220 138.200 330 138.700 412C139 421 140 425 141 426C142 425 143 421 143.300 412C143.800 330 146 220 148 157Z"));
  ctx.fillStyle = "#1c2016";
  yollar.forEach((y) => ctx.fill(y, "evenodd"));
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#1c2016";
  let boy = 176;
  do {
    ctx.font = `700 ${boy}px ${YAZI}`;
    boy -= 4;
  } while (ctx.measureText(metin.ust).width > 730 && boy > 60);
  ctx.fillText(metin.ust, EN / 2, 940);
  ctx.font = `420 92px ${YAZI}`;
  ctx.fillText(metin.alt, EN / 2, 1062);

  ctx.font = `520 44px ${YAZI}`;
  ctx.fillText("Soğuk sıkım zeytinyağı", EN / 2, 1440);
}

/** 1200 x 1600, baskıya giden düz etiket. */
function duzEtiket(tuval, metin, yollar) {
  tuval.width = EN;
  tuval.height = BOY;
  const ctx = tuval.getContext("2d");
  ctx.fillStyle = "#ece9da";
  ctx.fillRect(0, 0, EN, BOY);
  murekkep(ctx, metin, yollar);
}

// Fotoğraftaki etiketin yeri. Ham karede ölçüldü, oran olarak yazıldı.
const SILINDIR = { orta: 0.498, yaricap: 0.142, ust: 0.3536, alt: 0.8193, ustKavis: -0.002, altKavis: 0.0055 };

function siseyeSar(tuval, foto, metin, yollar, ara) {
  const W = tuval.width;
  const H = tuval.height;
  const ctx = tuval.getContext("2d");

  if (!foto) {
    // Fotoğraf gelmediyse boş kutu yerine etiketin kendisi görünsün
    duzEtiket(ara, metin, yollar);
    ctx.fillStyle = "#33362a";
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(ara, W * 0.24, H * 0.24, W * 0.52, (W * 0.52 * BOY) / EN);
    return;
  }

  ara.width = EN;
  ara.height = BOY;
  murekkep(ara.getContext("2d"), metin, yollar);

  const ust = SILINDIR.ust * H;
  const boy = (SILINDIR.alt - SILINDIR.ust) * H;
  const oran = boy / BOY;
  const r = SILINDIR.yaricap * W;
  const cx = SILINDIR.orta * W;

  // Mürekkebi önce ayrı bir katmanda silindire sarıp sonra kağıda bastırıyoruz
  const sargi = document.createElement("canvas");
  sargi.width = W;
  sargi.height = H;
  const s = sargi.getContext("2d");
  const N = 180;
  const uc = 1.42;
  for (let i = 0; i < N; i++) {
    const a0 = -uc + (2 * uc * i) / N;
    const a1 = -uc + (2 * uc * (i + 1)) / N;
    const k = Math.cos((a0 + a1) / 2);
    const x0 = cx + r * Math.sin(a0);
    const x1 = cx + r * Math.sin(a1);
    const y0 = ust + SILINDIR.ustKavis * H * k;
    const y1 = ust + boy + SILINDIR.altKavis * H * k;
    s.drawImage(ara, EN / 2 + (a0 * r) / oran, 0, ((a1 - a0) * r) / oran, BOY, x0, y0, x1 - x0 + 0.4, y1 - y0);
  }

  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.drawImage(foto, 0, 0, W, H);
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.94;
  ctx.drawImage(sargi, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
}

function dosyaAdi(ad) {
  const cevir = { ğ: "g", ü: "u", ş: "s", ı: "i", ö: "o", ç: "c", "â": "a", "î": "i", "û": "u" };
  const temiz = ad.trim().toLocaleLowerCase("tr-TR").replace(/./g, (h) => cevir[h] || h).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return temiz ? `agirdan-${temiz}.png` : "agirdan-etiket.png";
}

export function etiketBolumunuBaslat({ onOdakDegisimi } = {}) {
  const girdi = document.getElementById("ad-girdi");
  const canli = document.getElementById("etiket-canli");
  const indir = document.getElementById("etiket-indir");
  const tuval = document.getElementById("sise-tuval");
  const bolum = document.getElementById("etiket");
  if (!girdi || !tuval) return;

  const yollar = markaYollari();
  const ara = document.createElement("canvas");
  let foto = null;
  let fotoIstendi = false;
  let bekleyen = 0;

  function ciz() {
    bekleyen = 0;
    const metin = payMetni(girdi.value);
    if (fotoIstendi) siseyeSar(tuval, foto, metin, yollar, ara);
    if (canli && canli.textContent !== metin.tam) canli.textContent = metin.tam;
    tuval.setAttribute("aria-label", `Zeytinyağı şişesi. Etikette Ağırdan, altında: ${metin.tam}`);
  }

  function planla() {
    if (!bekleyen) bekleyen = requestAnimationFrame(ciz);
  }

  function fotoyuGetir() {
    if (fotoIstendi) return;
    const img = new Image();
    img.src = "./kare/sise.webp";
    img.onload = () => { foto = img; fotoIstendi = true; planla(); };
    img.onerror = () => { fotoIstendi = true; planla(); };
  }

  // Şişe, bölüme bir ekran kala indirilir
  if ("IntersectionObserver" in window) {
    const goz = new IntersectionObserver((k) => {
      if (k.some((e) => e.isIntersecting)) { goz.disconnect(); fotoyuGetir(); }
    }, { rootMargin: "160% 0px" });
    goz.observe(bolum);
  } else {
    fotoyuGetir();
  }

  girdi.addEventListener("input", planla);
  girdi.addEventListener("keydown", (e) => { if (e.key === "Enter") girdi.blur(); });
  if (onOdakDegisimi) {
    girdi.addEventListener("focus", () => onOdakDegisimi(true));
    girdi.addEventListener("blur", () => onOdakDegisimi(false));
  }

  indir.addEventListener("click", () => {
    const baski = document.createElement("canvas");
    duzEtiket(baski, payMetni(girdi.value), yollar);
    baski.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = dosyaAdi(girdi.value);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, "image/png");
  });

  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load(`700 90px ${YAZI}`, "Ağış"), document.fonts.load(`420 90px ${YAZI}`, "payı")]).then(planla, planla);
  }
  ciz();
}
