/* ==========================================================================
 * fancy.js — 灵动交互 & 动画增强脚本
 * 纯原生 JS，无外部依赖；在 hux-blog.js 之后加载
 * ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var win = window;
  var reduceMotion = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = win.matchMedia && win.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#06b6d4', '#a855f7', '#22c55e'];

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function el(tag, cls, html) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  }
  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ------------------------------------------------------------
   * 0. 背景柔和漂浮光球 + 昼夜主题初始化
   * ---------------------------------------------------------- */
  function initAmbient() {
    if (reduceMotion) return;
    var wrap = el('div', 'fx-ambient',
      '<div class="fx-blob fx-blob-1"></div>' +
      '<div class="fx-blob fx-blob-2"></div>' +
      '<div class="fx-blob fx-blob-3"></div>');
    doc.body.insertBefore(wrap, doc.body.firstChild);
  }

  function applyTheme(theme) {
    if (theme === 'dark') {
      doc.documentElement.setAttribute('data-theme', 'dark');
    } else {
      doc.documentElement.removeAttribute('data-theme');
    }
    var icon = $('#fx-theme-btn .fx-theme-icon');
    if (icon) {
      icon.className = 'fa fx-theme-icon ' + (theme === 'dark' ? 'fa-sun-o' : 'fa-moon-o');
    }
  }

  function spawnHorizonBeam(toDark) {
    if (reduceMotion) return;
    var beam = el('div', 'fx-horizon-beam' + (toDark ? ' is-to-dark' : ''));
    doc.body.appendChild(beam);
    setTimeout(function () { beam.remove(); }, 950);
  }

  /* ------------------------------------------------------------
   * 1. 顶部阅读进度条 + 右下角灵动工具栏（昼夜切换 + 回到顶部）
   * ---------------------------------------------------------- */
  function initDockAndProgress() {
    var bar = el('div');
    bar.id = 'fx-progress';
    doc.body.appendChild(bar);

    var dock = el('div', 'fx-dock');

    // 昼夜主题切换按钮
    var savedTheme = '';
    try { savedTheme = localStorage.getItem('fx-theme') || ''; } catch (e) {}
    var isDark = savedTheme === 'dark';
    var themeBtn = el('button', 'fx-fab fx-magnetic',
      '<i class="fa fx-theme-icon ' + (isDark ? 'fa-sun-o' : 'fa-moon-o') + '"></i>');
    themeBtn.id = 'fx-theme-btn';
    themeBtn.type = 'button';
    themeBtn.title = '切换昼夜主题';
    themeBtn.setAttribute('aria-label', '切换昼夜主题');
    var FX_MODES = ['veil-down', 'veil-diag', 'iris-bloom', 'horizon-open'];
    var fxIdx = 0;
    try { fxIdx = parseInt(localStorage.getItem('fx-theme-mode') || '0', 10) || 0; } catch (e) {}

    themeBtn.addEventListener('click', function () {
      var nextDark = doc.documentElement.getAttribute('data-theme') !== 'dark';
      var mode = FX_MODES[fxIdx % FX_MODES.length];
      fxIdx = (fxIdx + 1) % FX_MODES.length;
      try { localStorage.setItem('fx-theme-mode', String(fxIdx)); } catch (e) {}

      var commit = function () {
        applyTheme(nextDark ? 'dark' : 'light');
        try { localStorage.setItem('fx-theme', nextDark ? 'dark' : 'light'); } catch (e) {}
      };
      if (!reduceMotion && typeof doc.startViewTransition === 'function') {
        var r = themeBtn.getBoundingClientRect();
        doc.documentElement.style.setProperty('--tx', (r.left + r.width / 2) + 'px');
        doc.documentElement.style.setProperty('--ty', (r.top + r.height / 2) + 'px');
        doc.documentElement.setAttribute('data-theme-fx', mode);
        doc.documentElement.classList.add('fx-theme-sweeping');
        var vt = doc.startViewTransition(commit);
        vt.finished.finally(function () {
          doc.documentElement.classList.remove('fx-theme-sweeping');
          doc.documentElement.removeAttribute('data-theme-fx');
        });
      } else {
        commit();
      }
    });
    dock.appendChild(themeBtn);
    applyTheme(isDark ? 'dark' : 'light');

    // 回到顶部按钮（带进度圆环）
    var R = 22, C = 2 * Math.PI * R;
    var topBtn = el('button', 'fx-fab fx-magnetic', '' +
      '<svg class="fx-ring" width="48" height="48" viewBox="0 0 50 50">' +
      '<defs><linearGradient id="fx-grad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#6366f1"/><stop offset="60%" stop-color="#ec4899"/><stop offset="100%" stop-color="#f59e0b"/>' +
      '</linearGradient></defs>' +
      '<circle class="fx-ring-bg" cx="25" cy="25" r="' + R + '"/>' +
      '<circle class="fx-ring-fg" cx="25" cy="25" r="' + R + '" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"/>' +
      '</svg><i class="fa fa-arrow-up fx-arrow"></i>');
    topBtn.id = 'fx-top';
    topBtn.type = 'button';
    topBtn.title = '回到顶部';
    topBtn.setAttribute('aria-label', '回到顶部');
    topBtn.addEventListener('click', function () {
      if (!reduceMotion) {
        topBtn.classList.add('fx-launch');
        setTimeout(function () { topBtn.classList.remove('fx-launch'); }, 800);
      }
      win.scrollTo({ top: 0, behavior: 'smooth' });
    });
    dock.appendChild(topBtn);
    doc.body.appendChild(dock);

    var ring = $('.fx-ring-fg', topBtn);
    var ticking = false;
    function update() {
      ticking = false;
      var h = doc.documentElement.scrollHeight - win.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, win.pageYOffset / h)) : 0;
      bar.style.transform = 'scaleX(' + p + ')';
      ring.style.strokeDashoffset = C * (1 - p);
      topBtn.classList.toggle('fx-show', win.pageYOffset > 360);
    }
    win.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    win.addEventListener('resize', update);
    update();
  }

  /* ------------------------------------------------------------
   * 2. Header：逐字标题、打字机、粒子网络、波浪、视差、阅读时长胶囊
   * ---------------------------------------------------------- */
  function splitChars(h1) {
    if (!h1 || h1.dataset.fxSplit) return;
    h1.dataset.fxSplit = '1';
    var text = h1.textContent.trim();
    h1.textContent = '';
    h1.setAttribute('aria-label', text);
    Array.from(text).forEach(function (ch, i) {
      var s = el('span', 'fx-char' + (ch === ' ' ? ' fx-space' : ''));
      s.setAttribute('aria-hidden', 'true');
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      s.style.animationDelay = (0.045 * i + 0.08) + 's';
      h1.appendChild(s);
    });
  }

  function typewriter(node, delay) {
    var text = node.textContent.trim();
    if (!text) return;
    node.style.minHeight = node.offsetHeight + 'px';
    node.textContent = '';
    node.classList.add('fx-typing');
    var i = 0;
    var chars = Array.from(text);
    setTimeout(function step() {
      node.textContent = chars.slice(0, ++i).join('');
      if (i < chars.length) {
        setTimeout(step, rand(38, 100));
      } else {
        setTimeout(function () { node.classList.remove('fx-typing'); }, 2500);
      }
    }, delay);
  }

  function addWaves(header) {
    var svgNS = 'http://www.w3.org/2000/svg';
    var wrap = doc.createElementNS(svgNS, 'svg');
    wrap.setAttribute('class', 'fx-waves');
    wrap.setAttribute('viewBox', '0 24 150 28');
    wrap.setAttribute('preserveAspectRatio', 'none');
    wrap.innerHTML =
      '<defs><path id="fx-wave-path" d="M-160 44c30 0 58-18 88-18s58 18 88 18 58-18 88-18 58 18 88 18v44h-352z"/></defs>' +
      '<g><use class="fx-wave" href="#fx-wave-path" xlink:href="#fx-wave-path" x="48" y="0"/>' +
      '<use class="fx-wave" href="#fx-wave-path" xlink:href="#fx-wave-path" x="48" y="3"/>' +
      '<use class="fx-wave" href="#fx-wave-path" xlink:href="#fx-wave-path" x="48" y="6"/></g>';
    header.appendChild(wrap);
  }

  function addScrollHint(header) {
    var hint = el('div', 'fx-scroll-hint');
    hint.title = '向下滚动';
    hint.addEventListener('click', function () {
      win.scrollTo({ top: header.offsetTop + header.offsetHeight - 50, behavior: 'smooth' });
    });
    header.appendChild(hint);
  }

  function addReadingPill(header) {
    var postBody = $('.post-container');
    var heading = $('.post-heading', header);
    if (!postBody || !heading) return;
    var raw = (postBody.innerText || '').trim();
    if (raw.length < 40) return;
    var cn = (raw.match(/[\u4e00-\u9fa5]/g) || []).length;
    var en = (raw.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[a-zA-Z0-9]+/g) || []).length;
    var words = cn + en;
    var mins = Math.max(1, Math.round(cn / 320 + en / 200));
    var pill = el('div', 'fx-reading-pill',
      '<span><i class="fa fa-file-text-o"></i> 约 ' + words + ' 字</span>' +
      '<span>·</span>' +
      '<span><i class="fa fa-clock-o"></i> 预计阅读 ' + mins + ' 分钟</span>');
    heading.appendChild(pill);
  }

  /* 可交互粒子网络：鼠标靠近时粒子连线并轻柔吸引 */
  function addParticles(header) {
    var canvas = el('canvas', 'fx-particles');
    header.insertBefore(canvas, header.firstChild);
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(win.devicePixelRatio || 1, 2);
    var W, H, pts = [], mouse = { x: -9999, y: -9999 }, visible = true, raf;

    function resize() {
      W = header.offsetWidth;
      H = header.offsetHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(90, (W * H) / 13500));
      pts = [];
      for (var i = 0; i < n; i++) {
        pts.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: rand(-0.38, 0.38), vy: rand(-0.38, 0.38),
          r: rand(1.1, 2.7), c: COLORS[i % 4]
        });
      }
    }

    function frame() {
      ctx.clearRect(0, 0, W, H);
      var i, j, p, q, dx, dy, d;
      for (i = 0; i < pts.length; i++) {
        p = pts[i];
        dx = mouse.x - p.x; dy = mouse.y - p.y;
        d = Math.sqrt(dx * dx + dy * dy);
        if (d < 165 && d > 1) { p.vx += dx / d * 0.032; p.vy += dy / d * 0.032; }
        p.vx *= 0.985; p.vy *= 0.985;
        if (Math.abs(p.vx) < 0.08) p.vx += rand(-0.05, 0.05);
        if (Math.abs(p.vy) < 0.08) p.vy += rand(-0.05, 0.05);
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.shadowColor = p.c;
        ctx.shadowBlur = 9;
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      for (i = 0; i < pts.length; i++) {
        p = pts[i];
        for (j = i + 1; j < pts.length; j++) {
          q = pts[j];
          dx = p.x - q.x; dy = p.y - q.y;
          d = dx * dx + dy * dy;
          if (d < 11500) {
            ctx.strokeStyle = 'rgba(255,255,255,' + (0.24 * (1 - d / 11500)) + ')';
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        dx = p.x - mouse.x; dy = p.y - mouse.y;
        d = dx * dx + dy * dy;
        if (d < 28000) {
          ctx.strokeStyle = 'rgba(253,230,138,' + (0.65 * (1 - d / 28000)) + ')';
          ctx.lineWidth = 1.05;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
      raf = visible ? requestAnimationFrame(frame) : null;
    }

    header.addEventListener('mousemove', function (e) {
      var r = header.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    header.addEventListener('mouseleave', function () { mouse.x = mouse.y = -9999; });

    if ('IntersectionObserver' in win) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(frame);
      }).observe(header);
    }
    doc.addEventListener('visibilitychange', function () {
      visible = !doc.hidden;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    });

    var rt;
    win.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 200); });
    resize();
    raf = requestAnimationFrame(frame);
  }

  function parallax(header) {
    var inner = $('.container', header);
    if (!inner) return;
    var ticking = false;
    win.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var y = win.pageYOffset, h = header.offsetHeight;
        if (y > h) return;
        inner.style.transform = 'translate3d(0,' + (y * 0.28) + 'px,0)';
        inner.style.opacity = String(Math.max(0, 1 - y / (h * 0.8)));
        header.style.backgroundPositionY = 'calc(50% + ' + (y * 0.35) + 'px)';
        var hint = $('.fx-scroll-hint', header);
        if (hint) {
          var ho = Math.max(0, 1 - y / 70);
          hint.style.animation = 'none';
          hint.style.opacity = String(ho);
          hint.style.pointerEvents = ho > 0.1 ? 'auto' : 'none';
        }
      });
    }, { passive: true });
  }

  function initHeader() {
    var header = $('.intro-header');
    if (!header) return;
    var h1 = $('h1', header);
    var isPost = !!$('.post-heading', header);

    if (!reduceMotion) splitChars(h1);
    if (!isPost) {
      var sub = $('.site-heading .subheading, .page-heading .subheading', header);
      if (sub && !reduceMotion) typewriter(sub, 650);
    } else {
      addReadingPill(header);
    }
    addWaves(header);
    if (!reduceMotion) {
      addParticles(header);
      parallax(header);
      if (!isPost) addScrollHint(header);
    }
  }

  /* ------------------------------------------------------------
   * 3. 首页实时文章筛选栏（支持快捷键 "/" 聚焦）
   * ---------------------------------------------------------- */
  function initLiveFilter() {
    var list = $('.postlist-container');
    if (!list) return;
    var cards = $$('.post-preview', list);
    if (cards.length < 2) return;

    var bar = el('div', 'fx-filter-bar',
      '<i class="fa fa-search fx-search-icon"></i>' +
      '<input type="text" placeholder="快速筛选文章标题或摘要...（按 / 快捷搜索）" aria-label="筛选文章">' +
      '<button type="button" class="fx-filter-clear" aria-label="清除"><i class="fa fa-times-circle"></i></button>' +
      '<span class="fx-filter-count">' + cards.length + ' 篇</span>');

    var empty = el('div', 'fx-empty-tip',
      '<span class="fx-empty-emoji">🔍</span>没有找到匹配的文章，换个关键词试试吧~');

    list.insertBefore(bar, list.firstChild);
    list.insertBefore(empty, bar.nextSibling);

    var input = $('input', bar);
    var clearBtn = $('.fx-filter-clear', bar);
    var countEl = $('.fx-filter-count', bar);

    function doFilter() {
      var q = input.value.trim().toLowerCase();
      clearBtn.classList.toggle('fx-visible', q.length > 0);
      var shown = 0;
      cards.forEach(function (card) {
        var text = (card.textContent || '').toLowerCase();
        var match = !q || text.indexOf(q) !== -1;
        card.classList.toggle('fx-filtered-out', !match);
        if (match) {
          shown++;
          card.classList.add('fx-in', 'fx-ready');
        }
      });
      countEl.textContent = q ? (shown + ' / ' + cards.length + ' 篇') : (cards.length + ' 篇');
      empty.classList.toggle('fx-show', shown === 0);
    }

    input.addEventListener('input', doFilter);
    clearBtn.addEventListener('click', function () {
      input.value = '';
      doFilter();
      input.focus();
    });

    doc.addEventListener('keydown', function (e) {
      if (e.key === '/' && doc.activeElement !== input && !/INPUT|TEXTAREA/.test(doc.activeElement.tagName)) {
        e.preventDefault();
        input.focus();
        bar.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (e.key === 'Escape' && doc.activeElement === input) {
        input.value = '';
        doFilter();
        input.blur();
      }
    });
  }

  /* ------------------------------------------------------------
   * 4. 滚动渐显
   * ---------------------------------------------------------- */
  function initReveal() {
    var targets = [];
    $$('.postlist-container .post-preview, .one-tag-list .post-preview').forEach(function (n, i) {
      n.style.setProperty('--fx-delay', Math.min(i % 10, 4) * 0.08 + 's');
      targets.push(n);
    });
    $$('.fx-filter-bar, .sidebar-container section, .sidebar-container > h5, .sidebar-container > ul, .pager, #tag_cloud, .listing-seperator')
      .forEach(function (n) { targets.push(n); });
    $$('.post-container > h1, .post-container > h2, .post-container > h3, .post-container > p > img, .post-container > blockquote, .post-container > .highlighter-rouge, .post-container > table, .post-container > figure')
      .forEach(function (n) { targets.push(n); });

    if (reduceMotion || !('IntersectionObserver' in win)) {
      targets.forEach(function (n) { n.classList.add('fx-in', 'fx-ready'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target;
        t.classList.add('fx-in');
        io.unobserve(t);
        setTimeout(function () { t.classList.add('fx-ready'); }, 1100);
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });
    targets.forEach(function (n) {
      n.classList.add('fx-reveal');
      io.observe(n);
    });
  }

  /* ------------------------------------------------------------
   * 5. 文章卡片：3D 倾斜 + 聚光灯 + 整卡可点
   * ---------------------------------------------------------- */
  function initCards() {
    $$('.postlist-container .post-preview, .one-tag-list .post-preview').forEach(function (card) {
      var link = $('a', card);
      var title = $('.post-title', card);
      if (title && !$('.fx-u', title)) {
        var u = el('span', 'fx-u');
        while (title.firstChild) u.appendChild(title.firstChild);
        u.textContent = u.textContent.trim();
        title.appendChild(u);
      }
      if (link && $('.post-content-preview', card) && !$('.fx-read-more', card)) {
        card.appendChild(el('span', 'fx-read-more', '阅读全文 <i class="fa fa-long-arrow-right"></i>'));
      }
      if (link) {
        card.style.cursor = 'pointer';
        card.addEventListener('click', function (e) {
          if (e.target.closest('a')) return;
          link.click();
        });
      }
      if (!finePointer || reduceMotion) return;
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (x * 100) + '%');
        card.style.setProperty('--my', (y * 100) + '%');
        card.style.setProperty('--rx', ((0.5 - y) * 5.5) + 'deg');
        card.style.setProperty('--ry', ((x - 0.5) * 6.5) + 'deg');
      });
      card.addEventListener('mouseleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ------------------------------------------------------------
   * 6. 磁性微交互（悬浮按钮 / 导航 / 分页按钮）
   * ---------------------------------------------------------- */
  function initMagnetic() {
    if (!finePointer || reduceMotion) return;
    $$('.fx-magnetic, .navbar-custom .nav li a, .pager li > a').forEach(function (node) {
      node.addEventListener('mousemove', function (e) {
        var r = node.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) * 0.22;
        var dy = (e.clientY - r.top - r.height / 2) * 0.22;
        node.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)';
      });
      node.addEventListener('mouseleave', function () {
        node.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------
   * 7. 侧边栏头像 & 页脚心跳
   * ---------------------------------------------------------- */
  function initSidebar() {
    var a = $('.short-about > a');
    if (a && $('img', a)) a.classList.add('fx-avatar');

    var cp = $('footer .copyright');
    if (cp && !$('.fx-heart', cp)) {
      var first = cp.firstChild;
      var heart = el('span', 'fx-heart', ' ♥ ');
      var br = $('br', cp);
      cp.insertBefore(heart, br || first);
    }
  }

  /* ------------------------------------------------------------
   * 8. 代码复制按钮 & 图片灯箱
   * ---------------------------------------------------------- */
  function initPost() {
    $$('.post-container div.highlighter-rouge, .post-container figure.highlight').forEach(function (block) {
      if ($('.fx-copy', block)) return;
      var btn = el('button', 'fx-copy', '<i class="fa fa-clipboard"></i> 复制');
      btn.type = 'button';
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var code = $('pre', block) || block;
        var text = code.innerText;
        var done = function () {
          btn.classList.add('fx-done');
          btn.innerHTML = '<i class="fa fa-check"></i> 已复制';
          setTimeout(function () {
            btn.classList.remove('fx-done');
            btn.innerHTML = '<i class="fa fa-clipboard"></i> 复制';
          }, 1600);
        };
        if (navigator.clipboard) {
          navigator.clipboard.writeText(text).then(done);
        } else {
          var ta = el('textarea');
          ta.value = text;
          doc.body.appendChild(ta);
          ta.select();
          try { doc.execCommand('copy'); done(); } catch (err) {}
          doc.body.removeChild(ta);
        }
      });
      block.appendChild(btn);
    });

    $$('.post-container img').forEach(function (img) {
      if (img.closest('a')) return;
      img.addEventListener('click', function () {
        var box = el('div', 'fx-lightbox');
        var big = el('img');
        big.src = img.currentSrc || img.src;
        big.alt = img.alt || '';
        box.appendChild(big);
        doc.body.appendChild(box);
        requestAnimationFrame(function () { box.classList.add('fx-open'); });
        function close() {
          box.classList.remove('fx-open');
          doc.removeEventListener('keydown', onKey);
          setTimeout(function () { box.remove(); }, 400);
        }
        function onKey(e) { if (e.key === 'Escape') close(); }
        box.addEventListener('click', close);
        doc.addEventListener('keydown', onKey);
      });
    });
  }

  /* ------------------------------------------------------------
   * 9. 站内链接平滑离场过渡
   * ---------------------------------------------------------- */
  function initPageTransition() {
    if (reduceMotion) return;
    doc.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || href.indexOf('javascript:') === 0) return;
      if (a.origin && a.origin !== win.location.origin) return;
      e.preventDefault();
      doc.body.classList.add('fx-leaving');
      setTimeout(function () { win.location.href = a.href; }, 220);
    });
    win.addEventListener('pageshow', function () {
      doc.body.classList.remove('fx-leaving');
    });
  }

  /* ------------------------------------------------------------
   * 10. 自定义跟随光标（桌面端）
   * ---------------------------------------------------------- */
  function initCursor() {
    if (!finePointer || reduceMotion) return;
    var ring = el('div', 'fx-cursor fx-hide');
    var dot = el('div', 'fx-cursor-dot fx-hide');
    doc.body.appendChild(ring);
    doc.body.appendChild(dot);
    var mx = 0, my = 0, rx = 0, ry = 0, started = false;

    doc.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      if (!started) {
        started = true; rx = mx; ry = my;
        ring.classList.remove('fx-hide'); dot.classList.remove('fx-hide');
        requestAnimationFrame(loop);
      }
    });
    function loop() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      requestAnimationFrame(loop);
    }
    doc.addEventListener('mouseover', function (e) {
      ring.classList.toggle('fx-hover', !!e.target.closest('a, button, input, .post-preview, .fx-scroll-hint, img'));
    });
    doc.addEventListener('mousedown', function () { ring.classList.add('fx-down'); });
    doc.addEventListener('mouseup', function () { ring.classList.remove('fx-down'); });
    doc.addEventListener('mouseleave', function () {
      ring.classList.add('fx-hide'); dot.classList.add('fx-hide');
    });
    doc.addEventListener('mouseenter', function () {
      if (started) { ring.classList.remove('fx-hide'); dot.classList.remove('fx-hide'); }
    });
  }

  /* ------------------------------------------------------------
   * 11. 点击彩色烟花粒子 + 漂浮小词
   * ---------------------------------------------------------- */
  function initClickBurst() {
    if (reduceMotion) return;
    var words = ['✨', '❤', '🚀', 'Hello!', '加油', '💡', '⭐', 'Wow', '🎉'];
    doc.addEventListener('click', function (e) {
      if (e.target.closest('input, textarea, .fx-lightbox, #fx-top, #fx-theme-btn')) return;
      var x = e.clientX, y = e.clientY;
      var n = 14;
      for (var i = 0; i < n; i++) {
        (function (idx) {
          var s = el('span', 'fx-spark');
          var c = COLORS[idx % COLORS.length];
          s.style.left = x + 'px';
          s.style.top = y + 'px';
          s.style.background = c;
          s.style.boxShadow = '0 0 6px ' + c;
          var size = rand(4, 9);
          s.style.width = s.style.height = size + 'px';
          doc.body.appendChild(s);
          var ang = (Math.PI * 2 * idx) / n + rand(-0.2, 0.2);
          var dist = rand(40, 92);
          var anim = s.animate([
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
            { transform: 'translate(' + Math.cos(ang) * dist + 'px,' + (Math.sin(ang) * dist + 20) + 'px) scale(0)', opacity: 0 }
          ], { duration: rand(580, 880), easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
          anim.onfinish = function () { s.remove(); };
        })(i);
      }
      var t = el('span', 'fx-pop-text');
      t.textContent = words[Math.floor(Math.random() * words.length)];
      t.style.left = x + 'px';
      t.style.top = y + 'px';
      t.style.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      doc.body.appendChild(t);
      setTimeout(function () { t.remove(); }, 1000);
    });
  }

  /* ------------------------------------------------------------
   * 12. 标签页标题彩蛋
   * ---------------------------------------------------------- */
  function initTitleEgg() {
    var origin = doc.title, timer;
    doc.addEventListener('visibilitychange', function () {
      clearTimeout(timer);
      if (doc.hidden) {
        doc.title = '(つェ⊂) 别走呀~ ' + origin;
      } else {
        doc.title = '(*´∇｀*) 欢迎回来！';
        timer = setTimeout(function () { doc.title = origin; }, 1500);
      }
    });
  }

  function boot() {
    var tasks = [
      initAmbient,
      initDockAndProgress,
      initHeader,
      initLiveFilter,
      initCards,
      initSidebar,
      initPost,
      initReveal,
      initMagnetic,
      initPageTransition,
      initCursor,
      initClickBurst,
      initTitleEgg
    ];
    tasks.forEach(function (fn) {
      try { fn(); } catch (err) { if (win.console) console.warn('[fancy]', fn.name, err); }
    });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
