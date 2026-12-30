/* דף הקטלוג: סימון פריטים, הודעת וואטסאפ מוכנה, הגדלת תמונה */
(function () {
  'use strict';
  var PHONE = '972523373497';
  var KEY = 'dudu-catalog-picks';
  var grid = document.getElementById('catGrid');
  var count = document.getElementById('catCount');
  var send = document.getElementById('catSend');
  var picks = [];

  try { picks = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* storage unavailable */ }
  if (!Array.isArray(picks)) picks = [];

  var items = Array.prototype.slice.call(grid.querySelectorAll('.cat-item[data-n]'));

  function render() {
    var lines = [];
    items.forEach(function (li) {
      var on = picks.indexOf(li.dataset.n) !== -1;
      var btn = li.querySelector('.cat-item__pick');
      li.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? 'סומן' : 'אהבתי';
      if (on) lines.push('מספר ' + li.dataset.n + ': ' + li.dataset.name);
    });
    count.textContent = !lines.length ? 'סמנו מה אהבתם' : lines.length === 1 ? 'סימנתם פריט אחד' : 'סימנתם ' + lines.length + ' פריטים';
    var msg = lines.length
      ? 'היי דודו, אלה הכלים שאהבתי בקטלוג:\n' + lines.join('\n') + '\n\nהנה תמונה של הגג או המרפסת:'
      : 'היי דודו, ראיתי את הקטלוג ואשמח להתייעץ לגבי הגג או המרפסת שלי.';
    send.href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(msg);
  }

  var dlg = document.getElementById('catDlg');
  var dlgImg = document.getElementById('catDlgImg');
  var dlgCap = document.getElementById('catDlgCap');

  grid.addEventListener('click', function (e) {
    var pick = e.target.closest('.cat-item__pick');
    var zoom = e.target.closest('.cat-item__zoom');
    if (pick) {
      var n = pick.closest('.cat-item').dataset.n;
      var i = picks.indexOf(n);
      if (i === -1) picks.push(n); else picks.splice(i, 1);
      try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch (err) { /* storage unavailable */ }
      render();
    } else if (zoom && dlg.showModal) {
      var img = zoom.querySelector('img');
      dlgImg.src = zoom.dataset.full;
      dlgImg.alt = img.alt;
      dlgCap.textContent = zoom.closest('.cat-item').querySelector('h3').textContent;
      dlg.showModal();
    }
  });

  document.getElementById('catDlgX').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

  render();
})();
