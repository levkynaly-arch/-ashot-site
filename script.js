/* ============================================================
   АШОТ — script.js
   Заставка, роутер страниц без перезагрузок, мобильное меню,
   скролл-анимации, форма. Чистый JS, без библиотек.
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  /* ---------- Заставка (раз за сессию, пропускается кликом/клавишей) ---------- */
  var splash = $('.splash');
  if (splash && (REDUCED || sget('ashot-intro'))) { splash.parentNode.removeChild(splash); }
  else if (splash) {
    var splashDone = false;
    var closeSplash = function () {
      if (splashDone || !splash.parentNode) return;
      splashDone = true;
      splash.classList.add('hide');
      sset('ashot-intro', '1');
      window.setTimeout(function () { if (splash.parentNode) splash.parentNode.removeChild(splash); }, 650);
    };
    splash.addEventListener('click', closeSplash);
    window.addEventListener('keydown', closeSplash);
    window.setTimeout(closeSplash, 2800);
  }

  /* ---------- Роутер БЕЗ смены URL (не ломается в превью) ---------- */
  var META = {
    '/':        { t: 'АШОТ — шаурмичная с характером | Нижний Новгород', d: 'Шаурмичная «АШОТ»: мясо с гриля, тёплый лаваш, фирменные соусы. Цены от 170 ₽. Меню, заявка, контакты и карта.' },
    '/menu':    { t: 'Меню и цены — шаурмичная «АШОТ»', d: 'Меню «АШОТ»: классическая, огненная и говяжья шаурма, комбо, соусы и напитки. Шаурма от 170 ₽, комбо от 360 ₽.' },
    '/about':   { t: 'О заведении — шаурмичная «АШОТ»', d: 'История «АШОТ»: с 2019 года, маринад 12 часов, три фирменных соуса и упаковка, которая держит тепло.' },
    '/contacts':{ t: 'Контакты и как добраться — «АШОТ»', d: 'Адрес, телефон и часы работы «АШОТ»: Нижний Новгород, ул. Рождественская, 24. Карта, маршрут, Telegram и WhatsApp.' },
    '/order':   { t: 'Оформить заявку — шаурмичная «АШОТ»', d: 'Форма заявки на шаурму «АШОТ»: имя, телефон, комментарий. Подтверждаем заказ по телефону.' },
    '/privacy': { t: 'Политика конфиденциальности — «АШОТ»', d: 'Какие данные собирает форма заявки «АШОТ», зачем и как их удалить.' },
    '/thanks':  { t: 'Спасибо за заявку — «АШОТ»', d: 'Заявка принята.', n: 1 }
  };
  var NOT_FOUND_META = { t: 'Страница не найдена — «АШОТ»', d: 'Такой страницы нет. Вернитесь на главную или в меню.', n: 1 };
  var KNOWN = { '/': 1, '/menu': 1, '/about': 1, '/contacts': 1, '/order': 1, '/thanks': 1, '/privacy': 1 };

  function setMeta(attr, key, val) {
    var el = document.head.querySelector('meta[' + attr + '="' + key + '"]');
    if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
    el.setAttribute('content', val);
  }

  function routeFromHash() {
    var h = window.location.hash;
    if (!h || h === '#') return null;
    var p = h.slice(1);
    if (p.length > 1 && p.charAt(p.length - 1) === '/') p = p.slice(0, -1);
    if (p.charAt(0) !== '/') return null;
    return p || '/';
  }

  var current = (function () {
    var h = routeFromHash();
    if (h) return KNOWN[h] ? h : '/404';
    var s = sget('ashot-route');
    if (s && (KNOWN[s] || s === '/404')) return s;
    return '/';
  })();

  function activate(route) {
    var known = KNOWN.hasOwnProperty(route);
    var key = known ? route : '/404';
    $$('.page').forEach(function (p) {
      p.classList.toggle('active', p.getAttribute('data-page') === key);
    });

    var m = known ? META[route] : NOT_FOUND_META;
    document.title = m.t;
    setMeta('name', 'description', m.d);
    setMeta('name', 'robots', m.n ? 'noindex, nofollow' : 'index, follow');
    setMeta('property', 'og:title', m.t);
    setMeta('property', 'og:description', m.d);

    $$('.nav-links a').forEach(function (a) {
      if (a.getAttribute('data-to') === route) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    if (key === '/thanks') {
      var ok = sget('ashot-order-ok') === '1';
      var okEl = $('#thanks-ok'), noEl = $('#thanks-no');
      if (okEl) okEl.style.display = ok ? '' : 'none';
      if (noEl) noEl.style.display = ok ? 'none' : '';
    }

    document.body.classList.toggle('no-cta', key === '/order' || key === '/thanks');
    closeMobile();
    try { window.scrollTo(0, 0); } catch (e) {}
    window.requestAnimationFrame(observeReveals);
  }

  function go(route) {
    current = route;
    sset('ashot-route', route);
    activate(route);
  }

  /* Все внутренние ссылки [data-to]: переключение страницы без перезагрузки */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var t = e.target;
    while (t && t !== document) {
      if (t.tagName === 'A' && t.hasAttribute('data-to')) break;
      t = t.parentNode;
    }
    if (!t || t === document) return;
    e.preventDefault();
    go(t.getAttribute('data-to'));
  });

  window.addEventListener('hashchange', function () {
    var r = routeFromHash();
    if (r && r !== current) go(r);
  });

  /* ---------- Мобильное меню ---------- */
  var burger = $('#burger'), mmenu = $('#m-menu'), head = $('.site-head'), burgerIc = $('#burger-ic');
  function closeMobile() {
    if (!mmenu) return;
    mmenu.classList.remove('open');
    head.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    if (burgerIc) burgerIc.innerHTML = '<use href="#i-menu"/>';
    document.body.classList.remove('lock');
  }
  if (burger && mmenu) {
    burger.addEventListener('click', function () {
      var open = mmenu.classList.toggle('open');
      head.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      if (burgerIc) burgerIc.innerHTML = open ? '<use href="#i-x"/>' : '<use href="#i-menu"/>';
      document.body.classList.toggle('lock', open);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMobile(); });
  }

  /* ---------- Шапка при скролле ---------- */
  var onScroll = function () { head.classList.toggle('scrolled', window.scrollY > 24); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Появление блоков при скролле ---------- */
  var io = null;
  if ('IntersectionObserver' in window && !REDUCED) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '-60px 0px' });
  }
  function observeReveals() {
    $$('.rv:not(.in)').forEach(function (el) {
      if (io) io.observe(el); else el.classList.add('in');
    });
  }

  /* ---------- Якоря категорий в меню ---------- */
  $$('.pill').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = document.getElementById(b.getAttribute('data-target'));
      if (t) t.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* ---------- Заглушки фото при ошибке загрузки ---------- */
  document.addEventListener('error', function (e) {
    var el = e.target;
    if (el && el.tagName === 'IMG' && el.parentNode && el.parentNode.classList) {
      el.parentNode.classList.add('noimg');
    }
  }, true);
  $$('img').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0 && img.parentNode) img.parentNode.classList.add('noimg');
  });

  /* ---------- Форма заявки ---------- */
  var form = $('#order-form');
  if (form) {
    /* НА GitHub PAGES серверной части нет — оставь null: форма честно покажет
       баннер «не подключён» с кнопками звонка/мессенджеров.
       Если позже подключишь приём заявок (например, Formspree) —
       впиши сюда URL, который выдаст сервис, и форма заработает. */
    var ORDER_ENDPOINT = null;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var trap = form.querySelector('[name="trap"]');
      if (trap && trap.value) return; // honeypot против ботов

      $$('.err-msg', form).forEach(function (n) { n.parentNode.removeChild(n); });
      var name = $('#f-name'), phone = $('#f-phone'), consent = $('#f-consent');
      name.classList.remove('err'); phone.classList.remove('err');
      var ok = true;
      function fail(el, msg) {
        ok = false; el.classList.add('err');
        var p = document.createElement('p'); p.className = 'err-msg'; p.textContent = msg;
        el.parentNode.appendChild(p);
      }
      if (name.value.trim().length < 2) fail(name, 'Имя — минимум 2 символа');
      var d = phone.value.replace(/\D/g, '');
      if (d.length < 10 || d.length > 15) fail(phone, 'Введите номер: 10–15 цифр, например +7 900 000-00-00');
      if (!consent.checked) {
        ok = false;
        var p2 = document.createElement('p'); p2.className = 'err-msg';
        p2.textContent = 'Без согласия мы не сможем принять заявку';
        consent.parentNode.appendChild(p2);
      }
      if (!ok) return;

      var note = $('#form-note');
      if (!ORDER_ENDPOINT) { note.style.display = 'block'; return; }

      // Для будущего подключения (Formspree / свой бэкенд):
      // fetch(ORDER_ENDPOINT, { method:'POST', headers:{'Content-Type':'application/json'},
      //   body: JSON.stringify({ name: name.value.trim(), phone: phone.value.trim(),
      //     comment: $('#f-comment').value.trim(), sentAt: new Date().toISOString() }) })
      //   .then(function (r) { return r.json(); })
      //   .then(function (data) { if (data && data.ok) { sset('ashot-order-ok','1'); go('/thanks'); } })
      //   .catch(function () { note.style.display = 'block'; });
    });
  }

  /* ---------- Год в подвале ---------- */
  var y = $('#year');
  if (y) y.textContent = String(new Date().getFullYear());

  /* ---------- Старт ---------- */
  activate(current);
})();