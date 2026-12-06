/* ============================================================
   luyixs · 站点逻辑（原生 JS，无依赖）
   ============================================================ */
(function () {
  'use strict';

  var S = window.SITE;
  var P = window.SITE_PROJECTS;
  var projects = P.core;
  var byId = {};
  projects.forEach(function (p) { byId[p.id] = p; });

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };
  var VIEWS = ['home', 'projects', 'project', 'capability', 'tracks', 'method', 'about'];
  var PAGES = [
    { id: 'home', t: '首页', d: '自述 · 项目 · 三条线' },
    { id: 'projects', t: '项目', d: '12 个核心项目 + 14 项工程实践' },
    { id: 'capability', t: '能力', d: 'Agent 运行时的机制落点' },
    { id: 'tracks', t: '三条线', d: '问答 / 问数 / 协作' },
    { id: 'method', t: '做法', d: '开发约束 · 版本门禁 · 复盘' },
    { id: 'about', t: '关于', d: '经历 · 常问问题 · 技术栈' }
  ];
  var state = { q: '', cat: 'all', layout: 'grid', cap: 0, pendingCap: null };
  var toastTimer = null;

  /* ---------------- 基础 ---------------- */
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }
  function projectHref(id) { return '#/project/' + id; }
  function catLabel(id) {
    for (var i = 0; i < S.categories.length; i++) if (S.categories[i].id === id) return S.categories[i].label;
    return id;
  }
  function statusClass(s) { return s === 'live' ? 'live' : s === 'wip' ? 'wip' : 'research'; }
  function joinText(arr) { return arr.map(function (x) { return esc(x); }).join('、'); }

  /* ---------------- 动效 ---------------- */
  var io = null;
  function initReveal() {
    if (!('IntersectionObserver' in window)) {
      $$('.reveal').forEach(function (el) { el.classList.add('in'); });
      return;
    }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    observeReveals();
  }
  function observeReveals() {
    var list = $$('.reveal:not(.in)');
    if (!io) { list.forEach(function (el) { el.classList.add('in'); }); return; }
    list.forEach(function (el) { io.observe(el); });
  }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(el) {
    var raw = el.getAttribute('data-num') || el.textContent;
    var m = /^([\d,]+)$/.exec(raw.replace(/\s/g, ''));
    if (!m || reduced) { el.textContent = raw; return; }
    var target = parseInt(m[1].replace(/,/g, ''), 10);
    var plain = raw.indexOf(',') === -1;
    var start = null, dur = 900;
    function fmt(n) {
      return plain ? String(n) : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function runCounters(root) {
    $$('[data-num]', root).forEach(countUp);
  }

  /* ---------------- 卡片 ---------------- */
  function projectCard(p, i) {
    return '<a class="pcard" href="' + projectHref(p.id) + '" style="--i:' + (i || 0) + '">' +
      '<div class="pc-top"><span class="pc-name">' + esc(p.name) + '</span>' +
      '<span class="pc-status"><i class="status-mark ' + statusClass(p.status) + '"></i>' + esc(p.statusText) + '</span></div>' +
      '<p class="pc-title">' + esc(p.title) + '</p>' +
      '<p class="pc-desc">' + esc(p.desc) + '</p>' +
      '<div class="pc-foot">' +
      '<span class="tag">' + esc(catLabel(p.category)) + '</span>' +
      (window.SiteDemo && window.SiteDemo.has(p.id) ? '<span class="tag tag-demo">可试</span>' : '') +
      '<span class="tag">' + esc(p.period) + '</span>' +
      '<span class="tag">' + joinText(p.stack.slice(0, 3)) + '</span></div>' +
      '</a>';
  }
  function miniCard(m) {
    return '<div class="mini-card"><h4>' + esc(m.t) + '</h4><p>' + esc(m.d) + '</p>' +
      '<div class="mc-foot">' + esc(m.kind) + ' · ' + esc(m.s) + '</div></div>';
  }
  function flowRow(flow) {
    return '<div class="flow-box"><div class="flow-row">' + flow.map(function (f) {
      return '<div class="flow-node"><div class="fn-k">' + esc(f.k) + '</div>' +
        '<div class="fn-t">' + esc(f.t) + '</div><div class="fn-d">' + esc(f.d) + '</div></div>';
    }).join('') + '</div></div>';
  }

  /* ---------------- 首页 ---------------- */
  function renderHome() {
    $('#heroFacts').innerHTML = S.heroFacts.map(function (f) {
      return '<li><span class="hf-num" data-num="' + esc(f.num) + '">0</span>' +
        '<span class="hf-label">' + esc(f.label) + '</span>' +
        '<span class="hf-note">' + esc(f.note) + '</span></li>';
    }).join('');

    $('#featuredProjects').innerHTML = projects.filter(function (p) { return p.featured; })
      .map(function (p, i) { return projectCard(p, i); }).join('');

    $('#homeTracks').innerHTML = S.tracks.map(function (t) {
      return '<a class="track-card" href="#/tracks" data-nav="tracks" style="color:' + t.color + '">' +
        '<span class="tk-bar" aria-hidden="true"></span>' +
        '<h3>' + esc(t.key) + '</h3>' +
        '<p>' + esc(t.short) + '</p>' +
        '<div class="tk-foot">' + joinText(t.tags.slice(0, 3)) + '</div>' +
        '<div class="tk-arrow">看链路 →</div></a>';
    }).join('');

    $('#homeRules').innerHTML = S.ironRules.slice(0, 4).map(function (r, i) {
      return '<div class="rule-item"><span class="rule-n">' + (i + 1) + '</span>' +
        '<div><h4>' + esc(r.t) + '</h4></div><p>' + esc(r.d) + '</p></div>';
    }).join('');

    runCounters($('#view-home'));
  }

  /* ---------------- 项目清单 ---------------- */
  function filteredProjects() {
    var q = state.q.trim().toLowerCase();
    return projects.filter(function (p) {
      if (state.cat !== 'all' && p.category !== state.cat) return false;
      if (!q) return true;
      var hay = [p.name, p.title, p.desc, p.summary, p.role, catLabel(p.category)]
        .concat(p.tracks, p.stack, p.features.map(function (f) { return f.t + ' ' + f.d; })).join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }
  function renderProjectList() {
    var list = filteredProjects();
    var box = $('#allProjects');
    box.className = 'card-grid' + (state.layout === 'list' ? ' list-mode' : '');
    box.innerHTML = list.length
      ? list.map(function (p, i) { return projectCard(p, i); }).join('')
      : '<div class="empty-state">没有匹配的项目。换个词，或者把筛选清掉。</div>';
    $('#resultMeta').textContent = list.length + ' 个项目' +
      (state.q ? ' · 「' + state.q + '」' : '') +
      (state.cat !== 'all' ? ' · ' + catLabel(state.cat) : '');
  }
  function renderProjects() {
    $('#filterChips').innerHTML = S.categories.map(function (c) {
      return '<button type="button" class="chip' + (c.id === state.cat ? ' active' : '') +
        '" data-cat="' + c.id + '">' + esc(c.label) + '</button>';
    }).join('');
    $$('#filterChips .chip').forEach(function (btn) {
      btn.addEventListener('click', function () { state.cat = btn.dataset.cat; renderProjects(); });
    });
    $$('.view-switch button').forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        state.layout = btn.dataset.layout;
        $$('.view-switch button').forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderProjectList();
      });
    });
    $$('.view-switch button').forEach(function (b) { b.classList.toggle('active', b.dataset.layout === state.layout); });
    var input = $('#projectSearch');
    if (!input.dataset.bound) {
      input.dataset.bound = '1';
      input.addEventListener('input', function () { state.q = input.value; renderProjectList(); });
    }
    input.value = state.q;
    $('#miniProjects').innerHTML = P.mini.map(miniCard).join('');
    renderProjectList();
  }

  /* ---------------- 项目详情 ---------------- */
  function renderProject(id) {
    var p = byId[id];
    var root = $('#projectDetail');
    if (!p) {
      root.innerHTML = '<div class="page-head"><h1>没这个项目</h1>' +
        '<p class="lead">编号对不上，回项目清单看看。</p>' +
        '<a class="more" href="#/projects">返回项目清单 →</a></div>';
      return;
    }
    var metrics = p.metrics.map(function (m) {
      return '<span>' + esc(m.num) + '　' + esc(m.label) + '</span>';
    }).join('');
    var related = p.related.filter(function (r) { return byId[r]; }).map(function (r) {
      return '<a href="' + projectHref(r) + '">' + esc(byId[r].name) + '</a>';
    }).join('');

    var secs = [
      { id: 'demo', label: '试一下', title: '先点一遍', intro: '离线演示：数据和数字是预置的，结构、口径、步骤是真的。' },
      { id: 'features', label: '功能', title: '做了哪些功能', intro: '按模块写，标出哪一步交给了模型。' },
      { id: 'arch', label: '链路', title: '数据怎么走', intro: '从输入到输出的关键几步，以及当时为什么这么取舍。' },
      { id: 'ai', label: '模型位置', title: '模型在哪一步', intro: '哪些交给模型，哪些交给规则和解析器，理由是什么。' },
      { id: 'govern', label: '验收', title: '怎么验收、怎么回滚', intro: '让功能不止于「跑起来了」的那些规矩。' },
      { id: 'desens', label: '脱敏', title: '隐去了什么', intro: '这一页拿掉了哪些信息，为什么可以公开。' }
    ];

    var featuresHTML = p.features.map(function (f) {
      return '<div class="feature-item"><h4>' + esc(f.t) +
        (f.ai ? '<em class="ai-flag">模型介入</em>' : '') + '</h4><p>' + esc(f.d) + '</p></div>';
    }).join('');

    var archHTML = flowRow(p.flow) + '<p class="arch-note">' + esc(p.archNote) + '</p>' +
      '<p class="stack-line">用到：' + joinText(p.stack) + '</p>';

    var aiHTML = p.aiInserts.map(function (a) {
      return '<div class="ai-insert"><span class="ai-step">' + esc(a.step) + '</span>' +
        '<div><h4>' + esc(a.t) + '</h4><p>' + esc(a.d) + '</p></div></div>';
    }).join('');

    var governHTML = p.govern.map(function (g) {
      return '<div class="govern-item"><b>' + esc(g.k) + '</b><span>' + esc(g.v) + '</span></div>';
    }).join('');

    var desensHTML = '<p class="desens-box">' + esc(p.desens) + '</p>' +
      '<p class="arch-note">全站统一：企业名、客户信息、联系方式、内网地址、真实业务编号和凭据一律不出现；量化指标都是聚合后的效果数据。' +
      '细节在<a href="#/about" data-nav="about">关于页</a>。</p>';

    var demoHTML = window.SiteDemo && window.SiteDemo.has(p.id)
      ? '<div class="demo-wrap">' + window.SiteDemo.html(p.id) + '</div>'
      : '<p class="arch-note">这个项目没做演示。</p>';
    var bodies = { demo: demoHTML, features: featuresHTML, arch: archHTML, ai: aiHTML, govern: governHTML, desens: desensHTML };

    root.innerHTML = '<a class="detail-back" href="#/projects" data-nav="projects">← 项目清单</a>' +
      '<div class="detail-hero"><p class="dh-code">' + esc(catLabel(p.category)) + '　·　' +
      esc(p.period) + '　·　' + esc(p.role) + '</p>' +
      '<h1>' + esc(p.name) + '</h1><p class="dh-sub">' + esc(p.title) + '</p>' +
      '<p class="dh-desc">' + esc(p.summary) + '</p></div>' +
      '<div class="detail-metrics">' + metrics + '</div>' +
      '<div class="detail-layout"><aside class="detail-toc"><div class="toc-title">这一页</div>' +
      secs.map(function (s, i) {
        return '<button type="button" data-sec="' + s.id + '" class="' + (i === 0 ? 'active' : '') + '">' + esc(s.label) + '</button>';
      }).join('') +
      '<div class="related"><div class="toc-title">相关项目</div>' + related + '</div></aside>' +
      '<div class="detail-content">' + secs.map(function (s, i) {
        return '<section class="detail-section' + (i === 0 ? ' active' : '') + '" id="sec-' + s.id + '">' +
          '<h2>' + esc(s.title) + '</h2><p class="ds-intro">' + esc(s.intro) + '</p>' + bodies[s.id] + '</section>';
      }).join('') + '</div></div>';

    $$('.detail-toc [data-sec]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('.detail-toc [data-sec]', root).forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        $$('.detail-section', root).forEach(function (s) {
          s.classList.toggle('active', s.id === 'sec-' + btn.dataset.sec);
        });
      });
    });

    if (window.SiteDemo && window.SiteDemo.has(p.id)) {
      window.SiteDemo.mount(p.id, $('.demo-wrap', root));
    }
  }

  /* ---------------- 能力 ---------------- */
  function renderCapDetail(i) {
    var c = S.capabilities[i];
    state.cap = i;
    $('#capabilityDetail').innerHTML = '<h3>' + esc(c.t) + '</h3><p class="cd-tag">' + esc(c.d) + '</p>' +
      '<div class="cd-list">' + c.mechanisms.map(function (m) {
        return '<div class="cd-item"><b>' + esc(byId[m.p] ? byId[m.p].name : m.p) + '</b>' +
          '<span>' + esc(m.s) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="cd-projects"><span>还涉及：</span>' + c.projects.filter(function (x) { return byId[x]; })
        .map(function (x) { return '<a href="' + projectHref(x) + '">' + esc(byId[x].name) + '</a>'; })
        .join('') + '</div>';
    $$('#capabilityList .cap-card').forEach(function (el, idx) { el.classList.toggle('active', idx === i); });
  }
  function renderCapability() {
    $('#capabilityList').innerHTML = S.capabilities.map(function (c, i) {
      return '<div class="cap-card" data-cap="' + i + '"><h4>' + esc(c.t) + '</h4><p>' + esc(c.d) + '</p></div>';
    }).join('');
    $$('#capabilityList .cap-card').forEach(function (el) {
      el.addEventListener('click', function () { renderCapDetail(Number(el.dataset.cap)); });
    });
    var start = 0;
    if (state.pendingCap) {
      var found = -1;
      S.capabilities.forEach(function (c, i) { if (c.en === state.pendingCap) found = i; });
      if (found >= 0) start = found;
      state.pendingCap = null;
    }
    renderCapDetail(start);

    $('#problemTable').innerHTML = S.problems.map(function (x) {
      return '<div class="problem-row"><div class="pr-name">' + esc(x.name) + '</div>' +
        '<div class="pr-sol">' + esc(x.sol) + '</div><div class="pr-src">' + esc(x.src) + '</div></div>';
    }).join('');

    $('#evalGrid').innerHTML = S.evaluation.map(function (x) {
      return '<div class="eval-card"><h4>' + esc(x.t) + '</h4><p>' + esc(x.d) + '</p></div>';
    }).join('');

    var cols = ['teamforge', 'astra', 'longform', 'safety', 'bi', 'outcad', 'scrap', 'delivery'];
    var html = '<div class="matrix-row head"><div>能力 / 项目</div>' +
      cols.map(function (id) { return '<div>' + esc(byId[id].name) + '</div>'; }).join('') + '</div>';
    html += S.capabilities.map(function (c) {
      return '<div class="matrix-row"><div>' + esc(c.t) + '</div>' + cols.map(function (id) {
        var full = c.projects.indexOf(id) !== -1;
        return '<div class="mcell ' + (full ? 'full' : '') + '">' + (full ? '●' : '·') + '</div>';
      }).join('') + '</div>';
    }).join('');
    $('#capMatrix').innerHTML = html;
  }

  /* ---------------- 三条线 ---------------- */
  function renderTracks() {
    $('#trackDetail').innerHTML = S.tracks.map(function (t) {
      return '<article class="track-detail"><div class="td-head"><h2>' + esc(t.key) + '</h2>' +
        '<p class="td-sub">' + esc(t.title) + '。' + esc(t.sub) + '</p></div>' +
        '<div class="td-grid"><div><h4>链路</h4><div class="td-flow">' +
        t.flow.map(function (f) {
          return '<div class="td-step"><span class="ts-n">' + esc(f.n) + '</span>' +
            '<div><b>' + esc(f.t) + '</b><p>' + esc(f.d) + '</p></div></div>';
        }).join('') + '</div></div>' +
        '<div class="td-side"><h4>承载项目</h4><div class="td-project-links">' +
        t.projects.map(function (x) {
          return '<a href="' + projectHref(x.id) + '">' + esc(byId[x.id] ? byId[x.id].name : x.id) +
            '<span>' + esc(x.s) + '</span></a>';
        }).join('') + '</div><p class="side-note">' + joinText(t.tags) + '</p></div></div>' +
        '<p class="td-metrics">' + joinText(t.metrics) + '</p></article>';
    }).join('');
  }

  /* ---------------- 做法 ---------------- */
  function renderMethod() {
    $('#ironRules').innerHTML = S.ironRules.map(function (r, i) {
      return '<div class="rule-item"><span class="rule-n">' + (i + 1) + '</span>' +
        '<div><h4>' + esc(r.t) + '</h4></div><p>' + esc(r.d) + '</p></div>';
    }).join('');
    $('#gateTimeline').innerHTML = S.gates.map(function (g) {
      return '<div class="gate"><div class="g-id">' + esc(g.id) + '</div>' +
        '<div class="g-v">' + esc(g.v) + '</div><div class="g-t">' + esc(g.t) + '</div></div>';
    }).join('');
    $('#loopFlow').innerHTML = S.loop.map(function (l, i) {
      return '<div class="loop-step"><span class="ls-n">' + (i + 1) + '</span>' +
        '<div><h4>' + esc(l.t) + '</h4><p>' + esc(l.d) + '</p></div></div>';
    }).join('');
    $('#metricGrid').innerHTML = S.metrics.map(function (m) {
      return '<div class="metric-card"><div class="m-num">' + esc(m.num) + '</div>' +
        '<h4>' + esc(m.label) + '</h4><p>' + esc(m.note) + '</p></div>';
    }).join('');
  }

  /* ---------------- 关于 ---------------- */
  function renderAbout() {
    $('#aboutTimeline').innerHTML = S.timeline.map(function (t) {
      var parts = String(t.date).split(' – ');
      return '<div class="tl-item"><div class="tl-date">' + parts.map(esc).join('<br>') + '</div>' +
        '<div class="tl-body"><h4>' + esc(t.t) + '</h4><p>' + esc(t.d) + '</p></div></div>';
    }).join('');
    $('#aboutFaq').innerHTML = S.faq.map(function (f) {
      return '<div class="faq-item"><button class="faq-q" type="button">' + esc(f.q) +
        '<span class="plus">+</span></button><div class="faq-a"><p>' + esc(f.a) + '</p></div></div>';
    }).join('');
    $$('#aboutFaq .faq-q').forEach(function (btn) {
      btn.addEventListener('click', function () { btn.parentNode.classList.toggle('open'); });
    });
    $('#stackCloud').innerHTML = S.stack.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('');
    $('#ownerName').textContent = S.config.displayName;
    $('#profileMeta').innerHTML = S.profileMeta.map(function (m) {
      return '<li><span>' + esc(m[0]) + '</span><span>' + esc(m[1]) + '</span></li>';
    }).join('');
  }

  /* ---------------- 路由 ---------------- */
  function parseHash() {
    var raw = location.hash.replace(/^#\/?/, '');
    var parts = raw.split('/');
    var view = VIEWS.indexOf(parts[0]) >= 0 ? parts[0] : 'home';
    return { view: view, id: parts[1] || '' };
  }
  function renderRoute() {
    var r = parseHash();
    $$('.view').forEach(function (v) { v.classList.remove('active'); });
    var target = document.getElementById('view-' + r.view);
    if (target) target.classList.add('active');

    $$('.main-nav a').forEach(function (a) {
      var nav = a.dataset.nav;
      a.classList.toggle('active', nav === r.view || (r.view === 'project' && nav === 'projects'));
    });

    if (r.view === 'home') renderHome();
    else if (r.view === 'projects') renderProjects();
    else if (r.view === 'project') renderProject(r.id);
    else if (r.view === 'capability') renderCapability();
    else if (r.view === 'tracks') renderTracks();
    else if (r.view === 'method') renderMethod();
    else if (r.view === 'about') renderAbout();

    var page = PAGES.filter(function (p) { return p.id === r.view; })[0];
    document.title = (r.view === 'project' && byId[r.id])
      ? (byId[r.id].name + ' · ' + byId[r.id].title + ' | luyixs')
      : ((page && r.view !== 'home' ? page.t + ' · ' : '') + 'luyixs · AI 应用开发');

    window.scrollTo({ top: 0, behavior: 'auto' });
    closeMenu();
    closeCmd();
    requestAnimationFrame(observeReveals);
  }

  /* ---------------- 主题与外壳 ---------------- */
  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem('luyixs-theme'); } catch (e) { /* file:// */ }
    if (saved) document.documentElement.dataset.theme = saved;
    $('#themeToggle').addEventListener('click', function () {
      var next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('luyixs-theme', next); } catch (e) { /* noop */ }
      toast(next === 'light' ? '浅色' : '深色');
    });
  }
  function closeMenu() {
    $('#mainNav').classList.remove('open');
    $('#menuToggle').setAttribute('aria-expanded', 'false');
  }
  function initChrome() {
    $('#menuToggle').addEventListener('click', function () {
      var open = $('#mainNav').classList.toggle('open');
      this.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[data-nav]') : null;
      if (a) closeMenu();
    });
    $('#backTop').addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    var printBtn = $('#printBtn');
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        $('#scrollProgress').style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
        $('#siteHeader').classList.toggle('scrolled', window.scrollY > 8);
        ticking = false;
      });
    }, { passive: true });
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('已复制'); } catch (e) { toast('复制失败，手动选一下'); }
    document.body.removeChild(ta);
  }

  /* ---------------- 搜索 ---------------- */
  function buildCmdIndex() {
    var idx = [];
    PAGES.forEach(function (p) {
      if (p.id !== 'home') idx.push({ kind: '页面', t: p.t, s: p.d, href: '#/' + p.id, key: p.t + ' ' + p.d });
    });
    projects.forEach(function (p) {
      idx.push({
        kind: '项目', t: p.name, s: p.title + ' · ' + p.desc, href: projectHref(p.id),
        key: [p.name, p.title, p.desc, catLabel(p.category)].concat(p.tracks, p.stack).join(' ')
      });
    });
    S.capabilities.forEach(function (c) {
      idx.push({ kind: '能力', t: c.t, s: c.d, href: '#/capability', cap: c.en, key: c.t + ' ' + c.d });
    });
    S.tracks.forEach(function (t) {
      idx.push({ kind: '主线', t: t.key, s: t.title, href: '#/tracks', key: t.key + ' ' + t.title });
    });
    return idx;
  }
  var cmdIndex = [], cmdResults = [], cmdSel = 0;
  function openCmd() {
    $('#cmdOverlay').classList.add('open');
    $('#cmdOverlay').setAttribute('aria-hidden', 'false');
    document.body.classList.add('cmd-open');
    $('#cmdInput').value = '';
    renderCmdResults('');
    setTimeout(function () { $('#cmdInput').focus(); }, 30);
  }
  function closeCmd() {
    $('#cmdOverlay').classList.remove('open');
    $('#cmdOverlay').setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cmd-open');
  }
  function renderCmdResults(q) {
    var query = q.trim().toLowerCase();
    cmdResults = cmdIndex.filter(function (x) { return !query || x.key.toLowerCase().indexOf(query) !== -1; }).slice(0, 14);
    cmdSel = 0;
    var groups = {};
    cmdResults.forEach(function (x, i) { (groups[x.kind] = groups[x.kind] || []).push({ x: x, i: i }); });
    var html = '';
    Object.keys(groups).forEach(function (g) {
      html += '<div class="cmd-group">' + esc(g) + '</div>';
      groups[g].forEach(function (o) {
        html += '<div class="cmd-item' + (o.i === 0 ? ' sel' : '') + '" data-ci="' + o.i + '">' +
          '<span class="ci-kind">' + esc(o.x.kind) + '</span><div class="ci-text"><strong>' + esc(o.x.t) +
          '</strong><small>' + esc(o.x.s) + '</small></div><span class="ci-arrow">↵</span></div>';
      });
    });
    if (!cmdResults.length) html = '<div class="cmd-group">没有匹配</div>';
    $('#cmdResults').innerHTML = html;
    $$('#cmdResults .cmd-item').forEach(function (el) {
      el.addEventListener('mouseenter', function () { setCmdSel(Number(el.dataset.ci)); });
      el.addEventListener('click', function () { goCmd(Number(el.dataset.ci)); });
    });
  }
  function setCmdSel(i) {
    cmdSel = i;
    $$('#cmdResults .cmd-item').forEach(function (el) { el.classList.toggle('sel', Number(el.dataset.ci) === i); });
    var sel = $('#cmdResults .cmd-item.sel');
    if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest' });
  }
  function goCmd(i) {
    var item = cmdResults[i];
    if (!item) return;
    if (item.cap) state.pendingCap = item.cap;
    closeCmd();
    if (location.hash === item.href) renderRoute();
    else location.hash = item.href;
  }
  function initCmd() {
    cmdIndex = buildCmdIndex();
    $('#searchTrigger').addEventListener('click', openCmd);
    $('#cmdOverlay').addEventListener('click', function (e) { if (e.target === this) closeCmd(); });
    $('#cmdInput').addEventListener('input', function () { renderCmdResults(this.value); });
    document.addEventListener('keydown', function (e) {
      var open = $('#cmdOverlay').classList.contains('open');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault(); open ? closeCmd() : openCmd(); return;
      }
      if (e.key === 'Escape' && open) { e.preventDefault(); closeCmd(); return; }
      if (!open) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setCmdSel(Math.min(cmdSel + 1, cmdResults.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setCmdSel(Math.max(cmdSel - 1, 0)); }
      else if (e.key === 'Enter') { e.preventDefault(); goCmd(cmdSel); }
    });
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    initTheme();
    initChrome();
    initCmd();
    initReveal();
    if (!location.hash) location.replace('#/home');
    window.addEventListener('hashchange', renderRoute);
    renderRoute();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
