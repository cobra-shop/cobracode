/* Google Analytics 4 — Cobra Code (cobracode.dev) */
(function () {
  var GA_ID = 'G-TXVSSXRDL7';
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);
})();

(function () {
  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  var burger = document.querySelector('.burger');
  var links = document.getElementById('navLinks');
  if (burger && links) {
    burger.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // theme: dark (default) / light, remembered across pages
  var tBtn = document.getElementById('themeToggle');
  function applyTheme(mode) {
    if (mode === 'light') { document.documentElement.setAttribute('data-theme', 'light'); }
    else { document.documentElement.removeAttribute('data-theme'); }
    if (tBtn) tBtn.setAttribute('aria-pressed', mode === 'light' ? 'true' : 'false');
  }
  if (tBtn) {
    applyTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
    tBtn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('cobra-theme', next); } catch (e) {}
      applyTheme(next);
    });
  }

  // subscription buttons stay inert until a payment link is configured
  ['subscribeBtn', 'subscribeOnceBtn'].forEach(function (id) {
    var btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('click', function (e) {
      var url = btn.getAttribute('data-gumroad');
      if (!url) {
        e.preventDefault();
        var note = document.getElementById('subscribeNote');
        if (note) {
          note.textContent = 'الدفع لسه مش مفتوح. أول ما يتفعل، الزرار ده هينقلك لصفحة الدفع.';
          note.style.color = '#ffc857';
        }
      } else {
        btn.setAttribute('href', url);
      }
    });
  });
})();
