/* Pafta e-posta kaydı (23 Ara 2026). Ana sayfa ve Pafta aynı dosyayı kullanır.
   Adres formun kendisinde (action). Boşsa kayıt kapalıdır ve form bunu söyler; adres hiçbir yere gitmez. */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('form[data-haber]'), function (f) {
    var e = f.querySelector('input[type=email]'), dugme = f.querySelector('button'), durum = f.querySelector('[data-hb-durum]');
    var kapali = f.hasAttribute('data-kapali');
    function yaz(m, hata) { durum.textContent = m; f.classList.toggle('hb-hata', !!hata); }
    e.addEventListener('input', function () { if (f.classList.contains('hb-hata')) { yaz(''); e.removeAttribute('aria-invalid'); } });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (kapali) { yaz('Önizleme: kayıt kutusu daha açılmadı, adresiniz alınmadı.', true); return; }
      dugme.disabled = true; yaz('Gönderiliyor.');
      var v = new URLSearchParams(new FormData(f)), kes = new AbortController(), sure = setTimeout(function () { kes.abort(); }, 15000);
      fetch(f.action, { method: 'POST', body: v, headers: { accept: 'application/json' }, signal: kes.signal }).then(function (r) { return r.json(); }).then(function (c) {
        if (c.kod === 'tamam') { f.classList.add('hb-oldu'); yaz(c.baslik + ' ' + c.metin); f.reset(); durum.focus(); }
        else { yaz(c.metin, true); if (c.kod === 'adres') { e.setAttribute('aria-invalid', 'true'); e.focus(); } }
      }).catch(function () { yaz('Bağlantı kurulamadı, kayıt alınmadı. Birazdan yeniden deneyin.', true); }).then(function () { clearTimeout(sure); dugme.disabled = false; });
    });
  });
})();
