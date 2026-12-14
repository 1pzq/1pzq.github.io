/* ==========================================================================
 * bento.js — 轻盈艺术画廊风 Bento Grid 交互脚本
 * 纯原生 JS，无外部依赖，与文章页 fancy.js 共享昼夜主题偏好
 * ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var win = window;
  var reduceMotion = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = win.matchMedia && win.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var PALETTE = ['#111317', '#3f444d', '#68707c', '#8b929e', '#272b33', '#b4bac4'];

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* ------------------------------------------------------------
   * 1. 柔和微光粒子爆发（用于互动小组件反馈）
   * ---------------------------------------------------------- */
  function burstAt(x, y, count) {
    if (reduceMotion) return;
    var n = count || 12;
    for (var i = 0; i < n; i++) {
      (function (idx) {
        var dot = doc.createElement('span');
        dot.className = 'bt-spark';
        var color = PALETTE[idx % PALETTE.length];
        dot.style.left = x + 'px';
        dot.style.top = y + 'px';
        dot.style.background = color;
        dot.style.boxShadow = '0 0 8px ' + color;
        doc.body.appendChild(dot);
        var angle = (Math.PI * 2 * idx) / n + (Math.random() - 0.5) * 0.35;
        var dist = 34 + Math.random() * 44;
        var anim = dot.animate([
          { transform: 'translate(-50%,-50%) scale(1)', opacity: 0.95 },
          { transform: 'translate(' + (Math.cos(angle) * dist) + 'px,' + (Math.sin(angle) * dist) + 'px) scale(0)', opacity: 0 }
        ], { duration: 620 + Math.random() * 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
        anim.onfinish = function () { dot.remove(); };
      })(i);
    }
  }

  /* ------------------------------------------------------------
   * 2. 逐字弹性入场标题
   * ---------------------------------------------------------- */
  function initSplitTitle() {
    if (reduceMotion) return;
    $$('[data-split-chars]').forEach(function (el) {
      var text = el.textContent.trim();
      el.textContent = '';
      el.setAttribute('aria-label', text);
      Array.from(text).forEach(function (ch, i) {
        var span = doc.createElement('span');
        span.className = 'bt-char' + (ch === ' ' ? ' is-space' : '');
        span.setAttribute('aria-hidden', 'true');
        span.textContent = ch === ' ' ? '\u00a0' : ch;
        span.style.animationDelay = (0.04 * i + 0.05) + 's';
        el.appendChild(span);
      });
    });
  }

  /* ------------------------------------------------------------
   * 4. 实时本地时钟 & 时间段问候语
   * ---------------------------------------------------------- */
  function initClock() {
    var clockEl = $('#bt-clock');
    var greetEl = $('#bt-greeting');
    if (!clockEl) return;

    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function tick() {
      var now = new Date();
      var h = now.getHours();
      var m = now.getMinutes();
      clockEl.textContent = pad(h) + ':' + pad(m);
      if (greetEl) {
        var msg = '你好，旅人';
        if (h < 6) msg = '夜深了，注意休息';
        else if (h < 11) msg = '早安，开启灵感一天';
        else if (h < 14) msg = '午安，小憩片刻';
        else if (h < 18) msg = '下午好，保持好奇';
        else msg = '晚上好，欢迎来访';
        greetEl.textContent = msg;
      }
    }
    tick();
    setInterval(tick, 15000);
  }

  /* ------------------------------------------------------------
   * 5. 可点击切换的灵感格言 & 今日灵感签
   * ---------------------------------------------------------- */
  function initMottoAndMood() {
    var mottoBox = $('#bt-motto');
    if (mottoBox) {
      var mottoText = $('.bt-motto-text', mottoBox);
      var mottos = [
        mottoText ? mottoText.textContent.trim() : 'Thinking will not overcome fear, but action will.',
        'Every failure is leading towards success.',
        'Stay curious, build with taste, ship with joy.',
        '把复杂写简单，把思考变成可触摸的作品。',
        '慢一点没关系，方向对了每一步都算数。'
      ];
      var mIdx = 0;
      mottoBox.addEventListener('click', function () {
        if (!mottoText) return;
        mIdx = (mIdx + 1) % mottos.length;
        mottoText.classList.add('is-switching');
        setTimeout(function () {
          mottoText.textContent = mottos[mIdx];
          mottoText.classList.remove('is-switching');
        }, 200);
      });
    }

    var moodBtn = $('#bt-mood-btn');
    if (moodBtn) {
      var emojiEl = $('#bt-mood-emoji');
      var textEl = $('#bt-mood-text');
      var moods = [
        ['✨', '宜：写几行优雅的代码'],
        ['☕', '宜：泡杯咖啡慢慢读一篇文章'],
        ['🚀', '宜：把脑海里的点子立刻落地'],
        ['🎨', '宜：给生活加一点设计感'],
        ['💡', '宜：复盘今天遇到的一个小问题'],
        ['🌊', '宜：保持松弛，灵感自然会来']
      ];
      var idx = -1;
      moodBtn.addEventListener('click', function () {
        idx = (idx + 1) % moods.length;
        if (emojiEl) emojiEl.textContent = moods[idx][0];
        if (textEl) textEl.textContent = moods[idx][1];
        var r = moodBtn.getBoundingClientRect();
        burstAt(r.left + r.width / 2, r.top + r.height / 2, 12);
      });
    }
  }

  /* ------------------------------------------------------------
   * 6. 主题标签滤镜 + 实时关键词搜索
   * ---------------------------------------------------------- */
  function initFilters() {
    var tagPills = $$('.bt-tag-pill');
    var cards = $$('.bt-post-card');
    var searchInput = $('#bt-search-input');
    var clearBtn = $('#bt-search-clear');
    var visibleCountEl = $('#bt-visible-count');
    var hintEl = $('#bt-active-filter-hint');
    var emptyEl = $('#bt-empty-state');
    var resetBtn = $('#bt-reset-filters');
    var searchJump = $('#bt-search-jump');

    var activeTag = 'all';

    // 为每张卡片预先索引完整正文（含 <template class="bt-peek-src"> 中的全部内容）
    cards.forEach(function (card) {
      var exEl = $('.bt-post-excerpt', card);
      if (exEl) card._origExcerpt = exEl.textContent;
      var tpl = $('.bt-peek-src', card);
      var bodyPlain = tpl ? (tpl.content.textContent || '') : '';
      bodyPlain = bodyPlain.replace(/\s+/g, ' ').trim();
      card._bodyPlain = bodyPlain;
      card._searchText = [
        card.getAttribute('data-title') || '',
        card.getAttribute('data-sub') || '',
        card.getAttribute('data-tags') || '',
        card.textContent || '',
        bodyPlain
      ].join(' ').toLowerCase();
    });

    function applyFilter() {
      var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
      if (clearBtn) clearBtn.classList.toggle('is-visible', q.length > 0);

      var shown = 0;
      cards.forEach(function (card) {
        var tagsRaw = (card.getAttribute('data-tags') || '').split('|').filter(Boolean);
        var tagMatch = activeTag === 'all' || tagsRaw.indexOf(activeTag) !== -1;
        var textMatch = !q || card._searchText.indexOf(q) !== -1;
        var match = tagMatch && textMatch;

        // 若搜索命中正文中段，将卡片摘要临时定位到包含关键词的上下文片段
        var exEl = $('.bt-post-excerpt', card);
        if (exEl && card._origExcerpt !== undefined) {
          if (q && match && card._bodyPlain) {
            var pos = card._bodyPlain.toLowerCase().indexOf(q);
            if (pos !== -1) {
              var start = Math.max(0, pos - 24);
              var end = Math.min(card._bodyPlain.length, pos + q.length + 72);
              exEl.textContent = (start > 0 ? '…' : '') + card._bodyPlain.slice(start, end) + (end < card._bodyPlain.length ? '…' : '');
            } else {
              exEl.textContent = card._origExcerpt;
            }
          } else {
            exEl.textContent = card._origExcerpt;
          }
        }

        card.classList.toggle('is-hidden', !match);
        if (match) {
          shown++;
          card.classList.add('is-in', 'is-ready');
        }
      });

      if (visibleCountEl) visibleCountEl.textContent = String(shown);
      if (hintEl) {
        if (activeTag === 'all' && !q) hintEl.textContent = '全部内容';
        else if (activeTag !== 'all' && q) hintEl.textContent = '#' + activeTag + ' · 搜索中';
        else if (activeTag !== 'all') hintEl.textContent = '主题：#' + activeTag;
        else hintEl.textContent = '搜索：“' + q + '”';
      }
      if (emptyEl) emptyEl.classList.toggle('is-show', shown === 0);
    }

    tagPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        activeTag = pill.getAttribute('data-tag') || 'all';
        tagPills.forEach(function (p) { p.classList.toggle('is-active', p === pill); });
        applyFilter();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', applyFilter);
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (searchInput) { searchInput.value = ''; searchInput.focus(); }
        applyFilter();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        activeTag = 'all';
        tagPills.forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-tag') === 'all'); });
        if (searchInput) searchInput.value = '';
        applyFilter();
      });
    }
    if (searchJump && searchInput) {
      searchJump.addEventListener('click', function () {
        searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function () { searchInput.focus(); }, 250);
      });
    }

    doc.addEventListener('keydown', function (e) {
      if (!searchInput) return;
      if (e.key === '/' && doc.activeElement !== searchInput && !/INPUT|TEXTAREA/.test(doc.activeElement.tagName)) {
        e.preventDefault();
        searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        searchInput.focus();
      } else if (e.key === 'Escape' && doc.activeElement === searchInput) {
        searchInput.value = '';
        applyFilter();
        searchInput.blur();
      }
    });
  }

  /* ------------------------------------------------------------
   * 7. 文章「速览」结构化提取 & 磨砂玻璃弹窗（自动过滤代码块、提取章节与清爽段落）
   * ---------------------------------------------------------- */
  function parseCardSummary(card) {
    var tpl = $('.bt-peek-src', card);
    var result = { headings: [], paras: [], codeCount: 0 };
    if (!tpl || !tpl.content) {
      var fallback = card.getAttribute('data-excerpt') || '';
      if (fallback) result.paras.push(fallback);
      return result;
    }
    // 直接读取惰性 DocumentFragment (tpl.content)，避免 cloneNode 触发隐藏 <img> 的网络下载
    var frag = tpl.content;
    result.codeCount = $$('div.highlighter-rouge, figure.highlight, pre', frag).filter(function (el) {
      return !(el.tagName === 'PRE' && el.closest('div.highlighter-rouge, figure.highlight'));
    }).length;

    // 提取最多 6 个核心章节标题
    var skipWords = /^(源代码|解决方案|解决代码|代码部分|心得|前言)$/;
    $$('h1, h2, h3', frag).forEach(function (h) {
      if (result.headings.length >= 6) return;
      if (h.closest('pre, figure.highlight, div.highlighter-rouge')) return;
      var t = (h.textContent || '').replace(/\s+/g, ' ').trim();
      if (t && t.length <= 42 && !skipWords.test(t) && result.headings.indexOf(t) === -1) {
        result.headings.push(t);
      }
    });

    // 提取最多 3 段干净的正文或引用文字
    $$('p, blockquote', frag).forEach(function (p) {
      if (result.paras.length >= 3) return;
      if (p.closest('pre, figure.highlight, div.highlighter-rouge')) return;
      if (p.tagName === 'P' && p.closest('blockquote')) return;
      var t = (p.textContent || '').replace(/\s+/g, ' ').trim();
      if (t.length >= 12 && !skipWords.test(t) && !/^pragma\s+solidity/i.test(t)) {
        if (t.length > 150) t = t.slice(0, 148) + '…';
        result.paras.push(t);
      }
    });

    return result;
  }

  function initQuickPeek() {
    // 顺手把首页每张卡片的摘要也替换为过滤代码后的清爽段落或章节概览
    $$('.bt-post-card').forEach(function (card) {
      var summary = parseCardSummary(card);
      var exEl = $('.bt-post-excerpt', card);
      if (exEl) {
        if (summary.paras.length > 0) {
          exEl.textContent = summary.paras[0];
        } else if (summary.headings.length > 0) {
          exEl.textContent = '包含章节：' + summary.headings.slice(0, 4).join(' · ');
        }
      }
    });

    var backdrop = $('#bt-peek');
    if (!backdrop) return;
    var closeBtn = $('#bt-peek-close');
    var dismissBtn = $('#bt-peek-dismiss');
    var metaEl = $('#bt-peek-meta');
    var titleEl = $('#bt-peek-title');
    var subEl = $('#bt-peek-sub');
    var excerptEl = $('#bt-peek-excerpt');
    var tagsEl = $('#bt-peek-tags');
    var linkEl = $('#bt-peek-link');

    function openPeek(card) {
      var title = card.getAttribute('data-title') || '';
      var sub = card.getAttribute('data-sub') || '';
      var date = card.getAttribute('data-date') || '';
      var author = card.getAttribute('data-author') || '';
      var url = card.getAttribute('data-url') || '#';
      var tags = (card.getAttribute('data-tags') || '').split('|').filter(Boolean);
      var summary = parseCardSummary(card);

      if (metaEl) metaEl.textContent = (author ? author + ' · ' : '') + date;
      if (titleEl) titleEl.textContent = title;
      if (subEl) {
        subEl.textContent = sub;
        subEl.style.display = sub ? '' : 'none';
      }
      if (excerptEl) {
        excerptEl.innerHTML = '';

        // 1. 章节概览卡片
        if (summary.headings.length > 0) {
          var olBox = doc.createElement('div');
          olBox.className = 'bt-peek-outline';
          var olLabel = doc.createElement('div');
          olLabel.className = 'bt-peek-outline-label';
          olLabel.innerHTML = '<span>文章章节概览</span>' +
            (summary.codeCount > 0 ? '<span>含 ' + summary.codeCount + ' 段代码</span>' : '');
          var olList = doc.createElement('div');
          olList.className = 'bt-peek-outline-list';
          summary.headings.forEach(function (h) {
            var chip = doc.createElement('span');
            chip.className = 'bt-peek-outline-chip';
            chip.textContent = h;
            olList.appendChild(chip);
          });
          olBox.appendChild(olLabel);
          olBox.appendChild(olList);
          excerptEl.appendChild(olBox);
        }

        // 2. 清爽正文段落
        if (summary.paras.length > 0) {
          summary.paras.forEach(function (txt) {
            var p = doc.createElement('p');
            p.className = 'bt-peek-para';
            p.textContent = txt;
            excerptEl.appendChild(p);
          });
        } else {
          var tip = doc.createElement('p');
          tip.className = 'bt-peek-para';
          tip.textContent = '本文以代码解析与实战演练为主，点击下方按钮进入完整排版页面阅读。';
          excerptEl.appendChild(tip);
        }

        if (summary.headings.length === 0 && summary.codeCount > 0) {
          var note = doc.createElement('p');
          note.className = 'bt-peek-code-note';
          note.innerHTML = '<i class="fa fa-code"></i> 文中包含 ' + summary.codeCount + ' 段完整代码示例';
          excerptEl.appendChild(note);
        }
      }
      if (linkEl) linkEl.setAttribute('href', url);
      if (tagsEl) {
        tagsEl.innerHTML = '';
        tags.forEach(function (t) {
          var s = doc.createElement('span');
          s.className = 'bt-mini-tag';
          s.textContent = '# ' + t;
          tagsEl.appendChild(s);
        });
      }
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
      doc.body.style.overflow = 'hidden';
    }

    function closePeek() {
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
      doc.body.style.overflow = '';
    }

    $$('.bt-peek-trigger').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var card = btn.closest('.bt-post-card');
        if (card) openPeek(card);
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closePeek);
    if (dismissBtn) dismissBtn.addEventListener('click', closePeek);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closePeek();
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && backdrop.classList.contains('is-open')) closePeek();
    });
  }

  /* ------------------------------------------------------------
   * 8. 轻盈 3D 倾斜 + 鼠标跟随高光
   * ---------------------------------------------------------- */
  function initTilt() {
    if (!finePointer || reduceMotion) return;
    $$('.bt-tilt').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (x * 100) + '%');
        card.style.setProperty('--my', (y * 100) + '%');
        card.style.setProperty('--rx', ((0.5 - y) * 4) + 'deg');
        card.style.setProperty('--ry', ((x - 0.5) * 4.5) + 'deg');
      });
      card.addEventListener('mouseleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ------------------------------------------------------------
   * 9. 滚动渐显
   * ---------------------------------------------------------- */
  function initReveal() {
    var nodes = $$('.bt-reveal');
    if (reduceMotion || !('IntersectionObserver' in win)) {
      nodes.forEach(function (n) { n.classList.add('is-in', 'is-ready'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('is-in');
        io.unobserve(el);
        setTimeout(function () { el.classList.add('is-ready'); }, 900);
      });
    }, { threshold: 0, rootMargin: '0px 0px -12px 0px' });

    nodes.forEach(function (n) { io.observe(n); });
  }

  /* ------------------------------------------------------------
   * 10. Hero 互动流体星云画布 + 展签坐标 + 唱片切换 + 灵感共振点赞
   * ---------------------------------------------------------- */
  function initHeroCanvas() {
    var card = $('#bt-hero-card');
    var canvas = $('#bt-hero-canvas');
    var coord = $('#bt-coord');
    if (!card || !canvas || reduceMotion) return;

    var ctx = canvas.getContext('2d');
    var dpr = Math.min(win.devicePixelRatio || 1, 2);
    var W = 0, H = 0, pts = [], mouse = { x: -999, y: -999 }, active = true, raf = null;

    function resize() {
      W = card.offsetWidth;
      H = card.offsetHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = [];
      for (var i = 0; i < 16; i++) {
        pts.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          r: 1.5 + Math.random() * 2.2,
          ci: i
        });
      }
    }

    function pad3(n) {
      var s = String(Math.max(0, Math.round(n)));
      while (s.length < 3) s = '0' + s;
      return s;
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var pColor = PALETTE[p.ci % PALETTE.length];
        var dx = mouse.x - p.x, dy = mouse.y - p.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 140 && dist > 1) {
          p.vx += (dx / dist) * 0.025;
          p.vy += (dy / dist) * 0.025;
        }
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = pColor;
        ctx.globalAlpha = 0.55;
        ctx.fill();

        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j];
          var d2 = (p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y);
          if (d2 < 12000) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = pColor;
            ctx.globalAlpha = 0.16 * (1 - d2 / 12000);
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      raf = active ? requestAnimationFrame(draw) : null;
    }

    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      if (coord) coord.textContent = 'POS ' + pad3(mouse.x) + ' · ' + pad3(mouse.y);
    });
    card.addEventListener('mouseleave', function () {
      mouse.x = mouse.y = -999;
    });

    win.addEventListener('resize', resize);
    resize();

    function startLoop() {
      if (active && !raf) raf = requestAnimationFrame(draw);
    }
    function stopLoop() {
      if (raf) { cancelAnimationFrame(raf); raf = null; }
    }

    if ('IntersectionObserver' in win) {
      var heroIO = new IntersectionObserver(function (entries) {
        active = !!(entries[0] && entries[0].isIntersecting) && !doc.hidden;
        if (active) startLoop();
        else stopLoop();
      }, { threshold: 0 });
      heroIO.observe(card);
    }
    doc.addEventListener('visibilitychange', function () {
      active = !doc.hidden;
      if (active) startLoop();
      else stopLoop();
    });

    startLoop();
  }

  function initVinylAndCheer() {
    var vinyl = $('#bt-vinyl-btn');
    var eq = $('#bt-eq');
    if (vinyl) {
      vinyl.addEventListener('click', function () {
        var playing = vinyl.classList.toggle('is-spinning');
        if (eq) eq.classList.toggle('is-paused', !playing);
        var r = vinyl.getBoundingClientRect();
        burstAt(r.left + r.width / 2, r.top + r.height / 2, 10);
      });
    }

    var cheerBtn = $('#bt-cheer-btn');
    var cheerCount = $('#bt-cheer-count');
    if (cheerBtn && cheerCount) {
      var BASE_CHEERS = 100;
      var COUNTER_NS = '1pzq-blog';
      var COUNTER_KEY = 'cheers';
      var count = BASE_CHEERS;

      try {
        var saved = parseInt(localStorage.getItem('bt-cheers-global') || '', 10);
        if (!isNaN(saved) && saved >= BASE_CHEERS) count = saved;
      } catch (e) {}
      cheerCount.textContent = String(count);

      var hasClicked = false;
      var pendingHits = 0;

      // 打开页面后稍延迟同步全网公共计数器，避免抢占首屏网络带宽
      if (typeof fetch === 'function') {
        setTimeout(function () {
          if (hasClicked) return;
          fetch('https://abacus.jasoncameron.dev/get/' + COUNTER_NS + '/' + COUNTER_KEY)
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (d) {
              if (!hasClicked && d && typeof d.value === 'number') {
                count = BASE_CHEERS + d.value;
                cheerCount.textContent = String(count);
                try { localStorage.setItem('bt-cheers-global', String(count)); } catch (e) {}
              }
            })
            .catch(function () {});
        }, 600);
      }

      cheerBtn.addEventListener('click', function () {
        hasClicked = true;
        pendingHits += 1;
        count += 1;
        cheerCount.textContent = String(count);
        try { localStorage.setItem('bt-cheers-global', String(count)); } catch (e) {}
        var r = cheerBtn.getBoundingClientRect();
        burstAt(r.left + 36, r.top + r.height / 2, 10);
        var ring = $('.bt-cheer-ring', cheerBtn);
        if (ring) {
          ring.classList.remove('is-pop');
          void ring.offsetWidth;
          ring.classList.add('is-pop');
        }

        // 同步递增全网共享计数（防止连续点击时旧请求返回导致数字倒退跳变）
        if (typeof fetch === 'function') {
          fetch('https://abacus.jasoncameron.dev/hit/' + COUNTER_NS + '/' + COUNTER_KEY)
            .then(function (res) { return res.ok ? res.json() : null; })
            .then(function (d) {
              pendingHits = Math.max(0, pendingHits - 1);
              if (d && typeof d.value === 'number') {
                var serverCount = BASE_CHEERS + d.value;
                if (serverCount > count) {
                  count = serverCount;
                  cheerCount.textContent = String(count);
                  try { localStorage.setItem('bt-cheers-global', String(count)); } catch (e) {}
                }
              }
            })
            .catch(function () {
              pendingHits = Math.max(0, pendingHits - 1);
            });
        } else {
          pendingHits = Math.max(0, pendingHits - 1);
        }
      });
    }
  }

  /* ------------------------------------------------------------
   * 11. Tags 归档页标签分组筛选（支持 URL #hash 定位）
   * ---------------------------------------------------------- */
  function initTagsArchive() {
    var pills = $$('[data-archive-tag]');
    var groups = $$('[data-group-tag]');
    if (!pills.length || !groups.length) return;

    function selectTag(tag) {
      pills.forEach(function (p) {
        p.classList.toggle('is-active', p.getAttribute('data-archive-tag') === tag);
      });
      groups.forEach(function (g) {
        var match = tag === 'all' || g.getAttribute('data-group-tag') === tag;
        g.classList.toggle('is-hidden', !match);
        if (match) g.classList.add('is-in', 'is-ready');
      });
    }

    pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        selectTag(pill.getAttribute('data-archive-tag') || 'all');
      });
    });

    if (win.location.hash) {
      var hashTag = decodeURIComponent(win.location.hash.slice(1));
      var exists = pills.some(function (p) { return p.getAttribute('data-archive-tag') === hashTag; });
      if (exists) selectTag(hashTag);
    }
  }

  /* ------------------------------------------------------------
   * 12. 文章详情页：阅读进度、字数统计、自动目录 TOC、代码复制、图片灯箱
   * ---------------------------------------------------------- */
  function initPostReader() {
    var body = $('#bt-article-body');
    if (!body) return;
    var prose = $('.bt-prose', body) || body;

    // 字数与阅读时长
    var statEl = $('#bt-reading-stat');
    if (statEl) {
      var raw = (prose.innerText || '').trim();
      var cn = (raw.match(/[\u4e00-\u9fa5]/g) || []).length;
      var en = (raw.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[a-zA-Z0-9]+/g) || []).length;
      var words = cn + en;
      var mins = Math.max(1, Math.round(cn / 320 + en / 200));
      statEl.innerHTML = '<i class="fa fa-clock-o"></i><span>约 ' + words + ' 字 · 阅读 ' + mins + ' 分钟</span>';
    }

    // 顶部进度条 & 百分比
    var bar = $('#bt-read-progress');
    var pctEl = $('#bt-read-pct');
    function updateProgress() {
      var h = doc.documentElement.scrollHeight - win.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, win.pageYOffset / h)) : 0;
      if (bar) bar.style.transform = 'scaleX(' + p + ')';
      if (pctEl) pctEl.textContent = Math.round(p * 100) + '%';
    }
    win.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();

    // 返回顶部按钮
    var topBtn = $('#bt-scroll-top');
    if (topBtn) {
      topBtn.addEventListener('click', function () {
        win.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // 自动生成文章目录 TOC + 滚动高亮
    var tocNav = $('#bt-toc-nav');
    if (tocNav) {
      var headings = $$('h1, h2, h3', prose);
      if (!headings.length) {
        tocNav.innerHTML = '<p class="bt-toc-empty">本文暂无小节标题</p>';
      } else {
        var links = [];
        headings.forEach(function (h, i) {
          if (!h.id) h.id = 'sec-' + (i + 1);
          var a = doc.createElement('a');
          a.className = 'bt-toc-link' + (h.tagName === 'H3' ? ' is-h3' : '');
          a.href = '#' + h.id;
          a.textContent = h.textContent.trim();
          tocNav.appendChild(a);
          links.push({ el: h, link: a });
        });
        function syncToc() {
          var y = win.pageYOffset + 130;
          var active = links[0];
          for (var i = 0; i < links.length; i++) {
            if (links[i].el.offsetTop <= y) active = links[i];
          }
          links.forEach(function (item) {
            item.link.classList.toggle('is-active', item === active);
          });
        }
        win.addEventListener('scroll', syncToc, { passive: true });
        syncToc();
      }
    }

    // 代码块一键复制
    $$('div.highlighter-rouge, figure.highlight, .bt-prose > pre', body).forEach(function (block) {
      if ($('.bt-code-copy', block)) return;
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'bt-code-copy';
      btn.textContent = '复制';
      btn.addEventListener('click', function () {
        var code = $('pre', block) || block;
        var text = code.innerText || '';
        var done = function () {
          btn.classList.add('is-done');
          btn.textContent = '已复制';
          setTimeout(function () {
            btn.classList.remove('is-done');
            btn.textContent = '复制';
          }, 1500);
        };
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(done);
      });
      block.appendChild(btn);
    });

    // 论文原件站内 PDF 预览折叠开关（按需懒加载 iframe）
    var pdfToggle = $('#bt-pdf-toggle');
    var pdfDrawer = $('#bt-pdf-drawer');
    if (pdfToggle && pdfDrawer) {
      pdfToggle.addEventListener('click', function () {
        var opening = pdfDrawer.hasAttribute('hidden');
        if (opening) {
          if (!pdfDrawer.querySelector('iframe')) {
            var ifr = doc.createElement('iframe');
            ifr.src = pdfToggle.getAttribute('data-pdf') || '';
            ifr.title = '原论文 PDF 预览';
            pdfDrawer.appendChild(ifr);
          }
          pdfDrawer.removeAttribute('hidden');
          pdfToggle.innerHTML = '<i class="fa fa-eye-slash"></i><span>收起站内预览</span>';
        } else {
          pdfDrawer.setAttribute('hidden', '');
          pdfToggle.innerHTML = '<i class="fa fa-eye"></i><span>展开站内预览</span>';
        }
      });
    }

    // 正文图片懒加载 + 点击灯箱放大
    $$('img', prose).forEach(function (img) {
      if (!img.getAttribute('loading')) img.setAttribute('loading', 'lazy');
      if (!img.getAttribute('decoding')) img.setAttribute('decoding', 'async');
      if (img.closest('a')) return;
      img.addEventListener('click', function () {
        var box = doc.createElement('div');
        box.className = 'bt-lightbox';
        var big = doc.createElement('img');
        big.src = img.currentSrc || img.src;
        big.alt = img.alt || '';
        box.appendChild(big);
        doc.body.appendChild(box);
        requestAnimationFrame(function () { box.classList.add('is-open'); });
        function close() {
          box.classList.remove('is-open');
          doc.removeEventListener('keydown', onKey);
          setTimeout(function () { box.remove(); }, 350);
        }
        function onKey(e) { if (e.key === 'Escape') close(); }
        box.addEventListener('click', close);
        doc.addEventListener('keydown', onKey);
      });
    });
  }

  function cleanupLegacySW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        regs.forEach(function (r) { r.unregister(); });
      }).catch(function () {});
    }
  }

  /* ------------------------------------------------------------
   * 13. Giscus 评论真正按需懒加载（滚动到评论区附近才请求脚本，不拖慢文章打开速度）
   * ---------------------------------------------------------- */
  function initGiscus() {
    var mount = $('#bt-giscus-mount');
    if (!mount) return;
    var repo = mount.getAttribute('data-repo');
    var repoId = mount.getAttribute('data-repo-id');
    var catId = mount.getAttribute('data-category-id');
    if (!repo || !repoId || !catId) return;

    var loaded = false;
    function loadGiscus() {
      if (loaded) return;
      loaded = true;
      var s = doc.createElement('script');
      s.src = 'https://giscus.app/client.js';
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.setAttribute('data-repo', repo);
      s.setAttribute('data-repo-id', repoId);
      s.setAttribute('data-category', mount.getAttribute('data-category') || 'Announcements');
      s.setAttribute('data-category-id', catId);
      s.setAttribute('data-mapping', mount.getAttribute('data-mapping') || 'pathname');
      s.setAttribute('data-strict', '0');
      s.setAttribute('data-reactions-enabled', mount.getAttribute('data-reactions-enabled') || '1');
      s.setAttribute('data-emit-metadata', '0');
      s.setAttribute('data-input-position', 'top');
      s.setAttribute('data-theme', 'light');
      s.setAttribute('data-lang', mount.getAttribute('data-lang') || 'zh-CN');
      s.setAttribute('data-loading', 'lazy');
      mount.appendChild(s);
    }

    if ('IntersectionObserver' in win) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0] && entries[0].isIntersecting) {
          io.disconnect();
          loadGiscus();
        }
      }, { rootMargin: '320px 0px' });
      io.observe(mount);
    } else {
      loadGiscus();
    }
  }

  /* ------------------------------------------------------------
   * 14. Log 与 Plan 页面状态筛选
   * ---------------------------------------------------------- */
  function initLogAndPlan() {
    var logPills = $$('[data-log-filter]');
    var logItems = $$('[data-log-type]');
    if (logPills.length && logItems.length) {
      logPills.forEach(function (pill) {
        pill.addEventListener('click', function () {
          var f = pill.getAttribute('data-log-filter') || 'all';
          logPills.forEach(function (p) { p.classList.toggle('is-active', p === pill); });
          logItems.forEach(function (item) {
            item.classList.toggle('is-hidden', f !== 'all' && item.getAttribute('data-log-type') !== f);
          });
        });
      });
    }

    var planPills = $$('[data-plan-filter]');
    var planCards = $$('[data-plan-status]');
    if (planPills.length && planCards.length) {
      planPills.forEach(function (pill) {
        pill.addEventListener('click', function () {
          var f = pill.getAttribute('data-plan-filter') || 'all';
          planPills.forEach(function (p) { p.classList.toggle('is-active', p === pill); });
          planCards.forEach(function (card) {
            var match = f === 'all' || card.getAttribute('data-plan-status') === f;
            card.classList.toggle('is-hidden', !match);
            if (match) card.classList.add('is-in', 'is-ready');
          });
        });
      });
    }
  }

  /* ------------------------------------------------------------
   * 15. 近 30 天推文提交数据分析柱状图 (/log/)
   * ---------------------------------------------------------- */
  function initActivityChart() {
    var dataEl = $('#bt-activity-data');
    var barsEl = $('#bt-chart-bars');
    if (!dataEl || !barsEl) return;

    var data = [];
    try { data = JSON.parse(dataEl.textContent || '[]'); } catch (e) { return; }
    if (!Array.isArray(data) || !data.length) return;

    var axisEl = $('#bt-chart-axis');
    var tipEl = $('#bt-chart-tooltip');
    var switchBtns = $$('[data-metric]');

    // 汇总 4 项 KPI
    var activeDays = 0, totalCommits = 0, totalAdded = 0, peakDay = null;
    data.forEach(function (d) {
      if (d.commits > 0) activeDays++;
      totalCommits += d.commits || 0;
      totalAdded += d.added || 0;
      if (!peakDay || (d.added || 0) > (peakDay.added || 0)) peakDay = d;
    });
    var elDays = $('#bt-kpi-days');
    var elCommits = $('#bt-kpi-commits');
    var elAdded = $('#bt-kpi-added');
    var elPeak = $('#bt-kpi-peak');
    if (elDays) elDays.textContent = activeDays + ' 天';
    if (elCommits) elCommits.textContent = totalCommits + ' 次';
    if (elAdded) elAdded.textContent = '+' + totalAdded + ' 行';
    if (elPeak) elPeak.textContent = (peakDay && peakDay.commits > 0) ? peakDay.date.slice(5) : '—';

    // 底部日期刻度（取 5 个均匀节点）
    if (axisEl) {
      axisEl.innerHTML = '';
      [0, 7, 14, 21, data.length - 1].forEach(function (idx) {
        if (!data[idx]) return;
        var sp = doc.createElement('span');
        sp.textContent = data[idx].date.slice(5);
        axisEl.appendChild(sp);
      });
    }

    var currentMetric = 'commits';
    var barNodes = [];

    data.forEach(function (d) {
      var col = doc.createElement('div');
      col.className = 'bt-bar-col';
      var fill = doc.createElement('div');
      fill.className = 'bt-bar-fill' + (d.commits > 0 ? ' has-data' : '');
      col.appendChild(fill);

      col.addEventListener('mouseenter', function () {
        if (!tipEl) return;
        tipEl.textContent = d.date + ' · 提交 ' + d.commits + ' 次 · +' + d.added + ' / -' + d.deleted + ' 行';
        tipEl.classList.add('is-show');
      });
      col.addEventListener('mouseleave', function () {
        if (tipEl) tipEl.classList.remove('is-show');
      });

      barsEl.appendChild(col);
      barNodes.push({ data: d, fill: fill });
    });

    function renderMetric(metric) {
      currentMetric = metric;
      var maxVal = 1;
      data.forEach(function (d) {
        var v = metric === 'added' ? (d.added || 0) : (d.commits || 0);
        if (v > maxVal) maxVal = v;
      });
      barNodes.forEach(function (item) {
        var v = metric === 'added' ? (item.data.added || 0) : (item.data.commits || 0);
        var pct = v > 0 ? Math.max(12, Math.round((v / maxVal) * 100)) : 4;
        item.fill.style.height = pct + '%';
        item.fill.classList.toggle('has-data', v > 0);
      });
    }

    switchBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var m = btn.getAttribute('data-metric') || 'commits';
        switchBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        renderMetric(m);
      });
    });

    renderMetric(currentMetric);
  }

  /* ------------------------------------------------------------
   * 16. 液态玻璃动态镜面高光追踪（Liquid Glass Specular Sheen）
   * ---------------------------------------------------------- */
  function initLiquidGlass() {
    if (!finePointer || reduceMotion) return;
    var targets = $$('.bt-nav, .bt-pill-icon, .bt-btn-ghost, .bt-back-link, .bt-peek-trigger, .bt-tag-pill, .bt-friend-pill, .bt-mood-btn, .bt-cheer-btn');
    targets.forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var x = ((e.clientX - r.left) / r.width) * 100;
        var y = ((e.clientY - r.top) / r.height) * 100;
        el.style.setProperty('--gx', x.toFixed(1) + '%');
        el.style.setProperty('--gy', y.toFixed(1) + '%');
      }, { passive: true });
    });
  }

  /* ------------------------------------------------------------
   * 17. 站内链接悬停预加载（鼠标移上文章/导航即提前拉取页面，点击秒开）
   * ---------------------------------------------------------- */
  function initLinkPrefetch() {
    var seen = {};
    function prefetch(href) {
      if (!href || seen[href]) return;
      seen[href] = true;
      var link = doc.createElement('link');
      link.rel = 'prefetch';
      link.href = href;
      link.as = 'document';
      doc.head.appendChild(link);
    }
    function handle(e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#' || a.target === '_blank' || a.hasAttribute('download')) return;
      if (/^https?:/i.test(href) && href.indexOf(win.location.origin) !== 0) return;
      if (/\.(pdf|png|jpg|jpeg|gif|webp|zip)$/i.test(href)) return;
      prefetch(a.href);
    }
    doc.addEventListener('pointerenter', handle, true);
    doc.addEventListener('touchstart', handle, { passive: true, capture: true });
  }

  /* ------------------------------------------------------------
   * 18. 导航栏弹性滑移玻璃水滴 + 按钮磁吸微弹 + 点击玻璃涟漪
   * ---------------------------------------------------------- */
  function initNavSlider() {
    var navBox = $('.bt-nav-links');
    if (!navBox) return;
    var links = $$('.bt-nav-link', navBox);
    if (!links.length) return;

    var slider = doc.createElement('span');
    slider.className = 'bt-nav-slider';
    slider.setAttribute('aria-hidden', 'true');
    navBox.insertBefore(slider, navBox.firstChild);
    navBox.classList.add('has-slider');

    var active = $('.bt-nav-link.is-active', navBox) || links[0];

    function moveTo(el, instant) {
      if (!el) return;
      if (instant) slider.style.transition = 'none';
      slider.style.width = el.offsetWidth + 'px';
      slider.style.transform = 'translate3d(' + el.offsetLeft + 'px, 0, 0)';
      slider.style.opacity = '1';
      if (instant) {
        void slider.offsetWidth;
        slider.style.transition = '';
      }
    }

    moveTo(active, true);
    links.forEach(function (link) {
      link.addEventListener('pointerenter', function () { moveTo(link, false); });
      link.addEventListener('focus', function () { moveTo(link, false); });
    });
    navBox.addEventListener('pointerleave', function () { moveTo(active, false); });
    win.addEventListener('resize', function () { moveTo(active, true); });
  }

  function initMagneticAndRipple() {
    if (reduceMotion) return;

    // 1. 磁吸微弹（桌面端精细指针）
    if (finePointer) {
      $$('.bt-btn-primary, .bt-btn-ghost, .bt-search-reveal, .bt-back-link').forEach(function (el) {
        el.classList.add('bt-mag');
        el.addEventListener('pointermove', function (e) {
          var r = el.getBoundingClientRect();
          if (!r.width || !r.height) return;
          var dx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 4;
          var dy = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 3;
          el.style.setProperty('--mag-x', dx.toFixed(1) + 'px');
          el.style.setProperty('--mag-y', dy.toFixed(1) + 'px');
        }, { passive: true });
        el.addEventListener('pointerleave', function () {
          el.style.setProperty('--mag-x', '0px');
          el.style.setProperty('--mag-y', '0px');
        });
      });
    }

    // 2. 点击玻璃涟漪光圈
    doc.addEventListener('pointerdown', function (e) {
      var target = e.target && e.target.closest
        ? e.target.closest('.bt-btn-primary, .bt-btn-ghost, .bt-tag-pill, .bt-mood-btn, .bt-cheer-btn, .bt-peek-trigger, .bt-post-arrow, .bt-search-reveal')
        : null;
      if (!target) return;
      var r = target.getBoundingClientRect();
      var size = Math.max(r.width, r.height) * 0.72;
      var wave = doc.createElement('span');
      wave.className = 'bt-ripple';
      wave.style.width = size + 'px';
      wave.style.height = size + 'px';
      wave.style.left = (e.clientX - r.left) + 'px';
      wave.style.top = (e.clientY - r.top) + 'px';
      target.appendChild(wave);
      setTimeout(function () { wave.remove(); }, 620);
    }, { passive: true });
  }

  /* ------------------------------------------------------------
   * 19. 静默访问记录（页面完全不可见，仅记录到私密 Cloudflare D1 数据库）
   * ---------------------------------------------------------- */
  function initVisitBeacon() {
    if (win.location.hostname !== '1pzq.github.io') return;
    try {
      if (win.sessionStorage && win.sessionStorage.getItem('bt-v-logged')) return;
      if (win.sessionStorage) win.sessionStorage.setItem('bt-v-logged', '1');
    } catch (e) {}

    var endpoint = 'https://pzqy-visit-log.pzqy-blog.workers.dev/v';
    var payload = JSON.stringify({
      path: win.location.pathname || '/',
      ref: doc.referrer || ''
    });

    setTimeout(function () {
      try {
        if (navigator.sendBeacon) {
          var blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' });
          if (navigator.sendBeacon(endpoint, blob)) return;
        }
        if (typeof fetch === 'function') {
          fetch(endpoint, {
            method: 'POST',
            body: payload,
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            keepalive: true,
            mode: 'cors'
          }).catch(function () {});
        }
      } catch (e) {}
    }, 700);
  }

  function boot() {
    cleanupLegacySW();
    [initSplitTitle, initClock, initMottoAndMood, initHeroCanvas, initVinylAndCheer, initFilters, initTagsArchive, initLogAndPlan, initActivityChart, initPostReader, initGiscus, initQuickPeek, initTilt, initLiquidGlass, initNavSlider, initMagneticAndRipple, initLinkPrefetch, initVisitBeacon, initReveal]
      .forEach(function (fn) {
        try { fn(); } catch (err) { if (win.console) console.warn('[bento]', fn.name, err); }
      });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
