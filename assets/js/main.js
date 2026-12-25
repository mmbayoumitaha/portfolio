// Nav tone, scroll reveal, hero deck parallax, and the screen lightbox.
(function () {
  var nav = document.getElementById('nav');
  var sentinel = document.querySelector('.hero__sentinel');

  function setSolid(solid) {
    if (!nav) return;
    nav.classList.toggle('nav--solid', solid);
    nav.classList.toggle('nav--over', !solid);
  }

  if (sentinel && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        setSolid(e.boundingClientRect.top < 0);
      });
    }, { threshold: 0 }).observe(sentinel);
  } else {
    window.addEventListener('scroll', function () {
      setSolid(window.scrollY > window.innerHeight * 0.7);
    }, { passive: true });
  }

  var items = document.querySelectorAll('[data-reveal]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.06 });
    items.forEach(function (el) { io.observe(el); });
  }

  // gentle parallax on the hero deck
  var deck = document.querySelector('.deck');
  if (deck && !reduce) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var y = Math.min(window.scrollY, window.innerHeight);
        deck.style.transform = 'translate3d(0,' + (y * 0.06).toFixed(1) + 'px,0)';
        ticking = false;
      });
    }, { passive: true });
  }

  // captions, keyed by image src, so any image can be enlarged with its label
  var caps = {};
  Array.prototype.forEach.call(document.querySelectorAll('template.shots__set'), function (tpl) {
    Array.prototype.forEach.call(tpl.content.querySelectorAll('img'), function (im) {
      var cap = im.getAttribute('data-cap');
      if (cap) caps[im.getAttribute('src')] = cap;
    });
  });

  var openLb = null;

  function createLightbox(set, title) {
    var box = null, imgEl, capEl, countEl, index = 0, opener = null;

    function paint(n) {
      index = (n + set.length) % set.length;
      imgEl.src = set[index].src;
      imgEl.alt = set[index].cap;
      capEl.textContent = set[index].cap;
      countEl.textContent = (index < 9 ? '0' : '') + (index + 1) + ' / ' + set.length;
    }

    function build() {
      box = document.createElement('div');
      box.className = 'lb';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', title + ' screens');
      box.innerHTML =
        '<div class="lb__bar"><span class="lb__title">' + title + '</span><span class="lb__count"></span>' +
        '<button class="lb__close" type="button">Close' +
        '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button></div>' +
        '<div class="lb__stage"><img class="lb__img" alt=""></div>' +
        '<div class="lb__foot"><p class="lb__cap"></p><div class="lb__nav">' +
        '<button type="button" data-step="-1">Prev</button><button type="button" data-step="1">Next</button>' +
        '</div></div>';
      document.body.appendChild(box);
      imgEl = box.querySelector('.lb__img');
      capEl = box.querySelector('.lb__cap');
      countEl = box.querySelector('.lb__count');
      box.querySelector('.lb__close').addEventListener('click', close);
      box.querySelectorAll('[data-step]').forEach(function (b) {
        b.addEventListener('click', function () { paint(index + parseInt(b.getAttribute('data-step'), 10)); });
      });
      box.addEventListener('click', function (e) { if (e.target === box || e.target.classList.contains('lb__stage')) close(); });
    }

    function open(n, trigger) {
      opener = trigger || null;
      if (!box) build();
      paint(n);
      box.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      openLb = close;
      box.querySelector('.lb__close').focus();
    }

    function close() {
      if (!box) return;
      box.classList.remove('is-open');
      document.body.style.overflow = '';
      openLb = null;
      if (opener) opener.focus();
    }

    document.addEventListener('keydown', function (e) {
      if (!box || !box.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); paint(index + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); paint(index - 1); }
    });

    return { open: open, isOpen: function () { return !!box && box.classList.contains('is-open'); }, el: function () { return box; } };
  }

  // project galleries
  Array.prototype.forEach.call(document.querySelectorAll('[data-shots]'), function (group) {
    var tpl = group.querySelector('template.shots__set');
    var imgs = tpl ? [].slice.call(tpl.content.querySelectorAll('img')) : [];
    if (!imgs.length) return;

    var set = imgs.map(function (im) {
      return { src: im.getAttribute('src'), cap: im.getAttribute('data-cap') || '' };
    });
    var head = group.closest('article') ? group.closest('article').querySelector('.project__title') : null;
    var lb = createLightbox(set, head ? head.textContent.trim() : '');

    group.querySelectorAll('[data-i]').forEach(function (btn) {
      btn.addEventListener('click', function () { lb.open(parseInt(btn.getAttribute('data-i'), 10), btn); });
    });
  });

  // the scrolling strip opens the same enlargement
  var strip = document.querySelector('.marquee');
  if (strip) {
    var firstSet = strip.querySelector('.marquee__set');
    var buttons = firstSet ? [].slice.call(firstSet.querySelectorAll('.marquee__item')) : [];
    if (buttons.length) {
      var stripSet = buttons.map(function (btn) {
        var im = btn.querySelector('img');
        var src = im ? im.getAttribute('src') : '';
        return { src: src, cap: caps[src] || '' };
      });
      var stripLb = createLightbox(stripSet, 'MediFlow Pro');
      strip.querySelectorAll('.marquee__item').forEach(function (btn) {
        btn.addEventListener('click', function () {
          stripLb.open(parseInt(btn.getAttribute('data-i'), 10) || 0, btn);
        });
      });
    }
  }
})();
