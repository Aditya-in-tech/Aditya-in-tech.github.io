/* ==========================================================
   Aditya Sharma — portfolio · main.js (no dependencies)
   ========================================================== */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ── header / nav ───────────────────────────── */
  const header = $('#header');
  const onScroll = () => header?.classList.toggle('scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger = $('#burger'), links = $('#navLinks');
  const setMenu = open => { burger?.setAttribute('aria-expanded', String(open)); links?.classList.toggle('open', open); };
  burger?.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('.nav-link').forEach(a => a.addEventListener('click', () => setMenu(false)));

  const navMap = new Map($$('.nav-link').map(a => [a.getAttribute('href').slice(1), a]));
  const secObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    navMap.forEach(a => a.classList.remove('active'));
    navMap.get(e.target.id)?.classList.add('active');
  }), { rootMargin: '-45% 0px -50% 0px' });
  navMap.forEach((_, id) => { const s = document.getElementById(id); if (s) secObs.observe(s); });

  /* ── reveal + counters ──────────────────────── */
  const rev = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visible'); rev.unobserve(e.target); }
  }), { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => rev.observe(el));

  const cnt = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    cnt.unobserve(e.target);
    if (reduce) return;
    const el = e.target, to = +el.dataset.to, t0 = performance.now();
    const step = now => {
      const p = Math.min((now - t0) / 1300, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  $$('.count').forEach(el => cnt.observe(el));

  /* ── copy email ─────────────────────────────── */
  const toast = $('#toast');
  let tt;
  const showToast = m => { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 1800); };
  const copyBtn = $('#copyEmail');
  copyBtn?.addEventListener('click', async () => {
    const email = copyBtn.dataset.email;
    try { await navigator.clipboard.writeText(email); showToast('Email copied'); }
    catch { location.href = 'mailto:' + email; }
  });

  /* ── agent console ──────────────────────────── */
  const SCENARIOS = [
    {
      tool: 'search',
      q: 'What changed in the latest LangGraph release? Give me 3 bullets with sources.',
      route: 'intent=research · needs fresh facts → web_search',
      spans: [['llm', 'plan', 'intent', 0, 14, 420], ['tool', 'web_search', '×3 queries', 14, 58, 1310], ['llm', 'read + rank', '8 pages', 58, 80, 660], ['llm', 'answer', 'cite', 80, 100, 590]],
      a: 'Here are the three biggest changes, each linked to the release notes and docs it came from.',
      cites: '[1] [2] [3]',
    },
    {
      tool: 'browser',
      q: "Log in to the vendor portal and download last month's invoice.",
      route: 'intent=action · requires a website → browser_automation',
      spans: [['llm', 'plan', '4 steps', 0, 12, 380], ['tool', 'browser.open', 'portal', 12, 34, 720], ['tool', 'browser.fill', 'login', 34, 52, 560], ['tool', 'browser.click', 'invoices', 52, 76, 740], ['tool', 'browser.download', 'pdf', 76, 100, 690]],
      a: 'Done. invoice_2026-11.pdf is saved to your workspace. 4 steps, 0 retries.',
      cites: '',
    },
    {
      tool: 'file',
      q: 'Summarise this 42-page contract and flag any auto-renewal clauses.',
      route: 'intent=analyse · file attached → file_analysis',
      spans: [['tool', 'file.parse', 'pdf · 42p', 0, 26, 940], ['ret', 'chunk + embed', '118 chunks', 26, 48, 780], ['llm', 'scan clauses', 'map', 48, 82, 1220], ['llm', 'summarise', 'reduce', 82, 100, 640]],
      a: 'Two auto-renewal clauses found, on pages 7 and 31. Both renew for 12 months unless cancelled 60 days ahead.',
      cites: '[p.7] [p.31]',
    },
    {
      tool: 'rag',
      q: 'Which suppliers are connected to the delayed orders from Q3?',
      route: 'intent=question · internal knowledge → rag_retrieve',
      spans: [['llm', 'plan', 'rewrite', 0, 12, 360], ['ret', 'opensearch', 'hybrid k=20', 12, 40, 610], ['graph', 'neptune', '2-hop traverse', 40, 70, 820], ['llm', 'synthesise', 'grounded', 70, 100, 900]],
      a: 'Three suppliers link to most of the delayed orders. All three ship through the same regional warehouse.',
      cites: '[doc-12] [graph]',
    },
  ];
  const KIND = { llm: 'k-llm', tool: 'k-tool', ret: 'k-ret', graph: 'k-graph' };

  const qEl = $('#cQuery'), routeEl = $('#cRouteText'), spin = $('#cSpin'), spansEl = $('#cSpans'), totalEl = $('#cTotal'), ansEl = $('#cAnswer');
  const toolEls = $$('#cTools .tool');

  function spanRow([kind, name, sub, from, to, ms]) {
    const li = document.createElement('li');
    li.className = 'span';
    const n = document.createElement('span'); n.className = 'span-name'; n.textContent = name + ' '; const i = document.createElement('i'); i.textContent = sub; n.appendChild(i);
    const tr = document.createElement('span'); tr.className = 'span-track';
    const bar = document.createElement('span'); bar.className = 'span-bar ' + KIND[kind]; bar.style.left = from + '%'; bar.style.width = (to - from) + '%'; tr.appendChild(bar);
    const m = document.createElement('span'); m.className = 'span-ms'; m.textContent = ms + 'ms';
    li.append(n, tr, m);
    return li;
  }
  function setTools(active) {
    toolEls.forEach(t => { t.classList.toggle('active', t.dataset.tool === active); t.classList.toggle('dim-out', !!active && t.dataset.tool !== active); });
  }
  function renderStatic(s) {
    qEl.textContent = s.q; routeEl.textContent = 'orchestrator: ' + s.route; setTools(s.tool);
    spansEl.replaceChildren(...s.spans.map(spanRow));
    totalEl.textContent = s.spans.reduce((a, x) => a + x[5], 0).toLocaleString('en-US') + 'ms';
    ansEl.textContent = s.a + ' ';
    if (s.cites) { const c = document.createElement('span'); c.className = 'cite'; c.textContent = s.cites; ansEl.appendChild(c); }
  }

  let paused = false, visible = true;
  const gate = async () => { while (paused || !visible || document.hidden) await wait(250); };

  async function play(s) {
    await gate();
    setTools(null); spansEl.replaceChildren(); ansEl.textContent = ''; totalEl.textContent = '—';
    routeEl.textContent = 'orchestrator: waiting for request…';
    const caret = document.createElement('span'); caret.className = 'type-caret';
    qEl.textContent = ''; qEl.appendChild(caret);
    for (const ch of s.q) { await gate(); caret.before(ch); await wait(24 + Math.random() * 30); }
    caret.remove();
    spin.classList.add('on'); routeEl.textContent = 'orchestrator: classifying intent…';
    await wait(850);
    routeEl.textContent = 'orchestrator: ' + s.route;
    setTools(s.tool);
    await wait(500);
    let total = 0;
    for (const sp of s.spans) {
      await gate();
      spansEl.appendChild(spanRow(sp));
      total += sp[5]; totalEl.textContent = total.toLocaleString('en-US') + 'ms';
      await wait(Math.min(sp[5] * 0.45, 560));
    }
    spin.classList.remove('on');
    for (const w of s.a.split(' ')) { await gate(); ansEl.append(w + ' '); await wait(45); }
    if (s.cites) { const c = document.createElement('span'); c.className = 'cite'; c.textContent = s.cites; ansEl.appendChild(c); }
    await wait(3200);
  }

  if (qEl) {
    if (reduce) renderStatic(SCENARIOS[3]);
    else {
      const con = $('.console');
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(con);
      con.addEventListener('mouseenter', () => { paused = true; });
      con.addEventListener('mouseleave', () => { paused = false; });
      (async () => { for (let i = 0; ; i = (i + 1) % SCENARIOS.length) await play(SCENARIOS[i]); })();
    }
  }

  /* ── capability explorer ────────────────────── */
  const CAPS = {
    search: {
      t: 'Web search',
      d: "For questions that need fresh facts. The agent writes its own queries, reads the top results and answers with citations, so nothing is made up.",
      code: `<span class="c"># a tool the orchestrator can call</span>
<span class="k">@tool</span>
<span class="k">def</span> web_search(query: str) -> list[Result]:
    <span class="s">"""Search the web, return ranked results."""</span>

graph.add_node(<span class="s">"search"</span>, search_agent)`,
    },
    browser: {
      t: 'Browser automation',
      d: 'For tasks that need clicks rather than answers. The agent navigates real sites, fills forms and downloads files, step by step and with retries.',
      code: `<span class="k">@tool</span>
<span class="k">def</span> browser_act(goal: str, url: str) -> Outcome:
    <span class="s">"""Open, fill, click, download."""</span>

graph.add_node(<span class="s">"browser"</span>, browser_agent)
graph.add_edge(<span class="s">"browser"</span>, <span class="s">"verify"</span>)`,
    },
    file: {
      t: 'File analysis',
      d: "For documents and data people upload. The agent parses, chunks and reasons over long files, then answers with page-level references.",
      code: `<span class="k">@tool</span>
<span class="k">def</span> analyse_file(path: str, ask: str) -> Report:
    <span class="s">"""Parse → chunk → map → reduce."""</span>

graph.add_node(<span class="s">"file"</span>, file_agent)`,
    },
    rag: {
      t: 'RAG over search + graph',
      d: 'OpenSearch finds the relevant passages. Amazon Neptune follows the relationships between entities. Together they give answers grounded in connected data.',
      code: `docs  = opensearch.hybrid(query, k=<span class="s">20</span>)
links = neptune.traverse(entities(docs), hops=<span class="s">2</span>)
<span class="k">return</span> llm.answer(query, context=docs + links)
<span class="c"># every step traced in LangSmith</span>`,
    },
  };
  const detail = $('#capDetail');
  const caps = $$('.cap');
  function showCap(key) {
    const c = CAPS[key]; if (!c || !detail) return;
    caps.forEach(b => b.setAttribute('aria-selected', String(b.dataset.cap === key)));
    detail.classList.remove('swap'); void detail.offsetWidth; detail.classList.add('swap');
    detail.innerHTML = `<div><p class="label" style="color:#ff9b73">capability</p><h4>${c.t}</h4><p>${c.d}</p></div><pre>${c.code}</pre>`;
  }
  caps.forEach(b => b.addEventListener('click', () => showCap(b.dataset.cap)));
  showCap('search');

  /* ── De9to live slots ───────────────────────── */
  const slots = $$('#slots span');
  if (slots.length && !reduce) {
    const initial = slots.map(s => s.className);
    let picked = null;
    setInterval(() => {
      if (document.hidden) return;
      const free = slots.filter(s => !s.classList.contains('taken') && s !== picked);
      if (free.length <= 3) { slots.forEach((s, i) => (s.className = initial[i])); picked = null; return; }
      if (!picked) { picked = free[Math.floor(Math.random() * free.length)]; picked.classList.add('pick'); return; }
      const other = free[Math.floor(Math.random() * free.length)];
      other.classList.add('flash');
      setTimeout(() => { other.classList.remove('flash'); other.classList.add('taken'); }, 700);
    }, 1800);
  }

  /* ── EMS heatmap ────────────────────────────── */
  const heat = $('#heat');
  if (heat) {
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 60; i++) {
      const r = rnd();
      const c = document.createElement('i');
      c.className = r > 0.18 ? 'h2' : r > 0.07 ? 'h1' : '';
      heat.appendChild(c);
    }
  }
})();
