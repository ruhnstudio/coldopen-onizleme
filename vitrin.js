// Cold Open · ana sayfa v14 "vitrin" (18 Ara 2026)
// Kesit filmi, o an görünen işin adı, imleci izleyen iş önizlemesi, okundukça yanan söz.
// Kesit sıraları medya/showreel/KUNYE.md tablosundan (13 Ara, ffprobe ve sahne tespitiyle doğrulandı).
const bul = s => document.querySelector(s)
const kok = document.documentElement, govde = document.body
const dar = matchMedia('(max-width:800px),(max-aspect-ratio:9/10)')
const azalt = matchMedia('(prefers-reduced-motion:reduce)')
const ince = matchMedia('(hover:hover) and (pointer:fine)')
const sabit = new URLSearchParams(location.search).get('sabit') === '1'
const tasarruf = !!(navigator.connection && navigator.connection.saveData)
const sakin = () => sabit || azalt.matches
if (sabit) kok.classList.add('sakin')
govde.classList.add('etkin')

/* Menü (telefon) */
const menu = bul('#menu'), yollar = bul('#yollar')
function menuAc(acik) {
  menu.setAttribute('aria-expanded', String(acik))
  yollar.classList.toggle('goster', acik)
}
menu.hidden = !dar.matches
menu.onclick = () => {
  menuAc(!yollar.classList.contains('goster'))
  if (yollar.classList.contains('goster')) yollar.querySelector('a').focus()
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && yollar.classList.contains('goster')) { menuAc(false); menu.focus() }
})
document.addEventListener('click', e => { if (!menu.contains(e.target)) menuAc(false) })
document.addEventListener('focusin', e => { if (!e.target.closest('header')) menuAc(false) })

/* Sayfa içi bağlantılar */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
    const hedef = bul(a.hash)
    if (!hedef) return
    e.preventDefault()
    hedef.tabIndex = -1
    hedef.focus({ preventScroll: true })
    hedef.scrollIntoView({ behavior: sakin() ? 'instant' : 'smooth' })
    history.replaceState(null, '', a.hash)
  })
})

/* Kesit filmi */
const ISLER = {
  db: { ad: 'Dough & Beef', tur: 'mutfak filmi', yol: 'isler/' }, // DB-KART: vaka onaylanınca isler/dough-beef-web/
  danis: { ad: 'Danış Bodrum', tur: 'gastronomi filmi', yol: 'isler/#k-konak' },
  ak: { ad: 'Aydın Kardeşler', tur: 'gayrimenkul filmi · havadan', yol: 'isler/#k-gayri' },
  ruins: { ad: 'Ruins Luxury Resort', tur: 'konaklama filmi · havadan', yol: 'isler/#k-konak' },
  ssc: { ad: 'Sunset Social Club', tur: 'atölye tanıtımı', yol: 'isler/uzman-atolye/' }
}
const KESIT = {
  masa: { src: 'medya/showreel/reel-masa.mp4', afis: 'medya/showreel/reel-poster.webp',
    parca: [[0, 'db'], [2, 'danis'], [3.2, 'db'], [4.2, 'ak'], [5.2, 'danis'], [6.6, 'ak'], [7.8, 'db'], [9.8, 'danis'], [10.8, 'db'], [12.2, 'danis'], [13.4, 'ak']] },
  tel: { src: 'medya/showreel/reel-tel.mp4', afis: 'medya/showreel/reel-poster-tel.webp',
    parca: [[0, 'ruins'], [1.2, 'danis'], [2.4, 'ssc'], [3.6, 'db'], [5.6, 'ruins'], [7.6, 'db'], [8.6, 'ssc'], [9.6, 'ak'], [10.6, 'db'], [11.6, 'ssc'], [12.6, 'danis'], [14, 'db'], [16, 'db']] }
}
const reel = bul('#reel'), simdi = bul('.simdi'), hareket = bul('#hareket')
let durdu = sakin() || tasarruf, kesit = null, sonParca = -1, gorunur = true, izleme = 0
const oynat = v => { const s = v.play(); if (s) s.catch(() => {}) }

function parcaGoster() {
  if (!kesit) return
  const p = kesit.parca, t = reel.currentTime
  let i = 0
  while (i + 1 < p.length && t >= p[i + 1][0] - 0.03) i++
  if (i === sonParca) return
  sonParca = i
  const is = ISLER[p[i][1]]
  simdi.querySelector('b').textContent = is.ad
  simdi.querySelector('.tur').textContent = is.tur
  simdi.href = is.yol
}
function izle() {
  parcaGoster()
  if (reel.paused) { izleme = 0; return }
  izleme = reel.requestVideoFrameCallback ? reel.requestVideoFrameCallback(izle) : requestAnimationFrame(izle)
}
reel.addEventListener('playing', () => { simdi.hidden = false; if (!izleme) izle() })
reel.addEventListener('seeked', parcaGoster)

function reelKur() {
  const k = dar.matches ? KESIT.tel : KESIT.masa
  if (k === kesit) return
  kesit = k; sonParca = -1
  reel.poster = k.afis
  reel.src = k.src
  reel.preload = durdu ? 'none' : 'auto'
  parcaGoster()
  if (!durdu && gorunur) oynat(reel)
}
new IntersectionObserver(([g]) => {
  gorunur = g.isIntersecting
  if (!gorunur) reel.pause()
  else if (!durdu) oynat(reel)
}, { threshold: 0.08 }).observe(bul('#acilis'))

