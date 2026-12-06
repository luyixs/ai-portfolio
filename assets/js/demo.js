/* ============================================================
   luyixs · 项目演示引擎（离线渲染，不请求任何外部服务）
   四种形态：qa 问答 / sql 问数 / agent 协作 / calc 参数 / trace 链路
   ============================================================ */
(function () {
  'use strict';

  var D = window.SITE_DEMOS || {};
  var timers = [];
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function later(fn, ms) {
    var t = setTimeout(fn, reduced ? 0 : ms);
    timers.push(t);
    return t;
  }
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
    ticks.forEach(clearInterval);
    ticks = [];
  }
  var ticks = [];

  function head(d) {
    return '<div class="dm-head"><div class="dm-kicker"><span class="dm-tag">' + esc(d.tag) + '</span>' +
      '<span class="dm-offline">离线演示 · 预置数据 · 不连模型</span></div>' +
      '<h3>' + esc(d.title) + '</h3><p class="dm-lead">' + esc(d.lead) + '</p></div>';
  }
  function foot(d) {
    return d.foot ? '<p class="dm-foot">' + esc(d.foot) + '</p>' : '';
  }

  /* ---------------- 问答 ---------------- */
  function qaHTML(d) {
    return '<div class="dm dm-qa">' + head(d) +
      '<div class="dm-thread" data-thread><div class="dm-hint">下面几个问题是从项目里挑出来的真实问法。点一个，或者自己敲。</div></div>' +
      '<form class="dm-ask" data-ask>' +
      '<input type="text" autocomplete="off" placeholder="' + esc(d.placeholder || '问点什么') + '" aria-label="提问">' +
      '<button type="submit">问</button></form>' +
      '<div class="dm-chips" data-chips>' + d.examples.map(function (e, i) {
        return '<button type="button" data-i="' + i + '">' + esc(e.q) + '</button>';
      }).join('') + '</div>' + foot(d) + '</div>';
  }

  function pickExample(d, q) {
    var t = q.replace(/\s+/g, '');
    var best = null, bestScore = 0;
    d.examples.forEach(function (e) {
      var score = 0;
      if (t === e.q.replace(/\s+/g, '')) score += 100;
      (e.k || []).forEach(function (k) { if (t.indexOf(k) !== -1) score += 1; });
      if (score > bestScore) { bestScore = score; best = e; }
    });
    return best;
  }

  function typeInto(el, text, done) {
    if (reduced) { el.textContent = text; done && done(); return; }
    var i = 0;
    var step = Math.max(1, Math.round(text.length / 55));
    var t = setInterval(function () {
      i += step;
      el.textContent = text.slice(0, i);
      if (i >= text.length) {
        clearInterval(t);
        el.textContent = text;
        done && done();
      }
    }, 26);
    ticks.push(t);
  }

  function ask(root, d, q) {
    var thread = root.querySelector('[data-thread]');
    var hint = thread.querySelector('.dm-hint');
    if (hint) hint.remove();
    var old = thread.querySelectorAll('.dm-turn');
    if (old.length > 6) old[0].remove();

    var user = document.createElement('div');
    user.className = 'dm-turn dm-user';
    user.innerHTML = '<span class="dm-who">你</span><p>' + esc(q) + '</p>';
    thread.appendChild(user);

    var bot = document.createElement('div');
    bot.className = 'dm-turn dm-bot';
    bot.innerHTML = '<span class="dm-who">图纸问答</span><p class="dm-typing"></p><div class="dm-tail"></div>';
    thread.appendChild(bot);
    thread.scrollTop = thread.scrollHeight;

    var ex = pickExample(d, q);
    var p = bot.querySelector('p');
    if (!ex) {
      var fallback = '这条没有对应的预置样例。演示只带了 ' + d.examples.length +
        ' 组真实问法，换个说法，或者点下面的例子。真系统里这种情况会走模型兜底，这里没必要编。';
      typeInto(p, fallback, function () {
        bot.querySelector('.dm-tail').innerHTML = '<div class="dm-why">未命中规则 → 演示不接模型 · 0 ms</div>';
      });
      return;
    }
    typeInto(p, ex.a, function () {
      var tail = bot.querySelector('.dm-tail');
      var cites = (ex.cites || []).length
        ? '<div class="dm-cites"><span>出处</span>' + ex.cites.map(function (c) {
            return '<b>' + esc(c) + '</b>';
          }).join('') + '</div>' : '';
      tail.innerHTML = cites + '<div class="dm-why">' + esc(ex.why) + '</div>';
      thread.scrollTop = thread.scrollHeight;
    });
    thread.scrollTop = thread.scrollHeight;
  }

  function followHTML(d) {
    if (!d.followup) return '';
    return '<div class="dm-follow" data-follow hidden><button type="button" class="dm-follow-q" data-fq>顺便问一句：' +
      esc(d.followup.q) + '</button><div class="dm-follow-a" hidden><p></p><div class="dm-cites"><span>出处</span>' +
      (d.followup.cites || []).map(function (c) { return '<b>' + esc(c) + '</b>'; }).join('') +
      '</div></div></div>';
  }

  function mountFollow(root, d) {
    if (!d.followup) return;
    var follow = root.querySelector('[data-follow]');
    if (!follow) return;
    follow.hidden = false;
    var btn = follow.querySelector('[data-fq]');
    btn.addEventListener('click', function () {
      var box = follow.querySelector('.dm-follow-a');
      box.hidden = false;
      if (!box.dataset.filled) {
        box.dataset.filled = '1';
        typeInto(box.querySelector('p'), d.followup.a);
      }
    });
  }

  /* ---------------- 问数 ---------------- */
  function sqlHTML(d) {
    return '<div class="dm dm-sql">' + head(d) +
      '<form class="dm-ask" data-ask>' +
      '<input type="text" autocomplete="off" placeholder="' + esc(d.placeholder || '用一句话问') + '" aria-label="问数">' +
      '<button type="submit">查</button></form>' +
      '<div class="dm-chips" data-chips>' + d.examples.map(function (e, i) {
        return '<button type="button" data-i="' + i + '">' + esc(e.q) + '</button>';
      }).join('') + '</div>' +
      '<div class="dm-out" data-out><div class="dm-hint">选一个问题，看它生成什么 SQL、用什么口径。</div></div>' +
      foot(d) + '</div>';
  }

  function runSQL(root, d, q) {
    var out = root.querySelector('[data-out]');
    var ex = pickExample(d, q);
    if (!ex) {
      out.innerHTML = '<div class="dm-hint">演示只带了 ' + d.examples.length +
        ' 组预置问题。问数这条链路里，看不懂的问题应该反问，而不是硬答。</div>';
      return;
    }
    out.innerHTML = '<div class="dm-qline"><span>问题</span><b>' + esc(ex.q) + '</b></div>' +
      '<pre class="dm-code"><code>' + esc(ex.sql) + '</code></pre>' +
      '<div class="dm-table-wrap"><table class="dm-table"><thead><tr>' +
      ex.cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') +
      '</tr></thead><tbody>' + ex.rows.map(function (r) {
        return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="dm-note">' + esc(ex.note) + '</p>';
  }

  /* ---------------- 协作 ---------------- */
  function agentHTML(d) {
    return '<div class="dm dm-agent">' + head(d) +
      '<div class="dm-goal"><span>目标</span><p>' + esc(d.goal) + '</p></div>' +
      '<div class="dm-roles">' + d.roles.map(function (r, i) {
        return '<div class="dm-role" data-role="' + i + '"><i></i><b>' + esc(r.n) + '</b><span>' + esc(r.r) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="dm-actions"><button type="button" class="dm-run" data-run>开始派活</button>' +
      '<button type="button" class="dm-reset" data-reset hidden>重来</button>' +
      '<span class="dm-count" data-count></span></div>' +
      '<ol class="dm-steps" data-steps></ol>' +
      '<div class="dm-result" data-result hidden></div>' +
      foot(d) + '</div>';
  }

  function runAgent(root, d) {
    var stepsBox = root.querySelector('[data-steps]');
    var result = root.querySelector('[data-result]');
    var runBtn = root.querySelector('[data-run]');
    var resetBtn = root.querySelector('[data-reset]');
    var count = root.querySelector('[data-count]');
    var roleEls = root.querySelectorAll('.dm-role');
    clearTimers();
    stepsBox.innerHTML = '';
    result.hidden = true;
    runBtn.disabled = true;
    roleEls.forEach(function (el) { el.classList.remove('on'); });
    if (resetBtn) resetBtn.hidden = false;

    var idx = 0;
    function tick() {
      if (idx >= d.steps.length) { finish(); return; }
      var s = d.steps[idx];
      var li = document.createElement('li');
      li.className = 'dm-step' + (s.bad ? ' bad' : '');
      li.innerHTML = '<span class="dm-idx">' + (idx + 1 < 10 ? '0' + (idx + 1) : idx + 1) + '</span>' +
        '<div class="dm-step-body"><div class="dm-step-top"><b>' + esc(s.t) + '</b>' +
        '<span class="dm-step-role">' + esc(d.roles[s.role].n) + '</span></div>' +
        '<p>' + esc(s.d) + '</p><div class="dm-step-out"><span>产出</span>' + esc(s.out) + '</div></div>' +
        '<span class="dm-state">执行中</span>';
      stepsBox.appendChild(li);
      roleEls[s.role] && roleEls[s.role].classList.add('on');

      later(function () {
        li.classList.add('done');
        li.querySelector('.dm-state').textContent = s.bad ? '打回' : '完成';
        if (s.bad) li.classList.add('bad-done');
        idx++;
        count.textContent = '第 ' + idx + ' / ' + d.steps.length + ' 步';
        later(tick, 240);
      }, s.ms || 600);
    }
    count.textContent = '第 0 / ' + d.steps.length + ' 步';
    later(tick, 260);

    function finish() {
      count.textContent = '跑完 ' + d.steps.length + ' 步';
      roleEls.forEach(function (el) { el.classList.remove('on'); });
      result.hidden = false;
      result.innerHTML = '<div class="dm-result-head">这次留下什么</div>' +
        '<ul>' + d.result.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' +
        '<p class="dm-gate">' + esc(d.result.gate) + '</p>' +
        (d.result.foot ? '<p class="dm-note">' + esc(d.result.foot) + '</p>' : '');
      runBtn.disabled = false;
      runBtn.textContent = '再跑一遍';
    }
  }

  /* ---------------- 参数 ---------------- */
  function calcHTML(d) {
    return '<div class="dm dm-calc">' + head(d) +
      '<div class="dm-calc-grid"><div class="dm-inputs">' + d.inputs.map(function (inp) {
        return '<label class="dm-field"><span class="dm-field-top"><b>' + esc(inp.label) + '</b>' +
          '<output data-out="' + inp.id + '">' + inp.value + ' ' + esc(inp.unit) + '</output></span>' +
          '<input type="range" data-in="' + inp.id + '" min="' + inp.min + '" max="' + inp.max +
          '" step="' + inp.step + '" value="' + inp.value + '" aria-label="' + esc(inp.label) + '"></label>';
      }).join('') + '</div>' +
      '<div class="dm-output" data-output></div></div>' + followHTML(d) + foot(d) + '</div>';
  }

  function renderCalc(root, d) {
    var v = {};
    d.inputs.forEach(function (inp) { v[inp.id] = Number(inp.value); });
    var out = root.querySelector('[data-output]');
    function draw() {
      var r = d.compute(v);
      out.innerHTML = '<div class="dm-big"><b>' + esc(r.big) + '</b><span>' +
        (d.kind === 'calc' && d.compute ? '' : '') + '</span></div>' +
        '<ul class="dm-lines">' + r.lines.map(function (l) {
          return '<li><span>' + esc(l.k) + '</span><b>' + esc(l.v) + ' <i>' + esc(l.u) + '</i></b></li>';
        }).join('') + '</ul>' +
        '<div class="dm-bars"><div class="dm-bar"><i style="width:' + r.bar.now + '%"></i><span>本次</span></div>' +
        '<div class="dm-bar muted"><i style="width:' + r.bar.oldPct + '%"></i><span>旧规则</span></div></div>' +
        '<p class="dm-verdict">' + esc(r.verdict) + '</p>';
    }
    d.inputs.forEach(function (inp) {
      var el = root.querySelector('[data-in="' + inp.id + '"]');
      el.addEventListener('input', function () {
        v[inp.id] = Number(el.value);
        root.querySelector('[data-out="' + inp.id + '"]').value = el.value + ' ' + inp.unit;
        draw();
      });
    });
    draw();
  }

  /* ---------------- 链路 ---------------- */
  function traceHTML(d) {
    return '<div class="dm dm-trace">' + head(d) +
      '<div class="dm-trace-in"><span>' + esc(d.input.label) + '</span><b>' + esc(d.input.value) + '</b>' +
      '<em>' + esc(d.input.hint) + '</em><button type="button" data-run>跑一遍</button></div>' +
      '<div class="dm-progress"><i data-bar></i></div>' +
      '<ol class="dm-steps trace" data-steps></ol>' +
      '<div class="dm-total" data-total hidden></div>' +
      followHTML(d) +
      foot(d) + '</div>';
  }

  function runTrace(root, d) {
    var stepsBox = root.querySelector('[data-steps]');
    var total = root.querySelector('[data-total]');
    var bar = root.querySelector('[data-bar]');
    clearTimers();
    stepsBox.innerHTML = '';
    total.hidden = true;
    bar.style.width = '0%';
    var idx = 0, sum = 0;

    function tick() {
      if (idx >= d.steps.length) {
        total.hidden = false;
        total.innerHTML = '总耗时 <b>' + (sum / 1000).toFixed(2) + ' s</b> · ' + d.steps.length + ' 步全部通过';
        bar.style.width = '100%';
        return;
      }
      var s = d.steps[idx];
      sum += s.ms;
      var li = document.createElement('li');
      li.className = 'dm-step trace';
      li.innerHTML = '<span class="dm-idx">' + (idx + 1 < 10 ? '0' + (idx + 1) : idx + 1) + '</span>' +
        '<div class="dm-step-body"><div class="dm-step-top"><b>' + esc(s.t) + '</b>' +
        '<span class="dm-ms">' + s.ms + ' ms</span></div><p>' + esc(s.d) + '</p></div>' +
        '<span class="dm-step-out">' + esc(s.out) + '</span>';
      stepsBox.appendChild(li);
      bar.style.width = Math.round((idx + 1) / d.steps.length * 100) + '%';
      idx++;
      later(tick, 420);
    }
    later(tick, 200);
  }

  /* ---------------- 入口 ---------------- */
  function html(id) {
    var d = D[id];
    if (!d) return '';
    if (d.kind === 'qa') return qaHTML(d);
    if (d.kind === 'sql') return sqlHTML(d);
    if (d.kind === 'agent') return agentHTML(d);
    if (d.kind === 'calc') return calcHTML(d);
    if (d.kind === 'trace') return traceHTML(d);
    return '';
  }

  function mount(id, root) {
    var d = D[id];
    if (!d || !root) return;
    clearTimers();
    var askForm = root.querySelector('[data-ask]');
    if (askForm) {
      askForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = askForm.querySelector('input');
        var q = input.value.trim();
        if (!q) return;
        input.value = '';
        if (d.kind === 'qa') ask(root, d, q); else runSQL(root, d, q);
      });
    }
    var chips = root.querySelector('[data-chips]');
    if (chips) {
      chips.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        var ex = d.examples[Number(b.dataset.i)];
        if (!ex) return;
        if (d.kind === 'qa') ask(root, d, ex.q); else runSQL(root, d, ex.q);
      });
    }
    var runBtn = root.querySelector('[data-run]');
    if (runBtn) {
      runBtn.addEventListener('click', function () {
        if (d.kind === 'agent') runAgent(root, d); else runTrace(root, d);
      });
    }
    var resetBtn = root.querySelector('[data-reset]');
    if (resetBtn) resetBtn.addEventListener('click', function () { runAgent(root, d); });
    if (d.kind === 'calc') renderCalc(root, d);
    if (d.followup) mountFollow(root, d);
  }

  window.SiteDemo = { has: function (id) { return !!D[id]; }, html: html, mount: mount, clear: clearTimers };
})();
