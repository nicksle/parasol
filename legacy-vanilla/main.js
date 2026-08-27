/* ============================================================
   PARASOL — paginated scroll behavior
   The snapping itself is pure CSS (see styles.css). This file adds:
     1. page dots built from the sections
     2. active section tracking (dots + nav)
     3. keyboard paging (arrows / page up-down / home / end)
     4. reveal-on-enter for .reveal elements
   ============================================================ */
(function () {
  var pages = Array.prototype.slice.call(document.querySelectorAll('.page'));
  var pager = document.querySelector('.pager');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  var current = 0;

  /* ---------- 1. dots ---------- */
  var dots = pages.map(function (page, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', page.dataset.label || 'Section ' + (i + 1));
    b.addEventListener('click', function () { goTo(i); });
    pager.appendChild(b);
    return b;
  });

  function goTo(i) {
    i = Math.max(0, Math.min(pages.length - 1, i));
    pages[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- 2. which page are we on ---------- */
  function setCurrent(i) {
    if (i === current) return;
    current = i;
    dots.forEach(function (d, n) { d.classList.toggle('current', n === i); });
    var id = pages[i].id;
    navLinks.forEach(function (a) {
      a.classList.toggle('current', a.getAttribute('href') === '#' + id);
    });
  }

  var activeObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) setCurrent(pages.indexOf(e.target));
    });
  }, { threshold: 0.55 });
  pages.forEach(function (p) { activeObserver.observe(p); });

  setCurrent(0);
  dots[0].classList.add('current');

  /* ---------- 3. keyboard paging ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;

    switch (e.key) {
      case 'ArrowDown': case 'PageDown': case ' ':
        e.preventDefault(); goTo(current + 1); break;
      case 'ArrowUp': case 'PageUp':
        e.preventDefault(); goTo(current - 1); break;
      case 'Home':
        e.preventDefault(); goTo(0); break;
      case 'End':
        e.preventDefault(); goTo(pages.length - 1); break;
    }
  });

  /* ---------- 4. reveal on enter ---------- */
  var reveal = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.classList.toggle('show', e.isIntersecting); });
  }, { threshold: 0.25 });
  document.querySelectorAll('.reveal').forEach(function (el) { reveal.observe(el); });

  /* ---------- misc ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
