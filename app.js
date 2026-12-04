(() => {
'use strict';
const D = window.DW3;
const ROOK = D.rookies, EVO = D.evolved, REQ = D.requirements;
const byId = {};
[...ROOK, ...EVO].forEach(x => byId[x.id] = x);
const isRookie = id => byId[id] && byId[id].kind === 'rookie';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => n.toLocaleString('pt-BR');

/* ---------- labels ---------- */
const STAT_PT = { HP: 'HP', MP: 'MP', Strength: 'Força', Defense: 'Defesa', Spirit: 'Espírito', Wisdom: 'Sabedoria', Speed: 'Velocidade', Charisma: 'Carisma', Attack: 'Ataque',
  Power: 'Força', Fire: 'Fogo', Water: 'Água', Ice: 'Gelo', Wind: 'Vento', Thunder: 'Trovão', Machine: 'Máquina', Dark: 'Trevas',
  Poison: 'Veneno', Paralyze: 'Paralisia', Confuse: 'Confusão', Sleep: 'Sono', KO: 'KO' };
const pt = k => STAT_PT[k] || k;
const ELEMS = ['Fire', 'Water', 'Ice', 'Wind', 'Thunder', 'Machine', 'Dark'];
const RES = ['Poison', 'Paralyze', 'Confuse', 'Sleep', 'KO'];
const BASE = ['HP', 'MP', 'Strength', 'Defense', 'Spirit', 'Wisdom', 'Speed', 'Charisma'];
const CALC_STATS = ['Power', 'Defense', 'Spirit', 'Wisdom', 'Speed', 'Fire', 'Water', 'Ice', 'Wind', 'Thunder', 'Machine', 'Dark'];
const TYPE_PT = t => t.replace('Physical', 'Físico').replace('Magical', 'Mágico').replace('Support', 'Suporte').replace('Heal', 'Cura')
  .replace(/effective against (\w+) type Digimon/i, (m, a) => 'forte contra ' + a.toLowerCase());

/* ---------- ui helpers ---------- */
const nameOf = id => byId[id] ? byId[id].name : id;
const href = id => isRookie(id) ? `#/rookie/${id}` : `#/digimon/${id}`;
const pic = (id, size = 'md', src) => `<span class="pic ${size}"><img src="${src || byId[id].image}" alt="${esc(nameOf(id))}" loading="lazy"></span>`;
const elClass = e => 'el el-' + String(e).toLowerCase().split(/[\s(]/)[0];
const elChip = e => {
  if (!e || /^none$/i.test(e)) return '<span class="chip">Nenhum</span>';
  const m = e.match(/^(\w+)\s*\((\d+)\)/);
  return m ? `<span class="chip ${elClass(m[1])}">${pt(m[1])} ${m[2]}</span>` : `<span class="chip">${esc(e)}</span>`;
};
const reqChips = (r, link = true) => {
  const parts = r.digimon.map(p => link
    ? `<a class="chip" href="${href(p.id)}">${pic(p.id, 'xs')}${esc(nameOf(p.id))} <span class="lv">lv ${p.level}</span></a>`
    : `<span class="chip">${esc(nameOf(p.id))} lv ${p.level}</span>`);
  r.stats.forEach(s => parts.push(`<span class="chip stat">${pt(s.stat)} ${s.value}</span>`));
  return `<div class="chips">${parts.join('')}</div>`;
};
const reqText = r => [...r.digimon.map(p => `${nameOf(p.id)} lv ${p.level}`), ...r.stats.map(s => `${pt(s.stat)} ${s.value}`)].join(' + ');
const head = (eyebrow, title, lede) => `<div class="head"><div class="eyebrow">${eyebrow}</div><h1 class="title">${title}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}</div>`;
const rookiePick = (cur, attr) => `<div class="seg-scroll"><div class="seg">${ROOK.map(r =>
  `<button ${attr}="${r.id}" class="${r.id === cur ? 'on' : ''}">${pic(r.id, 'xs')}${r.name}</button>`).join('')}</div></div>`;
const store = {
  get(k, d) { try { const v = localStorage.getItem('dw3.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('dw3.' + k, JSON.stringify(v)); } catch (e) { } },
};

/* ---------- derived relations ---------- */
// who (per rookie) requires X ; and what X requires
function leadsTo(id) {
  const out = {};
  ROOK.forEach(r => {
    const t = Object.entries(REQ[r.id]).filter(([, q]) => q.digimon.some(p => p.id === id)).map(([tid, q]) => ({ id: tid, level: q.digimon.find(p => p.id === id).level }));
    if (t.length) out[r.id] = t;
  });
  return out;
}
const dvInvolving = id => D.dnaDV.filter(d => d.combos.some(c => c.includes(id)));
const dvResult = id => D.dnaDV.filter(d => d.digimonId === id);
const blastOf = id => ROOK.map(r => ({ r, b: r.blast.find(x => x.id === id) })).filter(x => x.b);

/* ---------- pages ---------- */
function home() {
  const feats = [
    ['Árvore', 'Evoluções e requisitos', 'O caminho completo de cada rookie, com níveis e atributos exigidos.', '#/tree', 'wargreymon'],
    ['Rookies', 'Database dos rookies', 'Atributos, crescimento, técnica inicial e Blast Digivolutions.', '#/rookies', 'agumon'],
    ['Digivoluídos', 'Database dos digivoluídos', '44 formas com bônus, resistências e todas as técnicas.', '#/digimon', 'metalgarurumon'],
    ['DNA DV', 'Técnicas DNA DV', 'Quais Digimon combinar e o que cada técnica faz.', '#/dnadv', 'omnimon'],
    ['EXP', 'Tabela de EXP', 'EXP necessária por nível, para cada rookie.', '#/exp', 'patamon'],
    ['Calculadora', 'Calculadora de evolução', 'Informe seus atributos e descubra para onde vai evoluir — ou o que falta.', '#/calc', 'rosemon'],
  ];
  return { html: `
    <div class="head" style="margin-top:12px"><div class="eyebrow">PlayStation · Guia completo</div>
    <h1 class="title" style="font-size:clamp(40px,7vw,76px)">Digimon World 3.</h1>
    <p class="lede">Tudo sobre digivoluções, atributos e técnicas — organizado, pesquisável e conectado.</p></div>
    <div class="grid g-feat">${feats.map(f => `<a class="card feat" href="${f[3]}"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div><div class="k">${f[0]}</div><h3>${f[1]}</h3></div>${pic(f[4], 'sm')}</div><p>${f[2]}</p></a>`).join('')}</div>
    <h2 class="sub">Os 8 rookies</h2>
    <div class="grid g-auto">${ROOK.map(r => `<a class="card tile" href="#/rookie/${r.id}">${pic(r.id, 'md')}<b>${r.name}</b></a>`).join('')}</div>` };
}

/* --- Evolution tree --- */
function depthsFor(rid) {
  const R = REQ[rid], memo = {}, stack = new Set();
  const d = id => {
    if (isRookie(id)) return 0;
    if (memo[id] != null) return memo[id];
    if (stack.has(id)) return 0;
    stack.add(id);
    let m = 0;
    R[id].digimon.forEach(p => m = Math.max(m, d(p.id)));
    stack.delete(id);
    return memo[id] = m + 1;
  };
  EVO.forEach(e => d(e.id));
  return memo;
}
function tree(rid) {
  rid = byId[rid] && isRookie(rid) ? rid : store.get('treeRookie', ROOK[0].id);
  store.set('treeRookie', rid);
  const R = REQ[rid], dep = depthsFor(rid);
  const maxD = Math.max(...Object.values(dep));
  const cols = [[rid]];
  for (let i = 1; i <= maxD; i++) cols.push(EVO.filter(e => dep[e.id] === i).map(e => e.id));
  const node = id => {
    const root = id === rid;
    const sub = root ? 'Rookie inicial' : reqText(R[id]);
    return `<button class="node ${root ? 'root' : ''}" data-n="${id}">${pic(id, 'sm')}<span class="t"><b>${esc(nameOf(id))}</b><small>${esc(sub)}</small></span></button>`;
  };
  return { html: `
    ${head('Árvore de evoluções', 'Caminhos de digivolução', 'Escolha um rookie e toque em um Digimon para destacar tudo o que ele exige (verde) e o que ele libera (azul).')}
    <div class="toolbar">${rookiePick(rid, 'data-rk')}</div>
    <div class="strip" id="tinfo"></div>
    <div class="tree-wrap" id="twrap"><div class="tree" id="tree"><svg class="edges" id="edges"></svg>
      ${cols.map((c, i) => `<div class="tcol"><h5>${i === 0 ? 'Início' : 'Nível ' + i}</h5>${c.map(node).join('')}</div>`).join('')}</div></div>
    <div class="legend"><span><i style="background:var(--good)"></i>Pré-requisitos</span><span><i style="background:var(--water)"></i>Libera</span></div>`,
  mount() {
    $$('[data-rk]').forEach(b => b.onclick = () => location.hash = '#/tree/' + b.dataset.rk);
    const treeEl = $('#tree'), svg = $('#edges');
    const edges = [];
    EVO.forEach(e => R[e.id].digimon.forEach(p => edges.push({ from: p.id, to: e.id })));
    const children = {}, parents = {};
    edges.forEach(e => { (children[e.from] ||= []).push(e.to); (parents[e.to] ||= []).push(e.from); });
    const walk = (id, map) => { const seen = new Set(), st = [id]; while (st.length) { (map[st.pop()] || []).forEach(n => { if (!seen.has(n)) { seen.add(n); st.push(n); } }); } return seen; };
    const pos = id => { const el = $(`[data-n="${id}"]`, treeEl), a = el.getBoundingClientRect(), b = treeEl.getBoundingClientRect(); return { l: a.left - b.left, r: a.right - b.left, y: a.top - b.top + a.height / 2 }; };
    function draw(sel) {
      const b = treeEl.getBoundingClientRect();
      svg.setAttribute('width', b.width); svg.setAttribute('height', b.height);
      const anc = sel ? walk(sel, parents) : new Set(), desc = sel ? walk(sel, children) : new Set();
      svg.innerHTML = edges.map(e => {
        const A = pos(e.from), B = pos(e.to), dx = Math.max(30, (B.l - A.r) / 2);
        let cls = '';
        if (sel) { if ((anc.has(e.from) || e.from === sel) && (anc.has(e.to) || e.to === sel)) cls = 'a'; else if ((desc.has(e.to) || e.to === sel) && (desc.has(e.from) || e.from === sel)) cls = 'd'; }
        return `<path class="${cls}" d="M${A.r},${A.y} C${A.r + dx},${A.y} ${B.l - dx},${B.y} ${B.l},${B.y}"/>`;
      }).join('');
    }
    function select(id) {
      treeEl.classList.toggle('focus', !!id);
      const anc = id ? walk(id, parents) : new Set(), desc = id ? walk(id, children) : new Set();
      $$('.node', treeEl).forEach(n => { const k = n.dataset.n; n.classList.toggle('sel', k === id); n.classList.toggle('anc', anc.has(k) && k !== id); n.classList.toggle('desc', desc.has(k) && k !== id); });
      draw(id);
      const info = $('#tinfo');
      if (!id) { info.innerHTML = `<span class="muted">Selecione um Digimon na árvore para ver os requisitos.</span>`; return; }
      const root = id === rid;
      info.innerHTML = `${pic(id, 'md')}<div class="grow"><h2 style="font-size:24px">${esc(nameOf(id))}</h2>
        <div class="muted small" style="margin:4px 0 10px">${root ? 'Rookie inicial — ' + (children[id] || []).length + ' digivoluções dependem diretamente dele.' : 'Requisitos para ' + esc(byId[rid].name)}</div>
        ${root ? '' : reqChips(R[id])}</div><a class="btn" href="${href(id)}">Abrir ficha →</a>`;
    }
    treeEl.addEventListener('click', e => {
      const n = e.target.closest('.node'); if (!n) return;
      const next = treeEl.dataset.sel === n.dataset.n ? '' : n.dataset.n;
      treeEl.dataset.sel = next; select(next || null);
    });
    select(null);
    window.__redraw = () => draw(treeEl.dataset.sel || null);
    window.addEventListener('resize', window.__redraw);
  } };
}

/* --- Rookies list / detail --- */
function rookies() {
  return { html: `${head('Database', 'Rookies', 'Os 8 Digimon jogáveis. Cada um pode digivoluir para 44 formas diferentes.')}
    <div class="grid g-auto">${ROOK.map(r => `<a class="card tile" href="#/rookie/${r.id}">${pic(r.id, 'lg')}<b>${r.name}</b><span class="m">${esc(r.techs[0].name)}</span></a>`).join('')}</div>` };
}
function statBlock(title, rows, max, color) {
  return `<div class="card"><h3 style="font-size:19px;margin-bottom:10px">${title}</h3>${rows.map(([k, base, growth, mx]) =>
    `<div class="stat-row" ${color ? `style="--c:var(--${color(k)})"` : ''}><span class="n">${pt(k)}</span><div class="bar"><i style="width:${Math.min(100, (base / (mx || max)) * 100)}%"></i></div><span class="v">${base}${growth != null ? ` <small>+${growth}</small>` : ''}</span></div>`).join('')}</div>`;
}
const techCard = t => `<div class="tech"><h4>${esc(t.name)}${t.signature ? '<span class="star">Assinatura</span>' : ''}</h4><p>${esc(t.description)}</p>
  <div class="kv">
    <div><span>Tipo</span><b>${esc(TYPE_PT(t.type))}</b></div>
    <div><span>Custo MP</span><b>${t.mp ?? '—'}</b></div>
    <div><span>Precisão</span><b>${t.accuracy ?? '—'}</b></div>
    <div><span>Poder</span><b>${t.power ?? '—'}</b></div>
    ${t.level != null ? `<div><span>Aprende no lv</span><b>${t.level}</b></div>` : ''}
    ${t.loadLevel != null ? `<div><span>Carrega no lv</span><b>${t.loadLevel}</b></div>` : ''}
    <div><span>Elemento</span><b>${elChip(t.element)}</b></div>
    <div class="wide"><span>Efeito</span><b>${esc(t.effect)}</b></div>
  </div></div>`;
function rookie(id) {
  const r = byId[id];
  if (!r || !isRookie(id)) return notFound();
  const max = k => Math.max(...ROOK.map(x => x.stats[k].base));
  const R = REQ[id], dep = depthsFor(id);
  const sorted = [...EVO].sort((a, b) => dep[a.id] - dep[b.id]);
  return { html: `
    <a class="back" href="#/rookies">‹ Rookies</a>
    <div class="hero">${pic(id, 'xl')}<div class="meta"><div class="eyebrow">Rookie</div><h1 class="title">${r.name}</h1>
      <p class="lede">Técnica inicial: <b>${esc(r.techs[0].name)}</b></p>
      <div class="chips" style="margin-top:16px"><a class="btn" href="#/tree/${id}">Ver árvore de evoluções</a><a class="btn ghost" href="#/calc/${id}">Calculadora</a></div></div></div>
    <div class="grid g-2" style="margin-top:20px">
      ${statBlock('Atributos <span class="muted small">base +crescimento</span>', BASE.map(k => [k, r.stats[k].base, r.stats[k].growth, k === 'HP' || k === 'MP' ? 200 : 80]), 80)}
      ${statBlock('Elementos', ELEMS.map(k => [k, r.elements[k].base, r.elements[k].growth, 140]), 140, k => k.toLowerCase())}
    </div>
    <div class="card" style="margin-top:16px"><h3 style="font-size:19px;margin-bottom:12px">Resistências a status</h3><div class="res">${RES.map(k => `<div><b>${r.resist[k]}</b><span>${pt(k)}</span></div>`).join('')}</div></div>
    <h2 class="sub">Técnica</h2><div class="grid g-2">${r.techs.map(techCard).join('')}</div>
    <h2 class="sub">Blast Digivolution</h2>
    <p class="muted" style="margin-top:-6px">Ativa quando a Blast Gauge enche. A forma depende do nível do rookie.</p>
    <div class="grid g-auto">${r.blast.map(b => `<a class="card tile" href="${href(b.id)}">${pic(b.id, 'md')}<b>${esc(nameOf(b.id))}</b><span class="m">a partir do nível ${b.level}</span></a>`).join('')}</div>
    <h2 class="sub">Requisitos de digivolução</h2>
    <div class="card"><div class="rows">${sorted.map(e => `<div class="row"><a href="${href(e.id)}">${pic(e.id, 'sm')}</a><div class="grow"><a href="${href(e.id)}"><b>${esc(e.name)}</b></a></div>${reqChips(R[e.id])}</div>`).join('')}</div></div>` };
}

/* --- Digivolved list / detail --- */
function digimonList() {
  return { html: `${head('Database', 'Digivoluídos', 'As 44 formas digivoluídas — atributos, resistências e técnicas.')}
    <div class="toolbar"><input type="search" id="q" placeholder="Buscar Digimon…" aria-label="Buscar"><div class="seg" id="sort"><button class="on" data-s="game">Ordem do jogo</button><button data-s="az">A–Z</button></div></div>
    <div class="grid g-auto" id="dgrid"></div>`,
  mount() {
    let sort = 'game';
    const draw = () => {
      const q = $('#q').value.trim().toLowerCase();
      let list = EVO.filter(e => e.name.toLowerCase().includes(q));
      if (sort === 'az') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
      $('#dgrid').innerHTML = list.map(e => `<a class="card tile" href="#/digimon/${e.id}">${pic(e.id, 'lg')}<b>${esc(e.name)}</b><span class="m">Ataque ${e.bonus.Attack}</span></a>`).join('') || '<div class="empty">Nada encontrado.</div>';
    };
    $('#q').oninput = draw;
    $$('#sort button').forEach(b => b.onclick = () => { sort = b.dataset.s; $$('#sort button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
  } };
}
function digimon(id) {
  const e = byId[id];
  if (!e || isRookie(id)) return notFound();
  const mx = k => Math.max(...EVO.map(x => x.bonus[k]));
  const leads = leadsTo(id), blasts = blastOf(id), dvIn = dvInvolving(id), dvOut = dvResult(id);
  const miniRow = (title, body) => body ? `<div class="card"><h3 style="font-size:19px;margin-bottom:6px">${title}</h3>${body}</div>` : '';
  const evolveFrom = `<div class="rows">${ROOK.map(r => `<div class="row"><a href="${href(r.id)}">${pic(r.id, 'sm')}</a><div class="grow"><a href="#/tree/${r.id}"><b>${r.name}</b></a><div class="muted small">árvore ›</div></div>${reqChips(REQ[r.id][id])}</div>`).join('')}</div>`;
  const evolveTo = Object.keys(leads).length ? `<div class="rows">${Object.entries(leads).map(([rid, list]) => `<div class="row"><a href="${href(rid)}">${pic(rid, 'sm')}</a><div class="grow"><b>${nameOf(rid)}</b></div><div class="chips">${list.map(t => `<a class="chip" href="${href(t.id)}">${pic(t.id, 'xs')}${esc(nameOf(t.id))} <span class="lv">exige lv ${t.level}</span></a>`).join('')}</div></div>`).join('')}</div>` : '<div class="muted">Esta forma não é pré-requisito de outra digivolução.</div>';
  const dvCard = d => `<a class="chip" href="#/dnadv/${d.id}">${pic(d.id, 'xs', d.image)}${esc(d.name)}</a>`;
  return { html: `
    <a class="back" href="#/digimon">‹ Digivoluídos</a>
    <div class="hero">${pic(id, 'xl')}<div class="meta"><div class="eyebrow">Digivoluído</div><h1 class="title">${esc(e.name)}</h1>
      ${e.note ? `<p class="lede">${esc(e.note)}</p>` : ''}
      <div class="chips" style="margin-top:16px"><a class="btn" href="#/calc/_/${id}">Calcular o que falta</a><a class="btn ghost" href="#/tree">Ver na árvore</a></div></div></div>
    <div class="grid g-2" style="margin-top:20px">
      ${statBlock('Bônus de atributos', ['Attack', ...BASE.slice(2)].map(k => [k, e.bonus[k], null, mx(k)]), 100)}
      ${statBlock('Elementos', ELEMS.map(k => [k, e.elements[k], null, 120]), 120, k => k.toLowerCase())}
    </div>
    <div class="card" style="margin-top:16px"><h3 style="font-size:19px;margin-bottom:12px">Resistências a status</h3><div class="res">${RES.map(k => `<div><b>${e.resist[k]}</b><span>${pt(k)}</span></div>`).join('')}</div></div>
    <h2 class="sub">Técnicas</h2><div class="grid g-2">${e.techs.map(techCard).join('')}</div>
    <h2 class="sub">Conexões</h2>
    <div class="grid g-2">
      ${miniRow('Como obter (por rookie)', evolveFrom)}
      ${miniRow('Leva a…', evolveTo)}
      ${miniRow('Blast Digivolution', blasts.length ? `<div class="rows">${blasts.map(x => `<div class="row"><a href="${href(x.r.id)}">${pic(x.r.id, 'sm')}</a><div class="grow"><a href="${href(x.r.id)}"><b>${x.r.name}</b></a></div><span class="chip stat">a partir do nível ${x.b.level}</span></div>`).join('')}</div>` : '<div class="muted">Não é Blast Digivolution de nenhum rookie.</div>')}
      ${miniRow('DNA DV', (dvOut.length || dvIn.length) ? `${dvOut.length ? `<div class="muted small" style="margin:6px 0">Resultado de</div><div class="rows">${dvOut.map(d => `<div class="row"><div class="grow">${dvCard(d)}</div><div class="chips">${d.combos.map(c => c.map(x => `<a class="chip" href="${href(x)}">${esc(nameOf(x))}</a>`).join(' + ')).join(' ou ')}</div></div>`).join('')}</div>` : ''}
        ${dvIn.length ? `<div class="muted small" style="margin:10px 0 6px">Participa de</div><div class="chips">${dvIn.map(dvCard).join('')}</div>` : ''}` : '<div class="muted">Não participa de nenhuma DNA DV.</div>')}
    </div>` };
}

/* --- DNA DV --- */
function dnadv(sel) {
  const card = d => `<div class="card" id="dv-${d.id}"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${d.digimonId ? `<a href="${href(d.digimonId)}">${pic(d.id, 'lg', d.image)}</a>` : pic(d.id, 'lg', d.image)}
    <div style="flex:1;min-width:200px"><div class="eyebrow">Técnica DNA DV</div><h3 style="font-size:26px;margin-bottom:10px">${esc(d.name)}</h3>
    ${d.combos.map(c => `<div class="chips" style="margin-bottom:6px">${c.map((x, i) => `${i ? '<span class="muted" style="align-self:center">+</span>' : ''}<a class="chip" style="padding:5px 12px 5px 5px" href="${href(x)}">${pic(x, 'xs')}${esc(nameOf(x))}</a>`).join('')}</div>`).join('')}</div></div>
    <div class="kv" style="margin-top:16px">
      <div><span>Tipo</span><b>${esc(TYPE_PT(d.type))}</b></div><div><span>Custo MP</span><b>${d.mp}</b></div><div><span>Precisão</span><b>${d.accuracy}</b></div><div><span>Poder</span><b>${d.power}</b></div>
      <div><span>Elemento</span><b>${elChip(d.element)}</b></div><div class="wide"><span>Efeito</span><b>${esc(d.effect)}</b></div></div></div>`;
  return { html: `${head('Database', 'DNA DV', 'Ataque combinado de dois Digimon durante a troca. Os dois perdem MP, mas só os atributos do primeiro contam.')}
    <div class="grid g-2">${D.dnaDV.map(card).join('')}</div>`,
  mount() { if (sel) { const el = $('#dv-' + sel); if (el) el.scrollIntoView({ block: 'center' }); } } };
}

/* --- EXP --- */
function expPage() {
  const cols = D.expTable.columns;
  let mark = null;
  return { html: `${head('Referência', 'Tabela de EXP', 'EXP total acumulada necessária para cada nível.')}
    <div class="card" style="margin-bottom:20px"><h3 style="font-size:19px;margin-bottom:12px">Quanto falta?</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;align-items:end">
        <label class="f">Rookie<select id="xr">${ROOK.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}</select></label>
        <label class="f">Nível atual<input type="number" id="xa" min="1" max="99" value="1"></label>
        <label class="f">Nível desejado<input type="number" id="xb" min="1" max="99" value="99"></label>
        <label class="f">EXP restante<input type="text" id="xo" readonly style="font-weight:700;font-size:20px"></label></div></div>
    <div class="table-wrap"><table><thead><tr><th>Lv</th>${cols.map(c => `<th data-c="${c}"><a href="#/rookie/${c}">${pic(c, 'xs')}${nameOf(c)}</a></th>`).join('')}</tr></thead>
    <tbody>${D.expTable.rows.map(r => `<tr data-l="${r[0]}"><td>${r[0]}</td>${r.slice(1).map((v, i) => `<td data-c="${cols[i]}">${fmt(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  mount() {
    const calc = () => {
      const rid = $('#xr').value, ci = cols.indexOf(rid) + 1;
      let a = Math.min(99, Math.max(1, +$('#xa').value || 1)), b = Math.min(99, Math.max(1, +$('#xb').value || 1));
      const ex = l => D.expTable.rows[l - 1][ci];
      $('#xo').value = b > a ? fmt(ex(b) - ex(a)) : '0';
      $$('td[data-c],th[data-c]').forEach(c => c.classList.toggle('hl', c.dataset.c === rid));
      $$('tbody tr').forEach(tr => { const l = +tr.dataset.l; tr.classList.toggle('mark', l === a || l === b); });
    };
    ['xr', 'xa', 'xb'].forEach(i => $('#' + i).oninput = calc);
    calc();
  } };
}

/* --- Calculator --- */
const calcState = Object.assign({ rookie: ROOK[0].id, rlv: 1, stats: {}, lv: {}, target: '' }, store.get('calc', {}));
const saveCalc = () => store.set('calc', calcState);
function reqStatus(rid, tid) {
  const q = REQ[rid][tid], miss = [];
  q.digimon.forEach(p => {
    const cur = isRookie(p.id) ? calcState.rlv : (calcState.lv[p.id] || 0);
    if (cur < p.level) miss.push({ kind: 'lv', id: p.id, need: p.level, cur });
  });
  q.stats.forEach(s => { const cur = +calcState.stats[s.stat] || 0; if (cur < s.value) miss.push({ kind: 'stat', stat: s.stat, need: s.value, cur }); });
  return { ok: !miss.length, miss, q };
}
function makePlan(rid, target) {
  const R = REQ[rid], need = {}, order = [], statNeed = {}, visiting = new Set();
  const want = (id, lvl) => {
    const had = need[id] != null;
    need[id] = Math.max(need[id] || 0, lvl);
    if (had || isRookie(id)) { if (isRookie(id) && !had) order.push(id); return; }
    if (visiting.has(id)) return;
    visiting.add(id);
    if ((calcState.lv[id] || 0) === 0) {
      R[id].digimon.forEach(p => want(p.id, p.level));
      R[id].stats.forEach(s => statNeed[s.stat] = Math.max(statNeed[s.stat] || 0, s.value));
    }
    visiting.delete(id);
    order.push(id);
  };
  want(target, 1);
  return { need, order, statNeed };
}
function calc(rid, tid) {
  if (rid && rid !== '_' && isRookie(rid)) calcState.rookie = rid;
  if (tid && byId[tid] && !isRookie(tid)) calcState.target = tid;
  saveCalc();
  return { html: `${head('Ferramenta', 'Calculadora de evolução', 'Informe o rookie, o nível e os atributos. Veja para onde pode digivoluir agora — ou marque um objetivo e descubra o que falta.')}
    <div class="calc">
      <div class="card" id="cform"></div>
      <div id="cres"></div>
    </div>`,
  mount() { renderCalcForm(); renderCalcRes(); } };
}
function renderCalcForm() {
  const f = $('#cform'), s = calcState;
  f.innerHTML = `
    <label class="f" style="margin-bottom:6px">Rookie</label>
    <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px">${ROOK.map(r => `<button type="button" data-cr="${r.id}" class="chip" style="flex-direction:column;border-radius:14px;padding:8px 2px;${r.id === s.rookie ? 'background:var(--accent-soft);color:var(--accent);font-weight:600' : ''}">${pic(r.id, 'sm')}<span style="font-size:11px">${r.name}</span></button>`).join('')}</div>
    <label class="f" style="margin-bottom:16px">Nível do rookie<input type="number" id="crlv" min="1" max="99" value="${s.rlv}"></label>
    <label class="f" style="margin-bottom:8px">Atributos atuais</label>
    <div class="stat-inputs">${CALC_STATS.map(k => `<label class="f">${pt(k)}${k === 'Power' ? '' : ''}<input type="number" min="0" max="999" data-st="${k}" value="${s.stats[k] ?? ''}" placeholder="0"></label>`).join('')}</div>
    <details style="margin-top:18px"><summary style="cursor:pointer;font-weight:600">Digivoluídos que já tenho (nível)</summary>
      <div class="muted small" style="margin:8px 0">0 = ainda não obtido. Informe o nível de cada Digimon que já destravou.</div>
      <input type="search" id="chq" placeholder="Filtrar…"><div class="have" id="have"></div></details>
    <button class="btn ghost sm" id="creset" style="margin-top:16px">Limpar tudo</button>`;
  $$('[data-cr]', f).forEach(b => b.onclick = () => { s.rookie = b.dataset.cr; s.target = ''; saveCalc(); renderCalcForm(); renderCalcRes(); });
  $('#crlv').oninput = e => { s.rlv = Math.max(1, Math.min(99, +e.target.value || 1)); saveCalc(); renderCalcRes(); };
  $$('[data-st]', f).forEach(i => i.oninput = () => { s.stats[i.dataset.st] = i.value === '' ? 0 : +i.value; saveCalc(); renderCalcRes(); });
  const drawHave = () => {
    const q = $('#chq').value.trim().toLowerCase();
    $('#have').innerHTML = EVO.filter(e => e.name.toLowerCase().includes(q)).map(e => `<div class="row">${pic(e.id, 'xs')}<div class="grow" style="min-width:0"><b>${esc(e.name)}</b></div><input type="number" min="0" max="99" data-lv="${e.id}" value="${s.lv[e.id] || 0}"></div>`).join('');
    $$('[data-lv]', f).forEach(i => i.oninput = () => { s.lv[i.dataset.lv] = Math.max(0, Math.min(99, +i.value || 0)); saveCalc(); renderCalcRes(); });
  };
  $('#chq').oninput = drawHave; drawHave();
  $('#creset').onclick = () => { s.rlv = 1; s.stats = {}; s.lv = {}; s.target = ''; saveCalc(); renderCalcForm(); renderCalcRes(); };
}
function renderCalcRes() {
  const s = calcState, rid = s.rookie, R = REQ[rid], out = $('#cres');
  const stat = EVO.map(e => ({ e, st: reqStatus(rid, e.id), have: (s.lv[e.id] || 0) > 0 }));
  const now = stat.filter(x => x.st.ok && !x.have), almost = stat.filter(x => !x.st.ok && !x.have && x.st.miss.every(m => m.kind === 'stat') && x.st.miss.length <= 2);
  const owned = stat.filter(x => x.have);
  const cardNow = x => `<div class="row"><a href="${href(x.e.id)}">${pic(x.e.id, 'sm')}</a><div class="grow"><a href="${href(x.e.id)}"><b>${esc(x.e.name)}</b></a><div class="muted small">${esc(reqText(x.st.q))}</div></div><button class="btn ghost sm" data-t="${x.e.id}">Marcar objetivo</button></div>`;
  const cardAlmost = x => `<div class="row"><a href="${href(x.e.id)}">${pic(x.e.id, 'sm')}</a><div class="grow"><a href="${href(x.e.id)}"><b>${esc(x.e.name)}</b></a><div class="chips" style="margin-top:4px">${x.st.miss.map(m => `<span class="chip no">falta ${pt(m.stat)} +${m.need - m.cur}</span>`).join('')}</div></div><button class="btn ghost sm" data-t="${x.e.id}">Marcar objetivo</button></div>`;

  let target = '';
  if (s.target) {
    const t = byId[s.target], p = makePlan(rid, s.target), st = reqStatus(rid, s.target), have = (s.lv[s.target] || 0) > 0;
    const steps = p.order.map(id => {
      const needLv = p.need[id], cur = isRookie(id) ? s.rlv : (s.lv[id] || 0), done = cur >= needLv && (isRookie(id) || cur > 0);
      let text;
      if (isRookie(id)) text = `Subir ${nameOf(id)} até o nível ${needLv} <span class="muted">(atual ${cur})</span>`;
      else if (cur === 0 && id === s.target) text = `Digivoluir para <b>${esc(nameOf(id))}</b> — requisitos: ${esc(reqText(R[id]))}`;
      else if (cur === 0) text = `Destravar <b>${esc(nameOf(id))}</b> (${esc(reqText(R[id]))})${needLv > 1 ? ` e subir até o nível ${needLv}` : ''}`;
      else text = `Subir <b>${esc(nameOf(id))}</b> até o nível ${needLv} <span class="muted">(atual ${cur})</span>`;
      return { id, done, text };
    });
    const statLines = Object.entries(p.statNeed).map(([k, v]) => ({ k, v, cur: +s.stats[k] || 0 }));
    const total = steps.filter(x => !x.done).length + statLines.filter(x => x.cur < x.v).length;
    target = `<div class="card" style="margin-bottom:16px">
      <div class="strip" style="box-shadow:none;padding:0;margin-bottom:12px">${pic(s.target, 'md')}<div class="grow"><div class="eyebrow">Objetivo</div><h2 style="font-size:26px">${esc(t.name)}</h2>
      <div class="chips" style="margin-top:8px">${reqChips(st.q, false)}</div></div><button class="btn ghost sm" id="tclear">Remover</button></div>
      ${have ? '<div class="banner ok">Você já tem este Digimon.</div>' : st.ok ? '<div class="banner ok">Requisitos atendidos! Vença uma batalha para digivoluir.</div>' : `<div class="banner no">${total} ${total === 1 ? 'etapa pendente' : 'etapas pendentes'} para chegar em ${esc(t.name)}.</div>`}
      ${st.ok || have ? '' : `<div class="muted small" style="margin-bottom:6px">Faltam diretamente</div><div class="chips" style="margin-bottom:12px">${st.miss.map(m => m.kind === 'lv' ? `<span class="chip no">${esc(nameOf(m.id))}: lv ${m.cur} → ${m.need}</span>` : `<span class="chip no">${pt(m.stat)}: faltam ${m.need - m.cur}</span>`).join('')}</div>
      <div class="muted small" style="margin-bottom:2px">Caminho completo</div>
      ${steps.map(x => `<div class="step"><span class="check ${x.done ? 'ok' : ''}">${x.done ? '✓' : ''}</span><div>${x.text}</div></div>`).join('')}
      ${statLines.map(x => `<div class="step"><span class="check ${x.cur >= x.v ? 'ok' : ''}">${x.cur >= x.v ? '✓' : ''}</span><div>Atributo <b>${pt(x.k)}</b> ≥ ${x.v} <span class="muted">(atual ${x.cur})</span></div></div>`).join('')}`}
    </div>`;
  }
  out.innerHTML = `
    <div class="card" style="margin-bottom:16px"><label class="f">Marcar objetivo<select id="ctarget"><option value="">Escolha um Digimon…</option>${EVO.map(e => `<option value="${e.id}" ${e.id === s.target ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label></div>
    ${target}
    <div class="card" style="margin-bottom:16px"><h3 style="font-size:20px;margin-bottom:4px">Posso digivoluir para</h3>
      <div class="muted small" style="margin-bottom:8px">${esc(byId[rid].name)} · lv ${s.rlv} — formas liberadas agora e ainda não obtidas</div>
      ${now.length ? `<div class="rows">${now.map(cardNow).join('')}</div>` : '<div class="empty">Nenhuma digivolução disponível com esses valores.</div>'}</div>
    ${almost.length ? `<div class="card" style="margin-bottom:16px"><h3 style="font-size:20px;margin-bottom:8px">Quase lá</h3><div class="rows">${almost.map(cardAlmost).join('')}</div></div>` : ''}
    ${owned.length ? `<div class="card"><h3 style="font-size:20px;margin-bottom:8px">Já obtidos</h3><div class="chips">${owned.map(x => `<a class="chip" href="${href(x.e.id)}">${pic(x.e.id, 'xs')}${esc(x.e.name)} <span class="lv">lv ${s.lv[x.e.id]}</span></a>`).join('')}</div></div>` : ''}`;
  $('#ctarget').onchange = e => { s.target = e.target.value; saveCalc(); renderCalcRes(); };
  $$('[data-t]', out).forEach(b => b.onclick = () => { s.target = b.dataset.t; saveCalc(); renderCalcRes(); out.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  const c = $('#tclear'); if (c) c.onclick = () => { s.target = ''; saveCalc(); renderCalcRes(); };
}

function notFound() { return { html: `${head('Ops', 'Página não encontrada')}<a class="btn" href="#/">Voltar ao início</a>` }; }

/* ---------- router ---------- */
let cleanup = null;
function route() {
  if (window.__redraw) { window.removeEventListener('resize', window.__redraw); window.__redraw = null; }
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [r, a, b] = parts;
  let page;
  switch (r) {
    case undefined: page = home(); break;
    case 'tree': page = tree(a); break;
    case 'rookies': page = rookies(); break;
    case 'rookie': page = rookie(a); break;
    case 'digimon': page = a ? digimon(a) : digimonList(); break;
    case 'dnadv': page = dnadv(a); break;
    case 'exp': page = expPage(); break;
    case 'calc': page = calc(a, b); break;
    default: page = notFound();
  }
  const app = $('#app');
  app.innerHTML = page.html;
  const section = r === 'rookies' ? 'rookie' : r;
  $$('#links a').forEach(l => l.classList.toggle('on', l.dataset.r === section));
  window.scrollTo(0, 0);
  if (page.mount) page.mount();
  document.title = (r ? ({ tree: 'Evoluções', rookies: 'Rookies', rookie: nameOf(a), digimon: a ? nameOf(a) : 'Digivoluídos', dnadv: 'DNA DV', exp: 'Tabela de EXP', calc: 'Calculadora' }[r] || 'DW3') + ' — ' : '') + 'Digimon World 3';
}
$('#theme').onclick = () => {
  const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', cur);
  try { localStorage.setItem('dw3.theme', cur); } catch (e) { }
};
window.addEventListener('hashchange', route);
route();
})();
