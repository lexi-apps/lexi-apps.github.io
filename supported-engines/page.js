// Supported engines — text search + platform pill filter (no dependencies, no inline handlers).
(function () {
  var tools = document.querySelector('[data-eng-tools]');
  var input = document.getElementById('eng-filter');
  var rows = Array.prototype.slice.call(document.querySelectorAll('.eng'));
  var empty = document.querySelector('[data-eng-empty]');
  var ocrNote = document.querySelector('[data-eng-ocr-note]');
  var counts = Array.prototype.slice.call(document.querySelectorAll('[data-eng-n]'));
  var platBtns = Array.prototype.slice.call(document.querySelectorAll('[data-eng-plat]'));
  if (!tools || !input || !rows.length) return;

  var activePlat = 'all';

  var norm = function (s) {
    var t = String(s || '').toLowerCase().replace(new RegExp(String.fromCharCode(0x131), 'g'), 'i');
    return t.normalize('NFD').replace(new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g'), '');
  };
  var hay = rows.map(function (r) { return norm(r.textContent + ' ' + (r.getAttribute('data-k') || '')); });
  var plats = rows.map(function (r) {
    return (r.getAttribute('data-plat') || 'win linux').split(/\s+/).filter(Boolean);
  });

  function syncButtons() {
    platBtns.forEach(function (btn) {
      var on = btn.getAttribute('data-eng-plat') === activePlat;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.classList.toggle('btn--solid', on);
    });
  }

  function apply() {
    var words = norm(input.value).split(/\s+/).filter(Boolean);
    var shown = 0;
    rows.forEach(function (r, i) {
      var platOk = activePlat === 'all' || plats[i].indexOf(activePlat) !== -1;
      var textOk = words.every(function (w) { return hay[i].indexOf(w) !== -1; });
      var ok = platOk && textOk;
      r.hidden = !ok;
      if (ok) shown += 1;
    });
    counts.forEach(function (c) { c.textContent = String(shown); });
    if (empty) empty.hidden = shown !== 0;
    if (ocrNote) ocrNote.hidden = activePlat !== 'ocr';
  }

  platBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = btn.getAttribute('data-eng-plat') || 'all';
      activePlat = (next !== 'all' && next === activePlat) ? 'all' : next;
      syncButtons();
      apply();
    });
  });

  tools.hidden = false;
  syncButtons();
  input.addEventListener('input', apply);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (input.value) {
        input.value = '';
        apply();
      } else if (activePlat !== 'all') {
        activePlat = 'all';
        syncButtons();
        apply();
      }
    }
  });
  apply();
})();
