/* ==========================================================================
 * editor.js — pzqy 站内可视化编辑引擎（纯前端直连 GitHub REST API）
 * Token 仅保存在当前浏览器 localStorage，绝不写入仓库代码
 * ========================================================================== */
(function () {
  'use strict';

  var REPO_OWNER = '1pzq';
  var REPO_NAME  = '1pzq.github.io';
  var BRANCH     = 'master';
  var TOKEN_KEY  = 'pzqy-gh-token';

  var doc = document;
  var win = window;
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* ------------------------------------------------------------
   * UTF-8 Safe Base64 编解码
   * ---------------------------------------------------------- */
  function toBase64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function fromBase64(b64) {
    var bin = atob((b64 || '').replace(/\n/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  /* ------------------------------------------------------------
   * Toast 提示
   * ---------------------------------------------------------- */
  function toast(msg, type) {
    var el = $('#bt-toast');
    if (!el) {
      el = doc.createElement('div');
      el.id = 'bt-toast';
      el.className = 'bt-toast';
      doc.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = 'bt-toast is-show' + (type ? ' is-' + type : '');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('is-show'); }, 3600);
  }

  /* ------------------------------------------------------------
   * GitHub Token 管理弹窗
   * ---------------------------------------------------------- */
  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
  }
  function setToken(t) {
    try {
      if (t) localStorage.setItem(TOKEN_KEY, t.trim());
      else localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }

  function ensureToken(onReady) {
    var existing = getToken();
    if (existing) { onReady(existing); return; }
    openTokenModal(onReady);
  }

  function openTokenModal(onSaved) {
    var modal = $('#bt-token-modal');
    if (!modal) {
      modal = doc.createElement('div');
      modal.id = 'bt-token-modal';
      modal.className = 'bt-peek-backdrop';
      modal.innerHTML =
        '<div class="bt-peek-sheet bt-token-sheet" role="dialog" aria-modal="true">' +
          '<button type="button" class="bt-peek-close" id="bt-token-close" aria-label="关闭"><i class="fa fa-times"></i></button>' +
          '<p class="bt-kicker" style="margin-bottom:6px;">GITHUB AUTHORIZATION</p>' +
          '<h2 class="bt-peek-title" style="font-size:22px;">连接你的 GitHub 仓库</h2>' +
          '<p class="bt-peek-para" style="margin:10px 0 14px;">Token 仅保存在你当前浏览器的本地存储中，用于直接提交修改到 <code>' + REPO_OWNER + '/' + REPO_NAME + '</code>，不会上传至任何第三方服务器。</p>' +
          '<ol class="bt-token-steps">' +
            '<li>打开 <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub Token 创建页 ↗</a></li>' +
            '<li>Repository access 选择 <strong>Only select repositories</strong> → 勾选 <code>1pzq.github.io</code></li>' +
            '<li>Repository permissions 中将 <strong>Contents</strong> 设为 <strong>Read and write</strong>，生成后粘贴到下方</li>' +
          '</ol>' +
          '<input type="password" id="bt-token-input" class="bt-field-input" placeholder="粘贴 github_pat_... 或 ghp_..." autocomplete="off">' +
          '<div class="bt-peek-actions" style="margin-top:18px;">' +
            '<button type="button" class="bt-btn-primary" id="bt-token-save">保存并开启编辑</button>' +
            '<button type="button" class="bt-btn-ghost" id="bt-token-clear">清除已存 Token</button>' +
          '</div>' +
        '</div>';
      doc.body.appendChild(modal);

      $('#bt-token-close', modal).addEventListener('click', function () { modal.classList.remove('is-open'); });
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('is-open'); });
      $('#bt-token-clear', modal).addEventListener('click', function () {
        setToken('');
        $('#bt-token-input', modal).value = '';
        toast('已清除本地 Token');
      });
    }
    var input = $('#bt-token-input', modal);
    input.value = getToken();
    var saveBtn = $('#bt-token-save', modal);
    saveBtn.onclick = function () {
      var val = input.value.trim();
      if (!val) { toast('请先粘贴 GitHub Token', 'error'); return; }
      setToken(val);
      modal.classList.remove('is-open');
      toast('已连接 GitHub，编辑模式已解锁 ✨', 'ok');
      if (onSaved) onSaved(val);
    };
    requestAnimationFrame(function () { modal.classList.add('is-open'); input.focus(); });
  }

  /* ------------------------------------------------------------
   * GitHub Contents API 封装
   * ---------------------------------------------------------- */
  function ghRequest(endpoint, opts) {
    var token = getToken();
    if (!token) return Promise.reject(new Error('未配置 GitHub Token'));
    var headers = {
      'Accept': 'application/vnd.github+json',
      'Authorization': 'Bearer ' + token
    };
    if (opts && opts.body) headers['Content-Type'] = 'application/json';
    return fetch('https://api.github.com/repos/' + REPO_OWNER + '/' + REPO_NAME + endpoint, Object.assign({ headers: headers }, opts || {}))
      .then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok) throw new Error(data.message || ('HTTP ' + res.status));
          return data;
        });
      });
  }

  function ghGetFile(path) {
    var encoded = path.split('/').map(encodeURIComponent).join('/');
    return ghRequest('/contents/' + encoded + '?ref=' + BRANCH + '&_=' + Date.now())
      .then(function (d) { return { sha: d.sha, content: fromBase64(d.content), path: d.path }; });
  }

  function ghPutFile(path, content, message, sha) {
    var encoded = path.split('/').map(encodeURIComponent).join('/');
    var payload = { message: message, content: toBase64(content), branch: BRANCH };
    if (sha) payload.sha = sha;
    return ghRequest('/contents/' + encoded, { method: 'PUT', body: JSON.stringify(payload) });
  }

  function nowStamp() {
    var d = new Date();
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function yq(s) {
    return '"' + String(s || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ') + '"';
  }

  /* 自动向 _data/changelog.yml 顶部追加一条更新日志 */
  function appendChangelog(type, title, path, note) {
    var entry =
      '- date: ' + yq(nowStamp()) + '\n' +
      '  type: ' + type + '\n' +
      '  title: ' + yq(title) + '\n' +
      '  path: ' + yq(path) + '\n' +
      '  note: ' + yq(note) + '\n\n';
    return ghGetFile('_data/changelog.yml').then(function (file) {
      var old = file.content;
      var idx = old.search(/^- date:/m);
      var updated = idx >= 0 ? (old.slice(0, idx) + entry + old.slice(idx)) : (old.trim() + '\n\n' + entry);
      return ghPutFile('_data/changelog.yml', updated, 'Log: ' + title, file.sha);
    }).catch(function () { /* 日志写入失败不影响主保存 */ });
  }

  /* ============================================================
   * 模块 1：Plan 计划表站内可视化编辑
   * ========================================================== */
  function initPlanEditor() {
    var editBtn = $('#bt-plan-edit-toggle');
    var grid = $('#bt-plan-grid');
    if (!editBtn || !grid) return;

    var toolbar = $('#bt-plan-editor-bar');
    var addBtn = $('#bt-plan-add-btn');
    var saveBtn = $('#bt-plan-save-btn');
    var tokenBtn = $('#bt-plan-token-btn');
    var editing = false;
    var plans = [];

    function readInitialPlans() {
      plans = $$('.bt-plan-card', grid).map(function (card) {
        return {
          title: card.getAttribute('data-plan-title') || '',
          category: card.getAttribute('data-plan-cat') || '计划',
          status: card.getAttribute('data-plan-status') || 'todo',
          progress: parseInt(card.getAttribute('data-plan-prog') || '0', 10) || 0,
          target: card.getAttribute('data-plan-target') || '',
          note: card.getAttribute('data-plan-note') || ''
        };
      });
    }

    function updateOverallBar() {
      var total = plans.length;
      var sum = plans.reduce(function (acc, it) { return acc + (Number(it.progress) || 0); }, 0);
      var avg = total ? Math.round(sum / total) : 0;
      var numEl = $('.bt-plan-overall-num');
      var fillEl = $('.bt-plan-bar-fill');
      if (numEl) numEl.textContent = avg + '%';
      if (fillEl) fillEl.style.width = avg + '%';
    }

    function renderEditable() {
      grid.innerHTML = '';
      plans.forEach(function (item, idx) {
        var card = doc.createElement('article');
        card.className = 'bt-tile bt-plan-card bt-plan-editing bt-plan-' + item.status;
        card.innerHTML =
          '<div class="bt-plan-card-head">' +
            '<select class="bt-inline-select" data-k="status">' +
              '<option value="doing"' + (item.status === 'doing' ? ' selected' : '') + '>🟢 进行中</option>' +
              '<option value="todo"'  + (item.status === 'todo'  ? ' selected' : '') + '>🕒 待开启</option>' +
              '<option value="done"'  + (item.status === 'done'  ? ' selected' : '') + '>✅ 已完成</option>' +
            '</select>' +
            '<div class="bt-plan-edit-right">' +
              '<input type="text" class="bt-inline-mini" data-k="category" value="' + item.category.replace(/"/g, '&quot;') + '" placeholder="分类">' +
              '<button type="button" class="bt-icon-del" data-del="' + idx + '" title="删除此计划"><i class="fa fa-trash-o"></i></button>' +
            '</div>' +
          '</div>' +
          '<input type="text" class="bt-inline-title" data-k="title" value="' + item.title.replace(/"/g, '&quot;') + '" placeholder="输入计划标题…">' +
          '<textarea class="bt-inline-note" data-k="note" rows="2" placeholder="简短备注或执行思路…">' + item.note + '</textarea>' +
          '<div class="bt-plan-card-foot">' +
            '<div class="bt-plan-prog-row">' +
              '<input type="text" class="bt-inline-mini" data-k="target" value="' + item.target.replace(/"/g, '&quot;') + '" placeholder="目标时间如 2026.12">' +
              '<span class="bt-plan-pct">' + item.progress + '%</span>' +
            '</div>' +
            '<input type="range" class="bt-range" data-k="progress" min="0" max="100" step="5" value="' + item.progress + '">' +
          '</div>';

        card.addEventListener('input', function (e) {
          var k = e.target.getAttribute('data-k');
          if (!k) return;
          if (k === 'progress') {
            item.progress = parseInt(e.target.value, 10) || 0;
            $('.bt-plan-pct', card).textContent = item.progress + '%';
            if (item.progress === 100 && item.status !== 'done') {
              item.status = 'done';
              $('select[data-k="status"]', card).value = 'done';
            }
            updateOverallBar();
          } else {
            item[k] = e.target.value;
          }
        });
        $('select[data-k="status"]', card).addEventListener('change', function (e) {
          item.status = e.target.value;
          if (item.status === 'done' && item.progress < 100) {
            item.progress = 100;
            $('input[data-k="progress"]', card).value = 100;
            $('.bt-plan-pct', card).textContent = '100%';
            updateOverallBar();
          }
        });
        $('[data-del]', card).addEventListener('click', function () {
          plans.splice(idx, 1);
          renderEditable();
          updateOverallBar();
        });
        grid.appendChild(card);
      });
    }

    function toPlansYaml() {
      var lines = [
        '# ==========================================================================',
        '# 个人计划表数据（支持在 /plan/ 页面直接可视化编辑保存）',
        '# ==========================================================================',
        ''
      ];
      plans.forEach(function (it) {
        if (!it.title.trim()) return;
        lines.push('- title: ' + yq(it.title.trim()));
        lines.push('  category: ' + yq(it.category.trim() || '计划'));
        lines.push('  status: ' + (it.status || 'todo'));
        lines.push('  progress: ' + (Number(it.progress) || 0));
        lines.push('  target: ' + yq(it.target.trim() || '持续推进'));
        lines.push('  note: ' + yq(it.note.trim()));
        lines.push('');
      });
      return lines.join('\n');
    }

    editBtn.addEventListener('click', function () {
      if (editing) {
        win.location.reload();
        return;
      }
      ensureToken(function () {
        readInitialPlans();
        editing = true;
        editBtn.innerHTML = '<i class="fa fa-times"></i><span>退出编辑</span>';
        if (toolbar) toolbar.classList.add('is-show');
        renderEditable();
      });
    });

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        plans.unshift({ title: '', category: '新目标', status: 'doing', progress: 10, target: '2026.12', note: '' });
        renderEditable();
        updateOverallBar();
        var firstInput = $('.bt-inline-title', grid);
        if (firstInput) firstInput.focus();
      });
    }

    if (tokenBtn) {
      tokenBtn.addEventListener('click', function () { openTokenModal(); });
    }

    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var origHtml = saveBtn.innerHTML;
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fa fa-spinner fa-spin"></i><span>正在同步到 GitHub…</span>';
        ghGetFile('_data/plans.yml')
          .then(function (file) {
            return ghPutFile('_data/plans.yml', toPlansYaml(), 'Update plans via web editor', file.sha);
          })
          .then(function () {
            toast('✅ 计划表已保存到 GitHub，约 1 分钟后全网生效！', 'ok');
          })
          .catch(function (err) {
            toast('❌ 保存失败：' + err.message, 'error');
          })
          .finally(function () {
            saveBtn.disabled = false;
            saveBtn.innerHTML = origHtml;
          });
      });
    }
  }

  /* ============================================================
   * 模块 2：Studio 在线写作 / 改文工作台 (/studio/)
   * ========================================================== */
  function formatCodeLines(lang, codeLines) {
    var expanded = codeLines.map(function (l) { return l.replace(/\t/g, '    ').replace(/\s+$/, ''); });
    while (expanded.length && expanded[0] === '') expanded.shift();
    while (expanded.length && expanded[expanded.length - 1] === '') expanded.pop();
    if (!expanded.length) return [];

    // 去除公共多余前导缩进 (dedent)
    var minIndent = Infinity;
    expanded.forEach(function (l) {
      if (!l.trim()) return;
      var m = l.match(/^ */);
      if (m && m[0].length < minIndent) minIndent = m[0].length;
    });
    if (minIndent > 0 && minIndent < Infinity) {
      expanded = expanded.map(function (l) { return l.slice(minIndent); });
    }

    var text = expanded.join('\n').replace(/\n{3,}/g, '\n\n');
    if (/^jsonc?$/i.test(lang)) {
      try { text = JSON.stringify(JSON.parse(text), null, 2); } catch (e) {}
    }
    return text.split('\n');
  }

  function fixMarkdownBlankLines(md) {
    var lines = md.replace(/\r\n/g, '\n').split('\n');
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i], s = l.trim();
      if (s.indexOf('```') === 0) {
        var lang = s.slice(3).trim();
        var buf = [];
        i++;
        while (i < lines.length && lines[i].trim().indexOf('```') !== 0) {
          buf.push(lines[i]);
          i++;
        }
        if (out.length && out[out.length - 1].trim() !== '') out.push('');
        out.push('```' + lang);
        Array.prototype.push.apply(out, formatCodeLines(lang, buf));
        out.push('```');
        if (i + 1 < lines.length && lines[i + 1].trim() !== '') out.push('');
        continue;
      }
      if (/^#{1,6}\s+/.test(s)) {
        if (out.length && out[out.length - 1].trim() !== '') out.push('');
        out.push(l.replace(/\s+$/, ''));
        if (i + 1 < lines.length && lines[i + 1].trim() !== '') out.push('');
        continue;
      }
      if (out.length && out[out.length - 1].trim().indexOf('>') === 0 && s !== '' && s.indexOf('>') !== 0) {
        out.push('');
      }
      // 修复误带空格的加粗语法 & 自动规范 ../img/ 图片路径
      var fixed = l.replace(/\s+$/, '')
        .replace(/(!\[[^\]]*\]\()(?:\.\.\/)+img\//g, '$1/img/')
        .replace(/(!\[[^\]]*\]\()img\//g, '$1/img/')
        .replace(/\*\*\s+([^*`]+?)\*\*|\*\*([^*`]+?)\s+\*\*/g, function (_, a, b) {
          return '**' + (a || b).trim() + '**';
        });
      out.push(fixed);
    }
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  function initStudio() {
    var root = $('#bt-studio');
    if (!root) return;

    var listEl = $('#st-post-list');
    var newBtn = $('#st-new-btn');
    var formatBtn = $('#st-format-btn');
    var authBtn = $('#st-auth-btn');
    var saveBtn = $('#st-save-btn');
    var titleEl = $('#st-title');
    var subEl = $('#st-subtitle');
    var dateEl = $('#st-date');
    var tagsEl = $('#st-tags');
    var noteEl = $('#st-note');
    var bodyEl = $('#st-body');
    var pathEl = $('#st-file-path');

    var currentSha = null;
    var currentPath = '';
    var isNewPost = true;

    function todayStr() {
      var d = new Date();
      function p(n) { return n < 10 ? '0' + n : '' + n; }
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    }

    function resetNew() {
      currentSha = null;
      currentPath = '';
      isNewPost = true;
      titleEl.value = '';
      subEl.value = '';
      dateEl.value = todayStr();
      tagsEl.value = '随笔';
      noteEl.value = '';
      bodyEl.value = '## 前言\n\n在这里开始写作……\n';
      pathEl.textContent = '新建文章（发布时自动生成 _posts/YYYY-MM-DD-标题.md）';
      $$('.st-post-item', listEl).forEach(function (i) { i.classList.remove('is-active'); });
    }

    function parseFrontMatter(raw) {
      var res = { title: '', subtitle: '', date: todayStr(), tags: '', body: raw };
      var m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
      if (!m) return res;
      var fm = m[1];
      res.body = m[2].trim();
      var tm = fm.match(/^title:\s*(.*)$/m);
      if (tm) res.title = tm[1].trim().replace(/^["']|["']$/g, '');
      var sm = fm.match(/^subtitle:\s*(.*)$/m);
      if (sm) res.subtitle = sm[1].trim().replace(/^["']|["']$/g, '');
      var dm = fm.match(/^date:\s*(\d{4}-\d{1,2}-\d{1,2})/m);
      if (dm) res.date = dm[1];
      var tagLines = [];
      var inTags = false;
      fm.split('\n').forEach(function (line) {
        if (/^tags:/.test(line)) {
          inTags = true;
          var inline = line.replace(/^tags:\s*/, '').trim();
          if (inline.indexOf('[') === 0) {
            inline.replace(/[\[\]]/g, '').split(',').forEach(function (t) { if (t.trim()) tagLines.push(t.trim()); });
            inTags = false;
          }
        } else if (inTags && /^\s*-\s+/.test(line)) {
          tagLines.push(line.replace(/^\s*-\s+/, '').trim());
        } else if (inTags && line.trim() !== '') {
          inTags = false;
        }
      });
      res.tags = tagLines.join(', ');
      return res;
    }

    function loadPostList() {
      listEl.innerHTML = '<p class="bt-toc-empty">正在从 GitHub 拉取文章列表…</p>';
      ghRequest('/contents/_posts?ref=' + BRANCH + '&_=' + Date.now())
        .then(function (files) {
          listEl.innerHTML = '';
          files.filter(function (f) { return f.name.endsWith('.md'); })
            .sort(function (a, b) { return b.name.localeCompare(a.name); })
            .forEach(function (f) {
              var btn = doc.createElement('button');
              btn.type = 'button';
              btn.className = 'st-post-item';
              btn.textContent = f.name.replace(/\.md$/, '');
              btn.addEventListener('click', function () {
                $$('.st-post-item', listEl).forEach(function (i) { i.classList.remove('is-active'); });
                btn.classList.add('is-active');
                toast('正在载入 ' + f.name + '…');
                ghGetFile(f.path).then(function (file) {
                  var parsed = parseFrontMatter(file.content);
                  currentSha = file.sha;
                  currentPath = file.path;
                  isNewPost = false;
                  titleEl.value = parsed.title;
                  subEl.value = parsed.subtitle;
                  dateEl.value = parsed.date;
                  tagsEl.value = parsed.tags;
                  noteEl.value = '';
                  bodyEl.value = parsed.body;
                  pathEl.textContent = '正在编辑：' + file.path;
                }).catch(function (err) { toast('读取失败：' + err.message, 'error'); });
              });
              listEl.appendChild(btn);
            });
        })
        .catch(function (err) {
          listEl.innerHTML = '<p class="bt-toc-empty">请先点击上方「连接 GitHub」授权后拉取文章列表</p>';
        });
    }

    newBtn.addEventListener('click', resetNew);
    if (formatBtn) {
      formatBtn.addEventListener('click', function () {
        bodyEl.value = fixMarkdownBlankLines(bodyEl.value);
        toast('✨ 已自动整理代码块缩进与 Markdown 排版！', 'ok');
      });
    }
    authBtn.addEventListener('click', function () {
      openTokenModal(function () { loadPostList(); });
    });

    saveBtn.addEventListener('click', function () {
      ensureToken(function () {
        var title = titleEl.value.trim();
        if (!title) { toast('请先填写文章标题', 'error'); titleEl.focus(); return; }
        var d = dateEl.value.trim() || todayStr();
        var sub = subEl.value.trim();
        var tags = tagsEl.value.split(/[,，]/).map(function (s) { return s.trim(); }).filter(Boolean);
        var cleanBody = fixMarkdownBlankLines(bodyEl.value);
        var fm = ['---', 'title: ' + title];
        if (sub) fm.push('subtitle: ' + sub);
        fm.push('date: ' + d);
        if (tags.length) {
          fm.push('tags:');
          tags.forEach(function (t) { fm.push('  - ' + t); });
        }
        fm.push('---', '');
        var fullMd = fm.join('\n') + '\n' + cleanBody;

        var targetPath = currentPath;
        if (!targetPath) {
          var slug = title.replace(/\s+/g, '-').replace(/[\\/:*?"<>|]/g, '');
          targetPath = '_posts/' + d + '-' + slug + '.md';
        }
        var note = noteEl.value.trim() || (isNewPost ? '在线发布新文章' : '在线修订文章内容');

        var origHtml = saveBtn.innerHTML;
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fa fa-spinner fa-spin"></i><span>发布中…</span>';

        ghPutFile(targetPath, fullMd, (isNewPost ? 'New post: ' : 'Update post: ') + title, currentSha)
          .then(function (res) {
            currentSha = res.content && res.content.sha ? res.content.sha : currentSha;
            currentPath = targetPath;
            var logType = isNewPost ? 'new' : 'update';
            isNewPost = false;
            pathEl.textContent = '已保存：' + targetPath;
            return appendChangelog(logType, title, targetPath, note);
          })
          .then(function () {
            toast('🎉 已发布到 GitHub 并写入更新日志，约 1 分钟后生效！', 'ok');
            loadPostList();
          })
          .catch(function (err) {
            toast('❌ 发布失败：' + err.message, 'error');
          })
          .finally(function () {
            saveBtn.disabled = false;
            saveBtn.innerHTML = origHtml;
          });
      });
    });

    resetNew();
    if (getToken()) loadPostList();
  }

  function boot() {
    initPlanEditor();
    initStudio();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
