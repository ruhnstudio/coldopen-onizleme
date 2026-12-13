/* Pafta bülteni: formu sayfadan ayrılmadan gönderir. Adres boşsa gönderim kapalı.
   data-kip="bekletme": kayıt alınır, onay e-postası gönderen adres kurulunca gider (13 Ara, 1213p). */
(function () {
  'use strict';
  var form = document.querySelector('.abone-form');
  if (!form) return;
  var durum = form.querySelector('.abone-durum');
  var dugme = form.querySelector('button');
  form.querySelector('[name=kaynak]').value = location.pathname;
  function yaz(metin, hata) { durum.textContent = metin; durum.classList.toggle('hata', !!hata); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var adres = form.getAttribute('data-adres');
    if (!adres) { yaz('Bülten henüz açılmadı. Haber almak için WhatsApp\'tan yazabilirsiniz.', true); return; }
    if (form.web.value) return; /* tuzak alanı dolu: bot */
    dugme.disabled = true;
    yaz('Gönderiliyor…');
    fetch(adres, { method: 'POST', mode: 'no-cors', body: new FormData(form) })
      .then(function () {
        form.reset();
        form.querySelector('[name=kaynak]').value = location.pathname;
        /* bekletme kipi: gönderen adres kurulana dek onay e-postası sonradan gider */
        yaz(form.getAttribute('data-kip') === 'bekletme'
          ? 'Kaydınız alındı. İlk bülten çıkmadan önce adresinizi doğrulamak için e-posta göndereceğiz.'
          : 'Onay e-postası gönderdik. Gelen kutunuzdaki bağlantıya basınca abonelik başlar.');
      })
      .catch(function () { yaz('Gönderilemedi. Bağlantınızı kontrol edip yeniden deneyin.', true); })
      .then(function () { dugme.disabled = false; });
  });
})();
