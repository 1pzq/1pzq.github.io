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
   * 4. 实时本地时钟 & 时间段问候语（点击时钟可预览 晴天/黄昏/星夜/自动世界）
   * ---------------------------------------------------------- */
  function initClock() {
    var clockEl = $('#bt-clock');
    var greetEl = $('#bt-greeting');
    if (!clockEl) return;

    var WORLD_ICONS = { day: '☀️', sunset: '🌅', night: '🌙' };
    var WORLD_LABELS = { auto: '自动跟随时间', day: '晴天白昼', sunset: '日落黄昏', night: '星夜月海' };

    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function tick() {
      var now = new Date();
      var h = now.getHours();
      var m = now.getMinutes();
      var phase = (win.__btWorld && win.__btWorld.getPhase) ? win.__btWorld.getPhase() : (doc.documentElement.getAttribute('data-world') || 'night');
      var mode = (win.__btWorld && win.__btWorld.getMode) ? win.__btWorld.getMode() : 'auto';
      var icon = WORLD_ICONS[phase] || '🌙';
      clockEl.textContent = icon + ' ' + pad(h) + ':' + pad(m);
      clockEl.title = '当前世界：' + (WORLD_LABELS[mode] || '自动') + '（点击切换 晴天 / 黄昏 / 星夜 / 自动）';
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

    clockEl.addEventListener('click', function () {
      if (win.__btWorld && win.__btWorld.cycle) {
        win.__btWorld.cycle();
        tick();
      }
    });
    win.addEventListener('bt-world-change', tick);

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

    // Apple HIG Progressive Disclosure：标签过多时默认折叠第 7 个起，点击平滑展开
    var tagsToggle = $('#bt-tags-toggle');
    var MAX_VISIBLE_TAGS = 7; // 含「全部」+ 前 6 个主题
    var tagsExpanded = false;
    function syncTagDisclosure() {
      if (!tagsToggle || tagPills.length <= MAX_VISIBLE_TAGS) return;
      tagPills.forEach(function (pill, idx) {
        pill.classList.toggle('is-folded', !tagsExpanded && idx >= MAX_VISIBLE_TAGS);
      });
      tagsToggle.hidden = false;
      tagsToggle.setAttribute('aria-expanded', tagsExpanded ? 'true' : 'false');
      var span = $('span', tagsToggle);
      if (span) {
        span.textContent = tagsExpanded
          ? '收起多余标签'
          : ('展开全部 ' + (tagPills.length - 1) + ' 个标签');
      }
    }
    if (tagsToggle && tagPills.length > MAX_VISIBLE_TAGS) {
      syncTagDisclosure();
      tagsToggle.addEventListener('click', function () {
        tagsExpanded = !tagsExpanded;
        syncTagDisclosure();
      });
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

    // 提取正文段落、引用与列表项（覆盖以列表为主的日常/总结文章，避免卡片摘要过短留白）
    var cardChunks = [];
    var cardLen = 0;
    $$('p, blockquote, li', frag).forEach(function (el) {
      if (result.paras.length >= 3 && cardLen >= 145) return;
      if (el.closest('pre, figure.highlight, div.highlighter-rouge')) return;
      if (el.tagName === 'P' && el.closest('blockquote, li')) return;
      if (el.tagName === 'LI' && el.parentElement && el.parentElement.closest('li')) return;
      var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      var minLen = el.tagName === 'LI' ? 4 : 8;
      if (t.length < minLen || skipWords.test(t) || /^pragma\s+solidity/i.test(t)) return;

      if (cardLen < 145) {
        cardChunks.push(t);
        cardLen += t.length;
      }
      if (result.paras.length < 3 && (el.tagName !== 'LI' || t.length >= 16)) {
        result.paras.push(t.length > 150 ? t.slice(0, 148) + '…' : t);
      }
    });

    if (cardChunks.length > 0) {
      var joined = cardChunks[0];
      for (var ci = 1; ci < cardChunks.length; ci++) {
        var sep = /[。！？.!?：:；;…]$/.test(joined) ? ' ' : ' · ';
        joined += sep + cardChunks[ci];
      }
      result.cardExcerpt = joined.length > 160 ? joined.slice(0, 158) + '…' : joined;
    } else {
      result.cardExcerpt = '';
    }

    return result;
  }

  function initQuickPeek() {
    // 顺手把首页每张卡片的摘要也替换为过滤代码后的饱满段落（多段/列表自动续接，不留大片空白）
    $$('.bt-post-card').forEach(function (card) {
      var summary = parseCardSummary(card);
      var exEl = $('.bt-post-excerpt', card);
      if (exEl) {
        if (summary.cardExcerpt) {
          exEl.textContent = summary.cardExcerpt;
        } else if (summary.paras.length > 0) {
          exEl.textContent = summary.paras[0];
        } else if (summary.headings.length > 0) {
          exEl.textContent = '包含章节：' + summary.headings.slice(0, 4).join(' · ');
        }
        card._origExcerpt = exEl.textContent;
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
   * 8. 轻盈 3D 倾斜（缓存矩形 + rAF 合并帧，零布局抖动）
   * ---------------------------------------------------------- */
  function initTilt() {
    if (!finePointer || reduceMotion) return;
    $$('.bt-tilt').forEach(function (card) {
      var rect = null;
      var rafId = 0;
      var lastX = 0;
      var lastY = 0;

      card.addEventListener('pointerenter', function () {
        rect = card.getBoundingClientRect();
      }, { passive: true });

      card.addEventListener('pointermove', function (e) {
        lastX = e.clientX;
        lastY = e.clientY;
        if (rafId) return;
        rafId = requestAnimationFrame(function () {
          rafId = 0;
          if (!rect || !rect.width || !rect.height) rect = card.getBoundingClientRect();
          var x = (lastX - rect.left) / rect.width;
          var y = (lastY - rect.top) / rect.height;
          card.style.setProperty('--rx', ((0.5 - y) * 3.2).toFixed(2) + 'deg');
          card.style.setProperty('--ry', ((x - 0.5) * 3.6).toFixed(2) + 'deg');
        });
      }, { passive: true });

      card.addEventListener('pointerleave', function () {
        rect = null;
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      }, { passive: true });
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
    var dpr = Math.min(win.devicePixelRatio || 1, 1.5);
    var W = 0, H = 0, pts = [], mouse = { x: -999, y: -999 }, active = true, scrolling = false, raf = null, lastDraw = 0;
    var cardRect = null;
    var scrollTimer = null;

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

    function draw(now) {
      if (!active) { raf = null; return; }
      if (!scrolling && (!lastDraw || now - lastDraw >= 33)) {
        lastDraw = now;
        ctx.clearRect(0, 0, W, H);
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          var pColor = PALETTE[p.ci % PALETTE.length];
          var dx = mouse.x - p.x, dy = mouse.y - p.y;
          var d2m = dx * dx + dy * dy;
          if (d2m < 19600 && d2m > 1) {
            var dist = Math.sqrt(d2m);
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
      }
      raf = active ? requestAnimationFrame(draw) : null;
    }

    card.addEventListener('pointerenter', function () {
      cardRect = card.getBoundingClientRect();
    }, { passive: true });
    card.addEventListener('pointermove', function (e) {
      if (!cardRect) cardRect = card.getBoundingClientRect();
      mouse.x = e.clientX - cardRect.left;
      mouse.y = e.clientY - cardRect.top;
      if (coord) coord.textContent = 'POS ' + pad3(mouse.x) + ' · ' + pad3(mouse.y);
    }, { passive: true });
    card.addEventListener('pointerleave', function () {
      cardRect = null;
      mouse.x = mouse.y = -999;
    }, { passive: true });

    win.addEventListener('scroll', function () {
      scrolling = true;
      cardRect = null;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () { scrolling = false; }, 160);
    }, { passive: true });

    win.addEventListener('resize', function () { cardRect = null; resize(); }, { passive: true });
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
   * 16. 液态玻璃动态镜面高光追踪（缓存矩形 + rAF 合并帧）
   * ---------------------------------------------------------- */
  function initLiquidGlass() {
    if (!finePointer || reduceMotion) return;
    var targets = $$('.bt-nav, .bt-pill-icon, .bt-btn-ghost, .bt-back-link, .bt-peek-trigger, .bt-tag-pill, .bt-friend-pill, .bt-mood-btn, .bt-cheer-btn');
    targets.forEach(function (el) {
      var r = null;
      var rafId = 0;
      var lx = 0, ly = 0;
      el.addEventListener('pointerenter', function () {
        r = el.getBoundingClientRect();
      }, { passive: true });
      el.addEventListener('pointermove', function (e) {
        lx = e.clientX;
        ly = e.clientY;
        if (rafId) return;
        rafId = requestAnimationFrame(function () {
          rafId = 0;
          if (!r || !r.width || !r.height) r = el.getBoundingClientRect();
          var x = ((lx - r.left) / r.width) * 100;
          var y = ((ly - r.top) / r.height) * 100;
          el.style.setProperty('--gx', x.toFixed(1) + '%');
          el.style.setProperty('--gy', y.toFixed(1) + '%');
        });
      }, { passive: true });
      el.addEventListener('pointerleave', function () {
        r = null;
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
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

    // 1. 磁吸微弹（桌面端精细指针，缓存矩形 + rAF 节流）
    if (finePointer) {
      $$('.bt-btn-primary, .bt-btn-ghost, .bt-back-link').forEach(function (el) {
        el.classList.add('bt-mag');
        var r = null;
        var rafId = 0;
        var lx = 0, ly = 0;
        el.addEventListener('pointerenter', function () {
          r = el.getBoundingClientRect();
        }, { passive: true });
        el.addEventListener('pointermove', function (e) {
          lx = e.clientX;
          ly = e.clientY;
          if (rafId) return;
          rafId = requestAnimationFrame(function () {
            rafId = 0;
            if (!r || !r.width || !r.height) r = el.getBoundingClientRect();
            var dx = ((lx - (r.left + r.width / 2)) / (r.width / 2)) * 4;
            var dy = ((ly - (r.top + r.height / 2)) / (r.height / 2)) * 3;
            el.style.setProperty('--mag-x', dx.toFixed(1) + 'px');
            el.style.setProperty('--mag-y', dy.toFixed(1) + 'px');
          });
        }, { passive: true });
        el.addEventListener('pointerleave', function () {
          r = null;
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
          el.style.setProperty('--mag-x', '0px');
          el.style.setProperty('--mag-y', '0px');
        }, { passive: true });
      });
    }

    // 2. 点击玻璃涟漪光圈
    doc.addEventListener('pointerdown', function (e) {
      var target = e.target && e.target.closest
        ? e.target.closest('.bt-btn-primary, .bt-btn-ghost, .bt-tag-pill, .bt-mood-btn, .bt-cheer-btn, .bt-peek-trigger, .bt-post-arrow')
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

  /* ------------------------------------------------------------
   * 20. 实时昼夜像素海洋世界（晴天太阳 / 黄昏落日 / 星夜月亮，自动随时间流转）
   * ---------------------------------------------------------- */
  function initPixelOcean() {
    var canvas = $('#bt-pixel-ocean');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var THEMES = {
      day: {
        themeColor: '#3482d4',
        skyBands: [
          [0, 0.24, '#3482d4'],
          [0.24, 0.50, '#4ea0ec'],
          [0.50, 0.74, '#72bff6'],
          [0.74, 0.90, '#9cd7fb'],
          [0.90, 1.00, '#c7ebfe']
        ],
        ditherA: '#d8f1ff',
        ditherB: '#a8dcfb',
        seaBands: [
          [0.00, 0.14, '#2b93cc'],
          [0.14, 0.34, '#207ab5'],
          [0.34, 0.58, '#17629a'],
          [0.58, 0.82, '#104c7e'],
          [0.82, 1.00, '#0b3a66']
        ],
        horizonLine: '#7fd0f4',
        cloudDark: '#bad8f2',
        cloudMid: '#e8f4fe',
        cloudLight: '#ffffff',
        birdColor: '#2c4f73',
        sharkLight: '#cbe9fa',
        sharkDark: '#1b6496',
        rippleBright: '#4eb7e6',
        rippleDark: '#1a689e',
        refl: ['#fffbeb', '#fde68a', '#8ad2f5'],
        rockDark: '#1d3247',
        rockMid: '#314c66',
        towerWhite: '#ffffff',
        towerRed: '#e04f5f',
        lanternCore: '#dbeafe',
        lanternCap: '#334155',
        hasStars: false,
        hasBeam: false,
        sunMode: 'sun',
        celestialYRatio: 0.24
      },
      sunset: {
        themeColor: '#272d59',
        skyBands: [
          [0, 0.24, '#272d59'],
          [0.24, 0.48, '#594170'],
          [0.48, 0.72, '#b25b6e'],
          [0.72, 0.88, '#eb8a60'],
          [0.88, 1.00, '#ffca7a']
        ],
        ditherA: '#ffdca0',
        ditherB: '#d97662',
        seaBands: [
          [0.00, 0.14, '#465278'],
          [0.14, 0.34, '#303e63'],
          [0.34, 0.58, '#202e4e'],
          [0.58, 0.82, '#14213c'],
          [0.82, 1.00, '#0c1529']
        ],
        horizonLine: '#f6b27e',
        cloudDark: '#6e4266',
        cloudMid: '#b36275',
        cloudLight: '#ffd4a8',
        birdColor: '#3a2a4d',
        sharkLight: '#b99ca8',
        sharkDark: '#474c6b',
        rippleBright: '#6b6285',
        rippleDark: '#263457',
        refl: ['#fff2c6', '#fb923c', '#9c586f'],
        rockDark: '#121324',
        rockMid: '#28263d',
        towerWhite: '#f6e7df',
        towerRed: '#d9535f',
        lanternCore: '#fef08a',
        lanternCap: '#f97316',
        hasStars: true,
        starAlphaScale: 0.45,
        hasBeam: true,
        beamScale: 0.55,
        sunMode: 'sunset',
        celestialYRatio: 0.56
      },
      night: {
        themeColor: '#132a4d',
        skyBands: [
          [0, 0.24, '#132a4d'],
          [0.24, 0.50, '#193763'],
          [0.50, 0.74, '#22497d'],
          [0.74, 0.90, '#2d5c94'],
          [0.90, 1.00, '#3a6fa8']
        ],
        ditherA: '#4a83ba',
        ditherB: '#306194',
        seaBands: [
          [0.00, 0.14, '#2b618a'],
          [0.14, 0.34, '#225075'],
          [0.34, 0.58, '#1b4263'],
          [0.58, 0.82, '#163654'],
          [0.82, 1.00, '#122c46']
        ],
        horizonLine: '#5c9ac2',
        cloudDark: '#30547d',
        cloudMid: '#4874a1',
        cloudLight: '#76a2cc',
        birdColor: '#9ec2e2',
        sharkLight: '#b3d1eb',
        sharkDark: '#6b94b8',
        rippleBright: '#427da8',
        rippleDark: '#295980',
        refl: ['#d8eeff', '#99c7eb', '#5d8fb8'],
        rockDark: '#102033',
        rockMid: '#213d59',
        towerWhite: '#eef5fc',
        towerRed: '#e05f6b',
        lanternCore: '#fef08a',
        lanternCap: '#f97316',
        hasStars: true,
        starAlphaScale: 1,
        hasBeam: true,
        beamScale: 1,
        sunMode: 'moon',
        celestialYRatio: 0.25
      }
    };

    function resolveAutoPhase() {
      var d = new Date();
      var mins = d.getHours() * 60 + d.getMinutes();
      if (mins >= 420 && mins < 1020) return 'day';      // 07:00 - 16:59 晴天白昼
      if ((mins >= 330 && mins < 420) || (mins >= 1020 && mins < 1125)) return 'sunset'; // 晨曦/日落
      return 'night';                                    // 18:45 - 05:29 星夜月海
    }

    var WORLD_STORAGE_KEY = 'bt-world-mode';
    var WORLD_TTL_MS = 6 * 60 * 60 * 1000; // 手动切换状态跨页保持 6 小时，之后自动恢复跟随真实时间

    function loadSavedWorldMode() {
      try {
        if (!win.localStorage) return 'auto';
        var raw = win.localStorage.getItem(WORLD_STORAGE_KEY);
        if (!raw) return 'auto';
        var parsed = JSON.parse(raw);
        if (parsed && /^(day|sunset|night)$/.test(parsed.mode) && (Date.now() - (parsed.ts || 0) < WORLD_TTL_MS)) {
          return parsed.mode;
        }
        win.localStorage.removeItem(WORLD_STORAGE_KEY);
      } catch (e) {}
      return 'auto';
    }

    function saveWorldMode(mode) {
      try {
        if (!win.localStorage) return;
        if (mode === 'auto') {
          win.localStorage.removeItem(WORLD_STORAGE_KEY);
        } else {
          win.localStorage.setItem(WORLD_STORAGE_KEY, JSON.stringify({ mode: mode, ts: Date.now() }));
        }
      } catch (e) {}
    }

    var queryMatch = (win.location.search || '').match(/[?&]world=(day|sunset|night)\b/i);
    var worldMode = queryMatch ? queryMatch[1].toLowerCase() : loadSavedWorldMode();
    var worldPhase = worldMode === 'auto' ? resolveAutoPhase() : worldMode;
    var theme = THEMES[worldPhase] || THEMES.night;

    function syncDocumentWorld() {
      theme = THEMES[worldPhase] || THEMES.night;
      doc.documentElement.setAttribute('data-world', worldPhase);
      var meta = $('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', theme.themeColor);
      try { win.dispatchEvent(new CustomEvent('bt-world-change', { detail: { mode: worldMode, phase: worldPhase } })); } catch (e) {}
    }

    var W = 240;
    var H = 150;
    var horizonY = 56;
    var moonX = 216;
    var moonY = 14;
    var moonR = 7;
    var lightX = 14;
    var staticCanvas = doc.createElement('canvas');
    var sctx = staticCanvas.getContext('2d');
    var stars = [];
    var clouds = [];
    var ripples = [];
    var birds = [];
    var boats = [];
    var fishList = [];
    var sharkX = 0;
    var isScrolling = false;
    var scrollResumeTimer = null;

    function seeded(seed) {
      var s = seed % 2147483647;
      if (s <= 0) s += 2147483646;
      return function () {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    }

    function buildScene() {
      var pxSize = Math.max(4, Math.min(7, Math.round(Math.min(win.innerWidth, win.innerHeight) / 150)));
      W = Math.max(120, Math.ceil(win.innerWidth / pxSize));
      H = Math.max(96, Math.ceil(win.innerHeight / pxSize));
      canvas.width = W;
      canvas.height = H;
      ctx.imageSmoothingEnabled = false;

      horizonY = Math.round(H * 0.38);
      var rng = seeded(20261222);

      // 1. 星空（点状星 + 闪烁十字星）
      stars = [];
      var starCount = Math.round(W * 0.24);
      var palette = ['#e8f4ff', '#cbe4ff', '#7dd3fc', '#fde68a', '#94a3b8'];
      for (var i = 0; i < starCount; i++) {
        stars.push({
          x: Math.floor(rng() * W),
          y: Math.floor(rng() * Math.max(10, horizonY - 8)),
          c: palette[Math.floor(rng() * palette.length)],
          cross: rng() > 0.86,
          phase: rng() * Math.PI * 2,
          speed: 0.8 + rng() * 1.6
        });
      }

      // 2. 分层像素云（含遮月云）
      clouds = [
        { x: W * 0.24, y: Math.round(horizonY * 0.42), w: 26, h: 5, speed: 0.35 },
        { x: W * 0.48, y: Math.round(horizonY * 0.66), w: 18, h: 4, speed: 0.24 },
        { x: W * 0.88, y: Math.round(horizonY * 0.72), w: 22, h: 4, speed: 0.30 },
        { x: W * 0.76, y: Math.round(horizonY * 0.34), w: 17, h: 4, speed: 0.16 }
      ];

      // 3. 像素海鸥小剪影
      birds = [
        { x: W * 0.34, y: Math.round(horizonY * 0.46), phase: 0 },
        { x: W * 0.37, y: Math.round(horizonY * 0.49), phase: 1.4 },
        { x: W * 0.40, y: Math.round(horizonY * 0.54), phase: 2.8 }
      ];

      // 4. 海面横向波纹
      ripples = [];
      var ripCount = Math.round((W * (H - horizonY)) / 420);
      for (var r = 0; r < ripCount; r++) {
        var ry = horizonY + 4 + Math.floor(rng() * Math.max(8, H - horizonY - 8));
        var depth = (ry - horizonY) / Math.max(1, H - horizonY);
        ripples.push({
          x: rng() * W,
          y: ry,
          w: Math.round(6 + rng() * (18 - depth * 6)),
          speed: (0.25 + rng() * 0.55) * (rng() > 0.5 ? 1 : -1),
          bright: rng() > 0.55
        });
      }

      sharkX = W * 0.60;

      // 5. 缓慢飘过的像素小船（近景暖灯帆船 + 远景剪影小船）
      var seaH = Math.max(24, H - horizonY);
      boats = [
        {
          startX: W * 0.05,
          y: horizonY + Math.max(12, Math.round(seaH * 0.24)),
          dir: 1,
          speed: 1.05,
          scale: 'main',
          bobPhase: 0.4
        },
        {
          startX: W * 0.94,
          y: horizonY + Math.max(4, Math.round(seaH * 0.08)),
          dir: -1,
          speed: 0.62,
          scale: 'far',
          bobPhase: 2.3
        }
      ];

      // 6. 时不时跃出海面的像素小鱼（覆盖左右海面留白与下方海域）
      fishList = [
        { minX: 0.025, maxX: 0.082, minY: 0.42, maxY: 0.74, period: 6.4, dur: 1.45, offset: 0.4, seed: 101 },
        { minX: 0.918, maxX: 0.972, minY: 0.34, maxY: 0.70, period: 7.2, dur: 1.50, offset: 2.8, seed: 202 },
        { minX: 0.20,  maxX: 0.80,  minY: 0.68, maxY: 0.88, period: 8.0, dur: 1.50, offset: 5.0, seed: 303 }
      ];

      // 预渲染静态底图（按当前昼夜主题绘制天空色带 + 海面色带 + 地平线 + 太阳/月亮本体 + 灯塔本体）
      moonX = Math.round(W * 0.905);
      moonY = Math.max(12, Math.round(horizonY * theme.celestialYRatio));
      moonR = Math.max(6, Math.min(8, Math.round(H * 0.048)));
      lightX = Math.max(12, Math.round(W * 0.055));

      staticCanvas.width = W;
      staticCanvas.height = H;
      if (sctx) {
        sctx.imageSmoothingEnabled = false;
        var skyBands = theme.skyBands;
        for (var b = 0; b < skyBands.length; b++) {
          var y0 = Math.floor(horizonY * skyBands[b][0]);
          var y1 = Math.ceil(horizonY * skyBands[b][1]);
          sctx.fillStyle = skyBands[b][2];
          sctx.fillRect(0, y0, W, Math.max(1, y1 - y0));
        }
        sctx.fillStyle = theme.ditherA;
        sctx.fillRect(0, horizonY - 2, W, 2);
        sctx.fillStyle = theme.ditherB;
        for (var dx = 0; dx < W; dx += 2) {
          sctx.fillRect(dx, horizonY - 3, 1, 1);
          sctx.fillRect(dx + 1, horizonY - 1, 1, 1);
        }
        var seaBands = theme.seaBands;
        for (var sb = 0; sb < seaBands.length; sb++) {
          var sy0 = horizonY + Math.floor(seaH * seaBands[sb][0]);
          var sy1 = horizonY + Math.ceil(seaH * seaBands[sb][1]);
          sctx.fillStyle = seaBands[sb][2];
          sctx.fillRect(0, sy0, W, Math.max(1, sy1 - sy0));
        }
        sctx.fillStyle = theme.horizonLine;
        sctx.fillRect(0, horizonY, W, 1);

        // 静态天体圆盘（白天：金白太阳 / 黄昏：暖橘落日 / 夜晚：满月+月斑）
        for (var dy = -moonR; dy <= moonR; dy++) {
          for (var mx2 = -moonR; mx2 <= moonR; mx2++) {
            var d2 = mx2 * mx2 + dy * dy;
            if (d2 <= moonR * moonR - 1) {
              if (theme.sunMode === 'sun') {
                sctx.fillStyle = d2 <= (moonR - 2) * (moonR - 2) ? '#fffdf0' : '#fde047';
              } else if (theme.sunMode === 'sunset') {
                sctx.fillStyle = d2 <= (moonR - 2) * (moonR - 2) ? '#fff5d6' : '#fb923c';
              } else {
                sctx.fillStyle = '#f2f8ff';
              }
              sctx.fillRect(moonX + mx2, moonY + dy, 1, 1);
            }
          }
        }
        if (theme.sunMode === 'moon') {
          sctx.fillStyle = '#d3e5f8';
          sctx.fillRect(moonX - 2, moonY - 3, 2, 2);
          sctx.fillRect(moonX + 1, moonY, 3, 2);
          sctx.fillRect(moonX - 3, moonY + 2, 2, 1);
          sctx.fillRect(moonX + 2, moonY - 4, 2, 1);
        }

        // 静态礁石与灯塔塔身
        sctx.fillStyle = theme.rockDark;
        sctx.fillRect(lightX - 10, horizonY - 1, 21, 2);
        sctx.fillRect(lightX - 8, horizonY - 2, 17, 1);
        sctx.fillStyle = theme.rockMid;
        sctx.fillRect(lightX - 5, horizonY - 3, 11, 1);
        sctx.fillStyle = theme.towerWhite;
        sctx.fillRect(lightX - 2, horizonY - 5, 5, 2);
        sctx.fillStyle = theme.towerRed;
        sctx.fillRect(lightX - 1, horizonY - 7, 3, 2);
        sctx.fillStyle = theme.towerWhite;
        sctx.fillRect(lightX - 1, horizonY - 9, 3, 2);
        sctx.fillStyle = theme.lanternCore;
        sctx.fillRect(lightX - 1, horizonY - 10, 3, 1);
        sctx.fillStyle = theme.lanternCap;
        sctx.fillRect(lightX, horizonY - 11, 1, 1);
      }
    }

    function drawPixelCloud(cx, cy, w, h) {
      var x = Math.round(cx);
      var y = Math.round(cy);
      ctx.fillStyle = theme.cloudDark;
      ctx.fillRect(x, y + h - 1, w, 1);
      ctx.fillRect(x + 2, y + h - 2, w - 4, 1);
      ctx.fillStyle = theme.cloudMid;
      ctx.fillRect(x + 1, y + 1, w - 2, Math.max(1, h - 2));
      ctx.fillStyle = theme.cloudLight;
      ctx.fillRect(x + Math.round(w * 0.22), y, Math.round(w * 0.42), 1);
      ctx.fillRect(x + Math.round(w * 0.14), y + 1, Math.round(w * 0.62), 1);
    }

    function drawCelestialOverlay(t) {
      var pulse = 0.02 * Math.sin(t * 1.15);
      if (theme.sunMode === 'sun') {
        // 晴天太阳暖金像素光晕 + 轻柔闪烁日光十字芒
        ctx.fillStyle = 'rgba(254, 240, 138, ' + (0.14 + pulse).toFixed(3) + ')';
        ctx.fillRect(moonX - moonR - 7, moonY - moonR - 6, (moonR + 7) * 2, (moonR + 6) * 2);
        ctx.fillStyle = 'rgba(255, 251, 235, ' + (0.24 + pulse).toFixed(3) + ')';
        ctx.fillRect(moonX - moonR - 3, moonY - moonR - 3, (moonR + 3) * 2, (moonR + 3) * 2);
        var ray = Math.sin(t * 1.8) > 0 ? 3 : 2;
        ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
        ctx.fillRect(moonX, moonY - moonR - 2 - ray, 1, ray);
        ctx.fillRect(moonX, moonY + moonR + 2, 1, ray);
        ctx.fillRect(moonX - moonR - 2 - ray, moonY, ray, 1);
        ctx.fillRect(moonX + moonR + 2, moonY, ray, 1);
      } else if (theme.sunMode === 'sunset') {
        // 日落暖橘霞晕 + 拂日绯云
        ctx.fillStyle = 'rgba(251, 146, 60, ' + (0.14 + pulse).toFixed(3) + ')';
        ctx.fillRect(moonX - moonR - 7, moonY - moonR - 5, (moonR + 7) * 2, (moonR + 5) * 2);
        ctx.fillStyle = 'rgba(254, 215, 170, ' + (0.20 + pulse).toFixed(3) + ')';
        ctx.fillRect(moonX - moonR - 3, moonY - moonR - 2, (moonR + 3) * 2, (moonR + 2) * 2);
        var scX = moonX - moonR - 6 + Math.sin(t * 0.16) * 1.5;
        drawPixelCloud(scX, moonY + moonR - 4, 16, 3);
      } else {
        // 满月像素月晕与拂月浮云
        ctx.fillStyle = 'rgba(147, 197, 253, ' + (0.065 + pulse).toFixed(3) + ')';
        ctx.fillRect(moonX - moonR - 6, moonY - moonR - 5, (moonR + 6) * 2, (moonR + 5) * 2);
        ctx.fillStyle = 'rgba(176, 214, 255, ' + (0.11 + pulse).toFixed(3) + ')';
        ctx.fillRect(moonX - moonR - 3, moonY - moonR - 2, (moonR + 3) * 2, (moonR + 2) * 2);
        var moonCloudX = moonX - moonR - 5 + Math.sin(t * 0.18) * 1.5;
        drawPixelCloud(moonCloudX, moonY + moonR - 3, 15, 3);
      }
    }

    function drawLighthouseOverlay(t) {
      var ly = horizonY;
      var shimmer = Math.round(Math.sin(t * 2.2));
      if (theme.hasBeam) {
        var scale = theme.beamScale || 1;
        var beamAlpha = (0.075 + 0.035 * Math.sin(t * 1.4)) * scale;
        var beamLen = Math.round(W * 0.14);
        ctx.fillStyle = 'rgba(218, 236, 255, ' + beamAlpha.toFixed(3) + ')';
        ctx.fillRect(lightX + 2, ly - 10, beamLen, 3);
        ctx.fillRect(lightX - beamLen - 1, ly - 10, beamLen, 3);
        ctx.fillStyle = 'rgba(218, 236, 255, ' + (beamAlpha * 0.55).toFixed(3) + ')';
        ctx.fillRect(lightX + 2 + beamLen, ly - 11, Math.round(beamLen * 0.5), 5);
        ctx.fillStyle = 'rgba(253, 224, 138, ' + (0.20 * scale).toFixed(2) + ')';
        ctx.fillRect(lightX - 1 + shimmer, ly + 4, 3, 1);
      } else {
        // 晴天灯塔红白倒影
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(lightX - 1 + shimmer, ly + 4, 3, 1);
      }
      ctx.fillStyle = 'rgba(224, 79, 95, 0.22)';
      ctx.fillRect(lightX - 2, ly + 8, 5, 1);
      ctx.fillStyle = 'rgba(220, 238, 255, 0.18)';
      ctx.fillRect(lightX - 1 - shimmer, ly + 12, 3, 1);
    }

    function drawBoats(t) {
      for (var i = 0; i < boats.length; i++) {
        var b = boats[i];
        var span = W + 40;
        var rawX = b.startX + t * b.speed * b.dir;
        var bx = Math.round(((rawX + 20) % span + span) % span - 20);
        var bob = Math.round(Math.sin(t * 2.0 + b.bobPhase) * 0.75);
        var by = b.y + bob;
        var d = b.dir; // +1 向右, -1 向左

        var isDay = worldPhase === 'day';
        if (b.scale === 'far') {
          ctx.fillStyle = isDay ? '#3b281c' : '#0c1c2e';
          ctx.fillRect(bx - 3, by, 7, 1);
          ctx.fillRect(bx - 2, by + 1, 5, 1);
          ctx.fillStyle = isDay ? '#cfe7fa' : '#6f8fae';
          ctx.fillRect(bx, by - 4, 1, 4);
          ctx.fillStyle = isDay ? '#ffffff' : '#9bb6cf';
          ctx.fillRect(bx + d, by - 3, 1, 3);
          ctx.fillRect(bx + d * 2, by - 2, 1, 2);
          if (!isDay) {
            ctx.fillStyle = '#fde68a';
            ctx.fillRect(bx - d * 2, by - 1, 1, 1);
          }
          ctx.fillStyle = isDay ? 'rgba(255, 255, 255, 0.42)' : 'rgba(158, 192, 219, 0.24)';
          ctx.fillRect(bx - d * 6, by + 1, 3, 1);
          continue;
        }

        // 近景/中景像素帆船（白天雪白风帆木船 / 夜晚暖灯帆船）
        var wakeShift = Math.round(Math.sin(t * 3.0));
        ctx.fillStyle = isDay ? 'rgba(255, 255, 255, 0.52)' : 'rgba(165, 200, 228, 0.30)';
        ctx.fillRect(bx - d * 9, by + 2, 4, 1);
        ctx.fillStyle = isDay ? 'rgba(224, 245, 255, 0.32)' : 'rgba(130, 170, 202, 0.18)';
        ctx.fillRect(bx - d * 14 + wakeShift, by + 2, 4, 1);

        ctx.fillStyle = isDay ? '#785233' : '#5c7896';
        ctx.fillRect(bx, by - 9, 1, 9);
        ctx.fillStyle = isDay ? '#ffffff' : '#cfe2f4';
        ctx.fillRect(bx + d, by - 8, 1, 7);
        ctx.fillRect(bx + d * 2, by - 7, 1, 6);
        ctx.fillStyle = isDay ? '#d8ecfc' : '#95b4cf';
        ctx.fillRect(bx + d * 3, by - 5, 1, 4);
        ctx.fillRect(bx + d * 4, by - 3, 1, 2);
        ctx.fillStyle = isDay ? '#e8f4fe' : '#7ea0be';
        ctx.fillRect(bx - d, by - 7, 1, 6);
        ctx.fillRect(bx - d * 2, by - 5, 1, 4);
        ctx.fillRect(bx - d * 3, by - 3, 1, 2);

        ctx.fillStyle = isDay ? '#8a5a36' : '#3c5a78';
        ctx.fillRect(bx - 6, by, 13, 1);
        ctx.fillStyle = isDay ? '#5e3b22' : '#1d324a';
        ctx.fillRect(bx - 5, by + 1, 11, 1);
        ctx.fillStyle = isDay ? '#3b2414' : '#0d1b2c';
        ctx.fillRect(bx - 4, by + 2, 9, 1);
        ctx.fillStyle = isDay ? '#a36c42' : '#547696';
        ctx.fillRect(bx + d * 6, by - 1, 1, 1);

        var refShift = Math.round(Math.sin(t * 2.6 + b.bobPhase));
        if (!isDay) {
          var glow = 0.12 + 0.04 * Math.sin(t * 3.2);
          ctx.fillStyle = 'rgba(253, 224, 138, ' + glow.toFixed(3) + ')';
          ctx.fillRect(bx + d * 5 - 1, by - 3, 3, 3);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(bx + d * 5, by - 2, 1, 1);
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(bx - d * 2, by, 1, 1);
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(bx - d * 3, by, 1, 1);
          ctx.fillStyle = 'rgba(253, 224, 138, 0.24)';
          ctx.fillRect(bx + d * 4 + refShift, by + 4, 3, 1);
          ctx.fillStyle = 'rgba(251, 146, 60, 0.16)';
          ctx.fillRect(bx - d * 2 - refShift, by + 5, 3, 1);
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.fillRect(bx - 3 + refShift, by + 4, 7, 1);
        }
        ctx.fillStyle = isDay ? 'rgba(210, 240, 255, 0.20)' : 'rgba(180, 210, 236, 0.15)';
        ctx.fillRect(bx - 2, by + 7, 5, 1);
      }
    }

    function drawJumpingFish(t) {
      var seaH = Math.max(24, H - horizonY);
      for (var i = 0; i < fishList.length; i++) {
        var f = fishList[i];
        var shifted = t + f.offset;
        var cycle = Math.floor(shifted / f.period);
        var localT = shifted - cycle * f.period;
        if (localT > f.dur) continue;

        var u = localT / f.dur; // 0..1
        var rng = seeded(f.seed + cycle * 97);
        var fx = Math.round((f.minX + rng() * (f.maxX - f.minX)) * W);
        var fy = horizonY + Math.round((f.minY + rng() * (f.maxY - f.minY)) * seaH);
        var dir = rng() > 0.5 ? 1 : -1;
        // 靠边缘的鱼往画面内侧跃起，避免跳出画外
        if (fx < 14) dir = 1;
        if (fx > W - 14) dir = -1;
        var arcW = 8 + Math.floor(rng() * 5);
        var arcH = 5 + Math.floor(rng() * 4);

        // 1. 起跳水花（u: 0.00 -> 0.28）
        if (u < 0.28) {
          var su = u / 0.28;
          var rad = Math.round(1 + su * 3);
          ctx.fillStyle = 'rgba(186, 226, 250, ' + (0.55 * (1 - su)).toFixed(2) + ')';
          ctx.fillRect(fx - rad, fy, rad * 2 + 1, 1);
          // 向上飞溅水珠
          var dy1 = Math.round(Math.sin(su * Math.PI) * 3);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(fx - 1, fy - dy1, 1, 1);
          ctx.fillRect(fx + 2, fy - Math.max(1, dy1 - 1), 1, 1);
        }

        // 2. 银蓝像素鱼抛物线跃出（u: 0.05 -> 0.78）
        if (u >= 0.05 && u <= 0.78) {
          var p = (u - 0.05) / 0.73; // 0..1
          var px = Math.round(fx + dir * arcW * p);
          var py = Math.round(fy - Math.sin(p * Math.PI) * arcH);

          if (p < 0.34) {
            // 向上跃起姿态
            ctx.fillStyle = '#7dd3fc';
            ctx.fillRect(px, py - 1, 1, 1);
            ctx.fillRect(px - dir, py, 1, 1);
            ctx.fillStyle = '#e8f6ff';
            ctx.fillRect(px, py, 1, 1);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px - dir * 2, py + 1, 1, 1); // 尾鳍
          } else if (p <= 0.66) {
            // 最高点水平舒展姿态（左右方向对称）
            ctx.fillStyle = '#7dd3fc';
            ctx.fillRect(px - 1, py - 1, 3, 1);              // 鱼背
            ctx.fillStyle = '#f0f9ff';
            ctx.fillRect(dir > 0 ? px - 1 : px, py, 2, 1);   // 鱼腹
            ctx.fillStyle = '#081426';
            ctx.fillRect(px + dir, py - 1, 1, 1);            // 小眼睛
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px - dir * 2, py - 1, 1, 1);        // 叉尾上叶
            ctx.fillRect(px - dir * 2, py + 1, 1, 1);        // 叉尾下叶
          } else {
            // 俯冲入水姿态
            ctx.fillStyle = '#e8f6ff';
            ctx.fillRect(px, py, 1, 1);
            ctx.fillStyle = '#7dd3fc';
            ctx.fillRect(px - dir, py - 1, 1, 1);
            ctx.fillRect(px, py + 1, 1, 1);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px - dir * 2, py - 2, 1, 1); // 尾鳍
          }
        }

        // 3. 入水浪花与扩散涟漪（u: 0.72 -> 1.00）
        if (u >= 0.72) {
          var lu = (u - 0.72) / 0.28;
          var lx = fx + dir * arcW;
          var r1 = Math.round(1 + lu * 5);
          ctx.fillStyle = 'rgba(186, 226, 250, ' + (0.65 * (1 - lu)).toFixed(2) + ')';
          ctx.fillRect(lx - r1, fy, r1 * 2 + 1, 1);
          if (lu > 0.2) {
            var r2 = Math.round(lu * 3);
            ctx.fillStyle = 'rgba(125, 211, 252, ' + (0.4 * (1 - lu)).toFixed(2) + ')';
            ctx.fillRect(lx - r2, fy + 1, r2 * 2 + 1, 1);
          }
          // 入水飞溅的像素水珠
          if (lu < 0.75) {
            var splashH = Math.round(Math.sin((lu / 0.75) * Math.PI) * 3.5);
            ctx.fillStyle = '#f0f9ff';
            ctx.fillRect(lx - 2 - Math.round(lu * 2), fy - splashH, 1, 1);
            ctx.fillRect(lx + 2 + Math.round(lu * 2), fy - splashH, 1, 1);
            ctx.fillStyle = '#7dd3fc';
            ctx.fillRect(lx, fy - Math.max(1, splashH - 1), 1, 1);
          }
        }
      }
    }

    function drawFrame(now) {
      var t = now * 0.001;
      var seaH = H - horizonY;

      // 1. 一次拷贝预渲染静态底图
      ctx.drawImage(staticCanvas, 0, 0);

      // 2. 闪烁星辰（仅夜晚与黄昏可见）
      if (theme.hasStars) {
        var sScale = theme.starAlphaScale || 1;
        for (var i = 0; i < stars.length; i++) {
          var s = stars[i];
          var alpha = (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase))) * sScale;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.c;
          ctx.fillRect(s.x, s.y, 1, 1);
          if (s.cross && alpha > 0.65) {
            ctx.globalAlpha = alpha * 0.55;
            ctx.fillRect(s.x - 1, s.y, 1, 1);
            ctx.fillRect(s.x + 1, s.y, 1, 1);
            ctx.fillRect(s.x, s.y - 1, 1, 1);
            ctx.fillRect(s.x, s.y + 1, 1, 1);
          }
        }
        ctx.globalAlpha = 1;
      }

      // 3. 漂浮云朵 + 微小海鸥 + 日/月光晕
      for (var c = 0; c < clouds.length; c++) {
        var cl = clouds[c];
        var cx = (cl.x + t * cl.speed) % (W + cl.w + 16) - cl.w;
        drawPixelCloud(cx, cl.y, cl.w, cl.h);
      }
      ctx.fillStyle = theme.birdColor;
      for (var bi = 0; bi < birds.length; bi++) {
        var bd = birds[bi];
        var bx = Math.round((bd.x + t * 0.45) % (W + 10) - 5);
        var flap = Math.sin(t * 3.5 + bd.phase) > 0 ? 0 : 1;
        ctx.fillRect(bx, bd.y + flap, 1, 1);
        ctx.fillRect(bx + 1, bd.y + 1, 1, 1);
        ctx.fillRect(bx + 2, bd.y + flap, 1, 1);
      }
      drawCelestialOverlay(t);

      // 4. 远景小鲨鱼背鳍
      var sx = Math.round((sharkX - t * 0.55 % W + W) % W);
      ctx.fillStyle = theme.sharkLight;
      ctx.fillRect(sx, horizonY - 3, 1, 1);
      ctx.fillRect(sx - 1, horizonY - 2, 2, 1);
      ctx.fillStyle = theme.sharkDark;
      ctx.fillRect(sx - 2, horizonY - 1, 3, 1);

      // 5. 环境水平像素海浪
      for (var ri = 0; ri < ripples.length; ri++) {
        var rp = ripples[ri];
        var rx = ((rp.x + t * rp.speed) % (W + rp.w + 8) + (W + rp.w + 8)) % (W + rp.w + 8) - rp.w;
        ctx.fillStyle = rp.bright ? theme.rippleBright : theme.rippleDark;
        ctx.fillRect(Math.round(rx), rp.y, rp.w, 1);
      }

      // 6. 日光 / 月光海面波光倒影柱
      var reflRows = Math.min(26, Math.round(seaH * 0.52));
      for (var k = 0; k < reflRows; k++) {
        var ry2 = horizonY + 2 + k * 2;
        if (ry2 >= H - 2) break;
        var prog = k / Math.max(1, reflRows);
        var baseW = Math.round((1 - prog * 0.58) * 16 + Math.sin(t * 2.1 + k * 0.9) * 3);
        var shift = Math.round(Math.sin(t * 1.6 + k * 1.15) * (1.2 + prog * 1.8));
        var rw = Math.max(3, baseW);
        var rx2 = moonX - Math.floor(rw / 2) + shift;
        ctx.fillStyle = prog < 0.25 ? theme.refl[0] : (prog < 0.58 ? theme.refl[1] : theme.refl[2]);
        ctx.fillRect(rx2, ry2, rw, 1);
      }

      // 7. 灯塔光束与倒影 + 像素帆船 + 跳跃小鱼
      drawLighthouseOverlay(t);
      drawBoats(t);
      drawJumpingFish(t);
    }

    function applyWorld(newMode, skipSave) {
      worldMode = newMode;
      if (!skipSave) saveWorldMode(worldMode);
      worldPhase = worldMode === 'auto' ? resolveAutoPhase() : worldMode;
      syncDocumentWorld();
      buildScene();
      drawFrame(performance.now());
    }

    win.__btWorld = {
      getMode: function () { return worldMode; },
      getPhase: function () { return worldPhase; },
      setMode: function (m) { applyWorld(m, false); },
      cycle: function () {
        var order = ['auto', 'day', 'sunset', 'night'];
        var next = order[(order.indexOf(worldMode) + 1) % order.length];
        applyWorld(next, false);
      }
    };

    // 多标签页联动同步世界切换
    win.addEventListener('storage', function (e) {
      if (e.key !== WORLD_STORAGE_KEY) return;
      var synced = loadSavedWorldMode();
      if (synced !== worldMode) applyWorld(synced, true);
    });

    syncDocumentWorld();
    buildScene();
    drawFrame(performance.now());

    // 自动模式下每分钟检查本地时间，白天/黄昏/星夜自动切换
    setInterval(function () {
      if (worldMode !== 'auto') return;
      var latest = resolveAutoPhase();
      if (latest !== worldPhase) {
        worldPhase = latest;
        syncDocumentWorld();
        buildScene();
        drawFrame(performance.now());
      }
    }, 60000);

    var resizeTimer = null;
    win.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        buildScene();
        drawFrame(performance.now());
      }, 180);
    }, { passive: true });

    // 滚动期间短暂暂停底层画布重绘，让浏览器缓存全部毛玻璃 backdrop-filter 纹理，实现满帧丝滑滚动
    win.addEventListener('scroll', function () {
      isScrolling = true;
      clearTimeout(scrollResumeTimer);
      scrollResumeTimer = setTimeout(function () {
        isScrolling = false;
      }, 160);
    }, { passive: true });

    if (reduceMotion) return;

    var lastFrame = 0;
    function tick(now) {
      if (!doc.hidden && !isScrolling && now - lastFrame >= 140) {
        lastFrame = now;
        drawFrame(now);
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------
   * 21. 微弱海浪与远海海鸥环境音（纯 Web Audio API 实时合成，零音频文件开销）
   * ---------------------------------------------------------- */
  function initOceanAudio() {
    var btn = $('#bt-sound-toggle');
    var AudioCtx = win.AudioContext || win.webkitAudioContext;
    if (!AudioCtx) {
      if (btn) btn.style.display = 'none';
      return;
    }

    var STORAGE_KEY = 'bt-ocean-audio';
    function loadPref() {
      try {
        return (win.localStorage && win.localStorage.getItem(STORAGE_KEY) === 'off') ? 'off' : 'on';
      } catch (e) {
        return 'on';
      }
    }
    function savePref(val) {
      try {
        if (win.localStorage) win.localStorage.setItem(STORAGE_KEY, val);
      } catch (e) {}
    }

    var pref = loadPref(); // 'on' | 'off'
    var ctx = null;
    var masterGain = null;
    var masterInput = null;
    var gullBus = null;
    var noiseBuf = null;
    var built = false;
    var isPlaying = false;
    var gullTimer = null;
    var suspendTimer = null;

    function getPhase() {
      return (win.__btWorld && win.__btWorld.getPhase)
        ? win.__btWorld.getPhase()
        : (doc.documentElement.getAttribute('data-world') || 'night');
    }

    function targetMasterGain() {
      var p = getPhase();
      if (p === 'day') return 0.36;
      if (p === 'sunset') return 0.32;
      return 0.27; // 星夜更轻柔克制
    }

    function updateButtonUI() {
      if (!btn) return;
      btn.classList.toggle('is-playing', isPlaying);
      btn.classList.toggle('is-muted', pref === 'off');
      btn.classList.toggle('is-armed', pref === 'on' && !isPlaying);
      btn.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
      if (pref === 'off') {
        btn.title = '海浪与海鸥声已静音（点击开启）';
      } else if (isPlaying) {
        btn.title = '微弱海浪与海鸥声播放中（点击静音）';
      } else {
        btn.title = '点击开启微弱海浪与海鸥声';
      }
    }

    function createOceanNoiseBuffer(audioCtx) {
      var sr = audioCtx.sampleRate;
      var len = Math.floor(sr * 8);
      var buffer = audioCtx.createBuffer(2, len, sr);
      var fadeLen = Math.floor(sr * 0.45);

      for (var ch = 0; ch < 2; ch++) {
        var data = buffer.getChannelData(ch);
        var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        var brown = 0;
        for (var i = 0; i < len; i++) {
          var white = Math.random() * 2 - 1;
          // Paul Kellet 粉红噪声滤波器
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          var pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
          b6 = white * 0.115926;

          brown = (brown + 0.028 * white) / 1.028;
          data[i] = Math.max(-0.92, Math.min(0.92, (pink * 0.52 + brown * 1.45) * 0.56));
        }
        // 首尾余弦交叉淡入淡出，彻底消除 8 秒循环接缝
        for (var j = 0; j < fadeLen; j++) {
          var t = j / fadeLen;
          var w = 0.5 - 0.5 * Math.cos(Math.PI * t);
          var tailIdx = len - fadeLen + j;
          data[j] = data[j] * w + data[tailIdx] * (1 - w);
        }
      }
      return buffer;
    }

    function createPanner(audioCtx, pan) {
      if (audioCtx.createStereoPanner) {
        var p = audioCtx.createStereoPanner();
        p.pan.value = pan;
        return p;
      }
      return audioCtx.createGain();
    }

    function buildGraph() {
      if (built) return;
      ctx = new AudioCtx();
      noiseBuf = createOceanNoiseBuffer(ctx);

      masterInput = ctx.createGain();
      masterInput.gain.value = 1;

      var masterWarmLP = ctx.createBiquadFilter();
      masterWarmLP.type = 'lowpass';
      masterWarmLP.frequency.value = 3400;
      masterWarmLP.Q.value = 0.5;

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;

      masterInput.connect(masterWarmLP);
      masterWarmLP.connect(masterGain);
      masterGain.connect(ctx.destination);

      // 海浪层 1：缓慢起伏的近岸主涌浪（偏左声道，约 8.7 秒一浪 + 23 秒潮汐自然起伏）
      var src1 = ctx.createBufferSource();
      src1.buffer = noiseBuf;
      src1.loop = true;

      var lp1 = ctx.createBiquadFilter();
      lp1.type = 'lowpass';
      lp1.frequency.value = 340;
      lp1.Q.value = 0.65;

      var gain1 = ctx.createGain();
      gain1.gain.value = 0.28;

      var lfo1 = ctx.createOscillator();
      lfo1.type = 'sine';
      lfo1.frequency.value = 0.115;

      var lfo1Freq = ctx.createGain();
      lfo1Freq.gain.value = 210;
      var lfo1Amp = ctx.createGain();
      lfo1Amp.gain.value = 0.14;

      var driftLfo = ctx.createOscillator();
      driftLfo.type = 'sine';
      driftLfo.frequency.value = 0.043;
      var driftFreq = ctx.createGain();
      driftFreq.gain.value = 80;

      lfo1.connect(lfo1Freq);
      lfo1Freq.connect(lp1.frequency);
      lfo1.connect(lfo1Amp);
      lfo1Amp.connect(gain1.gain);
      driftLfo.connect(driftFreq);
      driftFreq.connect(lp1.frequency);

      var pan1 = createPanner(ctx, -0.18);
      src1.connect(lp1);
      lp1.connect(gain1);
      gain1.connect(pan1);
      pan1.connect(masterInput);

      // 海浪层 2：轻柔退潮泡沫声（偏右声道、错开相位，约 12.2 秒周期）
      var src2 = ctx.createBufferSource();
      src2.buffer = noiseBuf;
      src2.loop = true;

      var bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = 620;
      bp2.Q.value = 0.55;

      var gain2 = ctx.createGain();
      gain2.gain.value = 0.14;

      var lfo2 = ctx.createOscillator();
      lfo2.type = 'sine';
      lfo2.frequency.value = 0.082;
      var lfo2Freq = ctx.createGain();
      lfo2Freq.gain.value = 230;
      var lfo2Amp = ctx.createGain();
      lfo2Amp.gain.value = 0.085;

      lfo2.connect(lfo2Freq);
      lfo2Freq.connect(bp2.frequency);
      lfo2.connect(lfo2Amp);
      lfo2Amp.connect(gain2.gain);

      var pan2 = createPanner(ctx, 0.20);
      src2.connect(bp2);
      bp2.connect(gain2);
      gain2.connect(pan2);
      pan2.connect(masterInput);

      // 海浪层 3：柔和低频海面底噪（营造开阔海岸空间感）
      var src3 = ctx.createBufferSource();
      src3.buffer = noiseBuf;
      src3.loop = true;

      var lp3 = ctx.createBiquadFilter();
      lp3.type = 'lowpass';
      lp3.frequency.value = 135;
      lp3.Q.value = 0.5;

      var gain3 = ctx.createGain();
      gain3.gain.value = 0.18;

      src3.connect(lp3);
      lp3.connect(gain3);
      gain3.connect(masterInput);

      // 远海海鸥声总线 + 开阔海面柔和回声
      gullBus = ctx.createGain();
      gullBus.gain.value = 1;

      var gullLP = ctx.createBiquadFilter();
      gullLP.type = 'lowpass';
      gullLP.frequency.value = 2650;
      gullLP.Q.value = 0.65;

      var echoDelay = ctx.createDelay(1.0);
      echoDelay.delayTime.value = 0.28;
      var echoLP = ctx.createBiquadFilter();
      echoLP.type = 'lowpass';
      echoLP.frequency.value = 1450;
      var echoFeedback = ctx.createGain();
      echoFeedback.gain.value = 0.28;

      gullBus.connect(gullLP);
      gullLP.connect(masterInput);
      gullLP.connect(echoDelay);
      echoDelay.connect(echoLP);
      echoLP.connect(echoFeedback);
      echoFeedback.connect(masterInput);
      echoFeedback.connect(echoDelay);

      var now = ctx.currentTime;
      src1.start(now, 0);
      src2.start(now, 3.9);
      src3.start(now, 1.7);
      lfo1.start(now);
      driftLfo.start(now);
      lfo2.start(now);

      built = true;
    }

    function triggerGullCry(when, panVal, pitchScale, volScale) {
      if (!ctx || !gullBus || !noiseBuf || ctx.state !== 'running') return;
      var f0 = (1460 + Math.random() * 320) * (pitchScale || 1);
      var dur = 0.44 + Math.random() * 0.18;
      var peak = 0.105 * (volScale || 1);

      var osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      var osc2 = ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.detune.value = 11;

      var osc2Gain = ctx.createGain();
      osc2Gain.gain.value = 0.26;

      // 喉部微小颤音，模拟真实海鸟声带微颤
      var vib = ctx.createOscillator();
      vib.type = 'sine';
      vib.frequency.value = 26 + Math.random() * 7;
      var vibDepth = ctx.createGain();
      vibDepth.gain.value = 16;
      vib.connect(vibDepth);
      vibDepth.connect(osc1.frequency);
      vibDepth.connect(osc2.frequency);

      // 自然拱形海鸥音高曲线（起扬 -> 滑翔 -> 轻落）
      [osc1.frequency, osc2.frequency].forEach(function (param) {
        param.setValueAtTime(f0 * 0.86, when);
        param.exponentialRampToValueAtTime(f0 * 1.16, when + 0.075);
        param.linearRampToValueAtTime(f0 * 1.07, when + 0.17);
        param.exponentialRampToValueAtTime(f0 * 0.66, when + dur);
      });

      // 共振峰带通，塑造远海微哑的鸟鸣音色而非电子嘀声
      var formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = f0 * 1.12;
      formant.Q.value = 2.6;

      // 极轻气声纹理，增加真实羽翼空气感
      var breath = ctx.createBufferSource();
      breath.buffer = noiseBuf;
      var breathBP = ctx.createBiquadFilter();
      breathBP.type = 'bandpass';
      breathBP.frequency.value = f0 * 1.25;
      breathBP.Q.value = 4.2;
      var breathGain = ctx.createGain();
      breathGain.gain.value = 0.06;

      var env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(peak, when + 0.065);
      env.gain.exponentialRampToValueAtTime(peak * 0.72, when + 0.18);
      env.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.09);

      var panner = createPanner(ctx, panVal);

      osc1.connect(formant);
      osc2.connect(osc2Gain);
      osc2Gain.connect(formant);
      breath.connect(breathBP);
      breathBP.connect(breathGain);
      breathGain.connect(env);
      formant.connect(env);
      env.connect(panner);
      panner.connect(gullBus);

      var stopAt = when + dur + 0.14;
      osc1.start(when);
      osc2.start(when);
      vib.start(when);
      breath.start(when, Math.random() * 5, dur + 0.14);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
      vib.stop(stopAt);
      osc1.onended = function () {
        try {
          osc1.disconnect();
          osc2.disconnect();
          vib.disconnect();
          breath.disconnect();
          formant.disconnect();
          env.disconnect();
          panner.disconnect();
        } catch (e) {}
      };
    }

    function playGullPhrase() {
      if (!isPlaying || !ctx || ctx.state !== 'running' || doc.hidden) return;
      var phase = getPhase();
      var baseVol = phase === 'night' ? 0.62 : (phase === 'sunset' ? 0.85 : 0.96);
      var pan = (Math.random() * 1.48) - 0.74;
      var pitch = 0.92 + Math.random() * 0.18;
      var now = ctx.currentTime + 0.05;
      var r = Math.random();

      if (r < 0.50) {
        triggerGullCry(now, pan, pitch, baseVol * (0.75 + Math.random() * 0.25));
      } else if (r < 0.85) {
        triggerGullCry(now, pan, pitch, baseVol * 0.88);
        triggerGullCry(now + 0.60 + Math.random() * 0.18, pan * 0.85, pitch * 0.94, baseVol * 0.64);
      } else {
        triggerGullCry(now, pan, pitch * 1.04, baseVol * 0.78);
        triggerGullCry(now + 0.30, pan * 0.92, pitch * 0.97, baseVol * 0.62);
        triggerGullCry(now + 0.62, pan * 0.82, pitch * 0.89, baseVol * 0.44);
      }
    }

    function scheduleNextGull(isInitial) {
      clearTimeout(gullTimer);
      if (!isPlaying || doc.hidden) return;
      var phase = getPhase();
      var delayMs;
      if (isInitial) {
        delayMs = phase === 'night' ? (3800 + Math.random() * 2400) : (2200 + Math.random() * 2000);
      } else if (phase === 'night') {
        delayMs = 18000 + Math.random() * 16000;
      } else {
        delayMs = 10000 + Math.random() * 12000;
      }
      gullTimer = setTimeout(function () {
        playGullPhrase();
        scheduleNextGull(false);
      }, delayMs);
    }

    function attachUnlockListeners() {
      doc.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
      doc.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
    }

    function removeUnlockListeners() {
      doc.removeEventListener('pointerdown', onFirstGesture, true);
      doc.removeEventListener('keydown', onFirstGesture, true);
    }

    function startAudio(fadeSec) {
      clearTimeout(suspendTimer);
      try {
        buildGraph();
      } catch (e) {
        return Promise.resolve(false);
      }
      var res = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
      // 防止部分浏览器在未交互时 resume() 永久挂起，加 400ms 超时兜底
      var guarded = Promise.race([
        Promise.resolve(res).then(function () { return true; }).catch(function () { return false; }),
        new Promise(function (resolve) { setTimeout(function () { resolve(false); }, 400); })
      ]);
      return guarded.then(function () {
        if (!ctx || ctx.state !== 'running') {
          isPlaying = false;
          updateButtonUI();
          return false;
        }
        removeUnlockListeners();
        isPlaying = true;
        var now = ctx.currentTime;
        var tc = Math.max(0.18, (fadeSec || 1.6) / 3);
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(targetMasterGain(), now, tc);
        scheduleNextGull(true);
        updateButtonUI();
        return true;
      });
    }

    function pauseAudio(fadeSec) {
      clearTimeout(gullTimer);
      clearTimeout(suspendTimer);
      isPlaying = false;
      updateButtonUI();
      if (!ctx || !masterGain) return;
      var now = ctx.currentTime;
      var tc = Math.max(0.06, (fadeSec || 0.35) / 3);
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(0.0001, now, tc);
      suspendTimer = setTimeout(function () {
        if (!isPlaying && ctx && ctx.state === 'running') {
          ctx.suspend().catch(function () {});
        }
      }, Math.round((fadeSec || 0.35) * 1000) + 140);
    }

    function onFirstGesture(e) {
      if (pref !== 'on' || isPlaying) {
        removeUnlockListeners();
        return;
      }
      // 若用户直接点了声音按钮本身，交给按钮 click 事件统一处理，避免二次触发
      if (btn && e.target && btn.contains(e.target)) return;
      removeUnlockListeners();
      startAudio(2.0);
    }

    if (btn) {
      btn.addEventListener('click', function () {
        removeUnlockListeners();
        if (isPlaying) {
          pref = 'off';
          savePref('off');
          pauseAudio(0.4);
        } else {
          pref = 'on';
          savePref('on');
          startAudio(1.2);
        }
      });
    }

    // 切换白天/黄昏/星夜时平滑调整海浪音量与海鸥频率
    win.addEventListener('bt-world-change', function () {
      if (!isPlaying || !ctx || !masterGain || ctx.state !== 'running') return;
      masterGain.gain.setTargetAtTime(targetMasterGain(), ctx.currentTime, 0.55);
    });

    // 切换浏览器标签页时柔和淡出静音，切回时自动恢复
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) {
        if (isPlaying) pauseAudio(0.35);
      } else if (pref === 'on' && built) {
        startAudio(1.2);
      }
    });

    // 跨标签页同步静音偏好
    win.addEventListener('storage', function (e) {
      if (e.key !== STORAGE_KEY) return;
      pref = loadPref();
      if (pref === 'off' && isPlaying) pauseAudio(0.35);
      else if (pref === 'on' && !isPlaying) attachUnlockListeners();
      updateButtonUI();
    });

    win.__btAudio = {
      getState: function () {
        return { pref: pref, playing: isPlaying, ctxState: ctx ? ctx.state : 'idle', phase: getPhase() };
      },
      toggle: function () { if (btn) btn.click(); },
      triggerGull: function () { playGullPhrase(); }
    };

    updateButtonUI();
    if (pref === 'on') {
      attachUnlockListeners();
      // 若浏览器已具备用户激活态（例如站内点击跳转进入），自动平滑淡入；否则零报错等待首次轻触
      if (navigator.userActivation && navigator.userActivation.hasBeenActive) {
        startAudio(2.0);
      }
    }
  }

  function boot() {
    cleanupLegacySW();
    [initPixelOcean, initOceanAudio, initSplitTitle, initClock, initMottoAndMood, initHeroCanvas, initVinylAndCheer, initFilters, initTagsArchive, initLogAndPlan, initActivityChart, initPostReader, initGiscus, initQuickPeek, initTilt, initLiquidGlass, initNavSlider, initMagneticAndRipple, initLinkPrefetch, initVisitBeacon, initReveal]
      .forEach(function (fn) {
        try { fn(); } catch (err) { if (win.console) console.warn('[bento]', fn.name, err); }
      });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
