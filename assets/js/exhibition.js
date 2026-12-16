// 個展首頁：走進展間才亮燈、館內指標「你在」、懸浮緊急出口、沿牆前進的展品
(function () {
  var rooms = Array.prototype.slice.call(document.querySelectorAll('[data-room]'));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var here = document.querySelector('[data-here]');
  var exit = document.querySelector('[data-exit]');
  var works = document.getElementById('works');
  var onWorksEnter = function () {};

  function setCurrent(room) {
    if (here) here.textContent = room.getAttribute('data-room');
    navLinks.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + room.id); });
    if (exit) {
      var atTop = room.id === 'top';
      exit.classList.toggle('is-hidden', atTop);
      exit.tabIndex = atTop ? -1 : 0;
    }
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var on = e.isIntersecting && e.intersectionRatio >= 0.2;
        var wasLit = e.target.classList.contains('is-lit');
        if (on === wasLit) return;
        e.target.classList.toggle('is-lit', on);
        if (on && e.target === works) onWorksEnter();
      });
    }, { threshold: [0, 0.2, 0.5] });
    rooms.forEach(function (r) { io.observe(r); });
  } else {
    rooms.forEach(function (r) { r.classList.add('is-lit'); });
  }

  // 「你在」：以視線高度（畫面 40% 處）所在的展間為準
  var current = null;
  function updateCurrent() {
    var eye = window.innerHeight * 0.4;
    for (var k = 0; k < rooms.length; k++) {
      var r = rooms[k].getBoundingClientRect();
      if (r.top <= eye && r.bottom > eye) {
        if (rooms[k] !== current) { current = rooms[k]; setCurrent(current); }
        return;
      }
    }
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; updateCurrent(); });
  }, { passive: true });
  updateCurrent();

  // ---- 展品沿牆前進 ----
  if (!works) return;
  var track = works.querySelector('.track');
  var pieces = Array.prototype.slice.call(works.querySelectorAll('.exhibit'));
  var counter = works.querySelector('[data-counter]');
  var N = pieces.length;
  var INTERVAL = 3000;
  var i = 0;
  var paused = false;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var timer = null;

  function show(k) {
    i = (k + N) % N;
    track.style.setProperty('--i', i);
    pieces.forEach(function (el, n) {
      var active = n === i;
      el.classList.toggle('is-active', active);
      el.classList.toggle('is-next', n === (i + 1) % N);
      el.setAttribute('aria-hidden', active ? 'false' : 'true');
      el.querySelectorAll('a').forEach(function (a) { a.tabIndex = active ? 0 : -1; });
    });
    if (counter) counter.textContent = '0' + (i + 1);
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (works.classList.contains('is-lit') && !paused && !reduceMotion) show(i + 1);
      schedule();
    }, INTERVAL);
  }

  works.querySelector('[data-prev]').addEventListener('click', function () { show(i - 1); schedule(); });
  works.querySelector('[data-next]').addEventListener('click', function () { show(i + 1); schedule(); });
  works.addEventListener('mouseenter', function () { paused = true; });
  works.addEventListener('mouseleave', function () { paused = false; });
  works.addEventListener('focusin', function () { paused = true; });
  works.addEventListener('focusout', function (e) { if (!works.contains(e.relatedTarget)) paused = false; });
  onWorksEnter = function () { show(0); schedule(); };

  show(0);
  schedule();
})();
