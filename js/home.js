(function () {
  'use strict';

  // ---------- Решения для карусели ----------
  var SOL = {
    ai:       { icon: 'ic-superapp', title: 'Суперприложение <br class="br-v2">с&nbsp;ИИ', list: ['Единая точка доступа', 'Мессенджер', 'ИИ-помощник'] },
    hiring:   { icon: 'ic-hiring', title: 'Прием на работу', list: ['На 100% удаленный наем', 'Идентификация через ЕСИА'] },
    holiday:  { icon: 'ic-holiday', title: 'Отпуска', list: ['Прозрачное планирование', 'Контроль пересечений', 'Автоматическое формирование графика'] },
    kedo:     { icon: 'ic-kedo', title: 'Кадровый ЭДО', list: ['Цифровой обмен документами', 'Поддержка всех видов ЭП', 'Соответствие ТК РФ'] },
    trip:     { icon: 'ic-trip', title: 'Командировки', list: ['Быстрое согласование', 'Автоматическое формирование авансового отчета'] },
    services: { icon: 'ic-services', title: 'Управление услугами', list: ['Заявки сотрудников', 'Мониторинг статусов', 'Виджеты и аналитика'] },
    archive:  { icon: 'ic-archive', title: 'Архив кадровых документов', list: ['Хранение на длительных сроках', 'Соответствие 125-ФЗ и Приказу Росархива №77', 'Ролевая модель прав доступа'] }
  };

  // Порядок карточек и геометрия — из макетов Figma (центр — индекс center)
  var VARIANTS = {
    '1': {
      note: 'Плашки на первом экране, у центральной карточки подчёркнут заголовок',
      order: ['ai', 'hiring', 'holiday', 'kedo', 'trip', 'services', 'archive'], center: 3,
      axis: 'x', w: 250, h: 270, scales: [1, .922, .885, .84], offs: [0, 188, 360, 523], nav: 60
    },
    '2': {
      note: 'Квадратные карточки со стрелкой в кружке',
      order: ['archive', 'services', 'trip', 'ai', 'hiring', 'holiday', 'kedo'], center: 3,
      axis: 'x', w: 270, h: 270, scales: [1, .926, .852, .778], offs: [0, 205, 390, 555], nav: 60
    },
    '3': {
      note: 'Вертикальная карусель справа от заголовка',
      order: ['services', 'trip', 'holiday', 'kedo', 'ai', 'hiring', 'archive'], center: 3,
      axis: 'y', w: 320, h: 70, scales: [1, .9375, .875, .8125], offs: [0, 57.5, 110, 158], nav: 0
    }
  };

  var SPEED = 500; // мс — как у CoverflowSlider на hrpro.directum.ru

  function slideHTML(key) {
    var s = SOL[key];
    return '<div class="solution__head">' +
        '<img class="solution__icon" src="img/main/' + s.icon + '.png" width="70" height="70" alt="">' +
        '<img class="solution__arrow" src="img/main/card-arrow.svg" width="32" height="32" alt="">' +
      '</div>' +
      '<div class="solution__body">' +
        '<p class="solution__title">' + s.title + '</p>' +
        '<div class="solution__list">' + s.list.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div>' +
      '</div>';
  }

  // ---------- Коверфлоу-карусель (горизонтальная или вертикальная) ----------
  function Coverflow(root) {
    this.root = root;
    this.stage = root.querySelector('.solutions__stage');
    this.track = root.querySelector('.solutions__track');
    this.prev = root.querySelector('.solutions__nav--prev');
    this.next = root.querySelector('.solutions__nav--next');
    this.busy = false;
    this.bind();
  }

  Coverflow.prototype.setup = function (cfg) {
    this.cfg = cfg;
    this.n = cfg.order.length;
    this.len = this.n * 2; // две копии — чтобы карточки въезжали и уезжали за край, а не прыгали
    var html = '';
    for (var j = 0; j < this.len; j++) {
      var clone = j >= this.n;
      html += '<a class="solution" href="#" draggable="false"' + (clone ? ' aria-hidden="true" tabindex="-1"' : '') + '>' +
        slideHTML(cfg.order[j % this.n]) + '</a>';
    }
    this.track.innerHTML = html;
    this.nodes = Array.prototype.slice.call(this.track.children);
    this.cur = cfg.center;
    this.prevD = null;
    this.layout(false);
  };

  // смещение карточки j от центра: -n..n-1
  Coverflow.prototype.offsetOf = function (j) {
    var d = ((j - this.cur) % this.len + this.len) % this.len;
    return d >= this.n ? d - this.len : d;
  };

  Coverflow.prototype.metrics = function () {
    var c = this.cfg, sc = c.scales, off = c.offs;
    if (c.axis === 'y') return { side: 3, k: 1 };
    var W = this.stage.clientWidth;
    var need = function (s) { return 2 * (off[s] + c.w * sc[s] / 2) + 2 * c.nav; };
    var side = 3;
    // берём максимум карточек, пока их можно уменьшить не сильнее чем до 80%
    while (side > 1 && W / need(side) < .8) side--;
    var k = Math.min(1, W / need(side));
    if (side === 1) k = Math.max(k, Math.min(1, (W - 2 * c.nav + 40) / c.w));
    return { side: side, k: k };
  };

  Coverflow.prototype.slot = function (o, m) {
    var c = this.cfg, sc = c.scales, off = c.offs, a = Math.abs(o), side = m.side;
    var s, d, hidden = a > side;
    if (hidden) {
      s = sc[side] - (sc[side - 1] - sc[side]);
      d = off[side] + (off[side] - off[side - 1]);
    } else { s = sc[a]; d = off[a]; }
    d *= o < 0 ? -1 : 1;
    return { scale: s * m.k, d: d * m.k, opacity: hidden ? 0 : 1, z: 100 - Math.min(a, side + 1) * 10 - (o > 0 ? 1 : 0), hidden: hidden };
  };

  Coverflow.prototype.layout = function (animate) {
    var c = this.cfg, m = this.metrics();
    if (c.axis === 'x') this.root.style.height = Math.round(c.h * m.k) + 'px';
    else this.root.style.height = '';
    var cx = this.stage.clientWidth / 2, cy = this.stage.clientHeight / 2;
    var self = this, newD = [];
    this.nodes.forEach(function (node, j) {
      var o = self.offsetOf(j), st = self.slot(o, m);
      newD[j] = o;
      var was = self.prevD ? self.prevD[j] : null;
      // переход из скрытой зоны слева в скрытую справа (и наоборот) — без анимации
      var jump = was === null || (Math.abs(was) > m.side && Math.abs(o) > m.side && (was < 0) !== (o < 0));
      node.classList.toggle('is-animated', !!animate && !jump);
      var x = c.axis === 'x' ? cx + st.d : cx;
      var y = c.axis === 'y' ? cy + st.d : cy;
      node.style.left = (x - c.w / 2) + 'px';
      node.style.top = (y - c.h / 2) + 'px';
      node.style.transform = 'scale(' + st.scale + ')';
      node.style.opacity = st.opacity;
      node.style.zIndex = st.z;
      node.style.visibility = st.hidden && !animate ? 'hidden' : '';
      node.style.pointerEvents = st.hidden ? 'none' : '';
      node.classList.toggle('is-current', o === 0);
      if (j < self.n) node.setAttribute('tabindex', o === 0 ? '0' : '-1');
    });
    this.prevD = newD;
    this.side = m.side;
  };

  Coverflow.prototype.go = function (steps) {
    if (this.busy || !steps) return;
    this.busy = true;
    this.cur += steps;
    this.layout(true);
    var self = this;
    setTimeout(function () {
      self.busy = false;
      self.cur = ((self.cur % self.len) + self.len) % self.len;
      self.layout(false);
    }, SPEED);
  };

  Coverflow.prototype.bind = function () {
    var self = this;
    this.prev.addEventListener('click', function () { self.go(-1); });
    this.next.addEventListener('click', function () { self.go(1); });

    // Перетаскивание мышью и свайп (порог 50px, как на сайте)
    var start = null, moved = false;
    var pos = function (e) { return self.cfg.axis === 'y' ? e.clientY : e.clientX; };
    this.stage.addEventListener('pointerdown', function (e) {
      if (self.busy || (e.pointerType === 'mouse' && e.button !== 0)) return;
      start = pos(e); moved = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (start !== null && Math.abs(pos(e) - start) > 5) moved = true;
    });
    window.addEventListener('pointerup', function (e) {
      if (start === null) return;
      var dx = pos(e) - start;
      start = null;
      if (moved && Math.abs(dx) >= 50) self.go(dx < 0 ? 1 : -1);
    });
    window.addEventListener('pointercancel', function () { start = null; });

    // Клик по боковой карточке — переезд к ней
    this.track.addEventListener('click', function (e) {
      var node = e.target.closest('.solution');
      if (!node) return;
      e.preventDefault();
      if (moved) { moved = false; return; }
      var o = self.offsetOf(self.nodes.indexOf(node));
      if (o !== 0 && Math.abs(o) <= self.side) self.go(o);
    });

    this.stage.setAttribute('tabindex', '0');
    this.stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); self.go(-1); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); self.go(1); }
    });

    var t;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(function () { if (!self.busy) self.layout(false); }, 100);
    });
  };

  // ---------- Карточки «Одна HR-платформа» (как на hrpro.directum.ru) ----------
  document.querySelectorAll('[data-platform-cards]').forEach(function (root) {
    var cards = Array.prototype.slice.call(root.querySelectorAll('[data-platform-card]'));
    function expand(card, focus) {
      cards.forEach(function (c) {
        var on = c === card, btn = c.querySelector('[data-platform-card-toggle]');
        c.classList.toggle('platform-card--expanded', on);
        btn.setAttribute('aria-expanded', String(on));
        btn.tabIndex = on ? -1 : 0;
      });
      if (focus) card.focus({ preventScroll: true });
    }
    cards.forEach(function (c) {
      c.querySelector('[data-platform-card-toggle]').addEventListener('click', function () { expand(c, true); });
    });
  });

  // ---------- Вариант страницы ----------
  var slider = new Coverflow(document.querySelector('[data-solutions]'));
  var note = document.querySelector('[data-variant-note]');
  var params = new URLSearchParams(location.search);
  var variant = VARIANTS[params.get('v')] ? params.get('v') : '1';

  function setVariant(v) {
    variant = v;
    document.body.setAttribute('data-variant', v);
    slider.setup(VARIANTS[v]);
    note.textContent = VARIANTS[v].note;
    document.querySelectorAll('[data-page-variants] button').forEach(function (b) {
      var on = b.getAttribute('data-value') === v;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on);
    });
    var q = new URLSearchParams(location.search);
    q.set('v', v);
    history.replaceState(null, '', location.pathname + '?' + q.toString() + location.hash);
  }

  document.querySelector('[data-page-variants]').addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (btn) setVariant(btn.getAttribute('data-value'));
  });
  setVariant(variant);

  // Сворачивание панели (запоминаем в браузере)
  var toggle = document.querySelector('.variants__toggle');
  var body = document.getElementById('variants-body');
  function setCollapsed(collapsed) {
    body.hidden = collapsed;
    toggle.setAttribute('aria-expanded', !collapsed);
  }
  var saved = null;
  try { saved = localStorage.getItem('variantsCollapsed'); } catch (e) {}
  setCollapsed(saved === null ? window.innerWidth < 768 : saved === '1');
  toggle.addEventListener('click', function () {
    var collapsed = !body.hidden;
    setCollapsed(collapsed);
    try { localStorage.setItem('variantsCollapsed', collapsed ? '1' : '0'); } catch (e) {}
  });
})();