/* Hareketi durdur / başlat: bütün videolar */
function hareketYaz() {
  hareket.setAttribute('aria-pressed', String(durdu))
  hareket.querySelector('span').textContent = durdu ? 'Hareketi başlat' : 'Hareketi durdur'
  govde.classList.toggle('durgun', durdu)
}
hareket.hidden = false
hareketYaz()
hareket.onclick = () => {
  durdu = !durdu
  hareketYaz()
  if (durdu) document.querySelectorAll('video').forEach(v => v.pause())
  else { reel.preload = 'auto'; if (gorunur) oynat(reel) }
}

/* Seçili işler: imleci izleyen önizleme (yalnız fare, hareket izniyle) */
const liste = bul('.liste'), onizleme = bul('.onizleme')
if (liste && onizleme) {
  const ogeler = new Map()
  let hx = 0, hy = 0, x = 0, y = 0, aktif = null, dongu = 0
  function oge(a) {
    if (ogeler.has(a)) return ogeler.get(a)
    const afis = a.querySelector('img')
    let el
    if (a.dataset.video) {
      el = document.createElement('video')
      el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'auto'
      el.poster = afis.currentSrc || afis.src
      el.src = a.dataset.video
    } else {
      el = document.createElement('img')
      el.src = afis.currentSrc || afis.src; el.alt = ''
      if (afis.classList.contains('kagit-zemin')) el.className = 'kagit-zemin'
    }
    onizleme.appendChild(el)
    ogeler.set(a, el)
    return el
  }
  // Önizleme sol sütunda, başlığın altında durur; imlecin yüksekliğini izler, yatayda imlece hafif kayar.
  // Böylece görüntü imleçle akar ama ne başlığı ne de bir işin adını örter.
  const baslik = bul('#isler .yapis')
  function hedefX() {
    const b = baslik.getBoundingClientRect(), r = liste.getBoundingClientRect(), g = onizleme.offsetWidth
    const kay = Math.max(0, Math.min(1, (hx - r.left) / r.width)) * 40
    return Math.min(r.left - g / 2 - 24, b.left + g / 2 + kay)
  }
  function hedefY() {
    const h = onizleme.offsetHeight
    const enAz = Math.max(16, baslik.getBoundingClientRect().bottom + 28) + h / 2
    const enCok = innerHeight - h / 2 - 16
    return enAz > enCok ? enCok : Math.max(enAz, Math.min(enCok, hy))
  }
  function adim() {
    const tx = hedefX(), ty = hedefY()
    const dx = tx - x, dy = ty - y
    x += dx * 0.14; y += dy * 0.14
    const egim = Math.max(-5, Math.min(5, dy * 0.03))
    onizleme.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${egim.toFixed(2)}deg)`
    dongu = (Math.abs(dx) + Math.abs(dy) > 0.4) ? requestAnimationFrame(adim) : 0
  }
  function sec(a) {
    if (aktif === a) return
    if (aktif) { const eski = ogeler.get(aktif); eski.classList.remove('etkin'); if (eski.pause) eski.pause() }
    aktif = a
    onizleme.classList.toggle('gor', !!a)
    if (!a) return
    const el = oge(a)
    el.classList.add('etkin')
    if (el.play && !durdu) oynat(el)
  }
  const acik = () => ince.matches && !sakin()
  liste.querySelectorAll('a').forEach(a => {
    a.addEventListener('pointerenter', e => {
      if (!acik() || e.pointerType !== 'mouse') return
      hx = e.clientX; hy = e.clientY
      if (!aktif) { x = hedefX(); y = hedefY(); adim() }
      sec(a)
    })
    a.addEventListener('focus', () => { if (acik()) { const r = a.getBoundingClientRect(); hx = r.left + r.width / 2; hy = r.top + r.height / 2; if (!aktif) { x = hedefX(); y = hedefY() } sec(a); if (!dongu) dongu = requestAnimationFrame(adim) } })
    a.addEventListener('blur', () => sec(null))
  })
  liste.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return
    hx = e.clientX; hy = e.clientY
    if (!dongu) dongu = requestAnimationFrame(adim)
  })
  liste.addEventListener('pointerleave', () => sec(null))
  addEventListener('scroll', () => { if (aktif && !liste.matches(':hover') && !liste.contains(document.activeElement)) sec(null) }, { passive: true })
}

/* Biz: söz okundukça yanar */
const soz = bul('.soz')
let kelimeler = []
if (soz && !sakin()) {
  soz.innerHTML = soz.textContent.trim().split(/\s+/).map(k => `<span class="k">${k}</span>`).join(' ')
  soz.classList.add('bol')
  kelimeler = [...soz.querySelectorAll('.k')]
}
function sozYak() {
  if (!kelimeler.length) return
  const r = soz.getBoundingClientRect(), h = innerHeight
  const oran = Math.min(1, Math.max(0, (h * 0.85 - r.top) / (h * 0.3 + r.height)))
  const sinir = Math.round(oran * kelimeler.length)
  kelimeler.forEach((k, i) => k.classList.toggle('yandi', i < sinir))
}

/* Üst çubuk kâğıt bölümlerde açık renge geçer */
const kagitlar = [...document.querySelectorAll('.kagit')]
function renk() {
  govde.classList.toggle('acik', kagitlar.some(k => { const r = k.getBoundingClientRect(); return r.top <= 38 && r.bottom > 38 }))
}

let bekliyor = false
function kaydir() {
  if (bekliyor) return
  bekliyor = true
  requestAnimationFrame(() => { bekliyor = false; renk(); sozYak() })
}
addEventListener('scroll', kaydir, { passive: true })
addEventListener('resize', () => { menu.hidden = !dar.matches; menuAc(false); reelKur(); kaydir() })
azalt.addEventListener('change', () => location.reload())

reelKur()
kaydir()
