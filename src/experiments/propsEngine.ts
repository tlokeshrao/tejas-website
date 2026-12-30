// @ts-nocheck
// Ported from the Claude dashboard; runs against a tiny `dash` shim (see PropsLab.tsx).
export default function run(dash, d3, root) {
const document = {
  querySelectorAll: (q) => root.querySelectorAll(q),
  querySelector: (q) => root.querySelector(q),
  createElement: (t) => window.document.createElement(t),
};

const NAME = {re: 'Receiving yards', c: 'Catches', ru: 'Rushing yards', p: 'Passing yards'}, ORDER = {QB: ['p', 'ru'], RB: ['ru', 're', 'c'], WR: ['re', 'c', 'ru'], TE: ['re', 'c', 'ru']};
const VOL = {re: 'Targets', c: 'Targets', ru: 'Carries', p: 'Pass attempts'}, ALLSTAT = ['ru', 're', 'c', 'p'];
document.querySelectorAll('.pp').forEach(r => { r.style.setProperty('--c0', dash.colors[0]); r.style.setProperty('--c1', dash.colors[1]); });
const rows = id => { const d = dash.data(id); return d.status === 'ok' ? d.data : null; };
const TEXT = new Set(['stat', 'team', 'opp', 'ls', 'q']), toRow = r => { const x = {}; for (const k in r) x[k] = TEXT.has(k) ? r[k] || '' : r[k] === null || r[k] === undefined || r[k] === '' ? null : +r[k]; return x; };
// scored: enough games and a big enough role, and the result was not exactly his normal game
const scored = r => r.act !== null && r.core === 1 && r.games >= 4 && r.med !== null && r.act !== r.med;
const small = r => r.line <= (r.stat === 'c' ? 2 : 15), lined = r => r.line !== null && r.act !== null && !small(r) && r.act !== r.line;
const over = r => r.conf > 50, callOk = r => over(r) === (r.act > r.med), lineOk = r => (r.ls === 'o') === (r.act > r.line);
const sure = r => Math.max(r.conf, 100 - r.conf), lsure = r => r.ls === 'o' ? r.lconf : 100 - r.lconf;
const pc = (a, b) => b ? (100 * a / b).toFixed(0) + '%' : '—', p1 = v => v.toFixed(1) + '%', one = v => String(+(+v).toFixed(1)), plus = v => (+v.toFixed(1) > 0 ? '+' : '') + one(v), num = n => n.toLocaleString('en-US');
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const most = n => n === 1 ? 'the most' : ord(n) + ' most';
const plain = s => s.normalize('NFD').toLowerCase().replace(/[^a-z ]/g, '');
let raw = null, GAMES = null, rawP = null, PEOPLE = null;
const games = () => { const d = rows('games'); if (!d) return null; if (d !== raw) { raw = d; GAMES = d.map(toRow); } return GAMES; };
const people = () => { const d = rows('people'); if (!d) return null; if (d !== rawP) { rawP = d; PEOPLE = new Map(d.map(p => [+p.id, {...p, id: +p.id, rk: p.rk === null || p.rk === '' ? null : +p.rk}])); } return PEOPLE; };
const two = (td, a, b) => { td.append('b').text(a); if (b) td.append('small').text(b); };

dash.calc('record', {
  inputs: ['games'],
  title: 'Record against normal games and lines',
  description: 'How often our call was right by stat, season and confidence, beside always saying under. Only players with 4 or more games and a regular role are counted, and small lines are left out.',
  fn: games => {
    const g = {}, n = v => v === null || v === '' || v === undefined ? null : +v;
    const add = (kind, label, o) => { const x = g[kind + '|' + label] ??= {kind, label, n: 0, right: 0, beat: 0, on: 0, oright: 0, need: 0}; for (const k in o) x[k] += o[k]; x.n++; };
    for (const r of games) {
      const act = n(r.act), med = n(r.med), line = n(r.line); if (act === null) continue;
      if (+r.core === 1 && +r.games >= 4 && med !== null && act !== med) {
        const o = +r.conf > 50, beat = act > med, v = {right: +(o === beat), beat: +beat, on: +o, oright: +(o && beat)}, c = Math.max(+r.conf, 100 - r.conf);
        add('med', 'all', v); add('med', r.stat, v); add('med', 'all' + r.season, v); add('med', r.stat + r.season, v);
        add('conf', c < 55 ? '50 to 55% sure' : c < 60 ? '55 to 60% sure' : c < 65 ? '60 to 65% sure' : c < 70 ? '65 to 70% sure' : '70% sure or more', v);
      }
      if (line !== null && line > (r.stat === 'c' ? 2 : 15) && act !== line) {
        const o = r.ls === 'o', v = {right: +(o === act > line), beat: +(act > line), need: 1 / +(o ? r.over : r.under)};
        add('line', 'all', v); add('line', r.stat, v);
      }
    }
    return Object.values(g);
  }
});
const rec = (kind, label) => rows('record')?.find(r => r.kind === kind && r.label === label);
dash.draw('total', el => {
  const a = rec('med', 'all'), f = el.dataset.f; if (!a) return void (el.textContent = '—');
  el.textContent = {n: num(a.n), beat: p1(100 * a.beat / a.n), rate: p1(100 * a.right / a.n), under: p1(100 - 100 * a.beat / a.n)}[f];
});

// ---- lines typed in for games not played yet, kept in this browser
const typed = (() => { try { return JSON.parse(localStorage.getItem('pp-lines')) || {}; } catch { return {}; } })();
const SEEN = {'17|Ashton Jeanty|Receiving yards': 30.5, '17|Jaxon Smith-Njigba|Receiving yards': 107.5, '17|Kenneth Walker III|Rushing yards': 83.5, '17|Justin Jefferson|Receiving yards': 82.5, '17|Jahmyr Gibbs|Rushing yards': 90.5};
const key = r => [r.week, people().get(r.id).name, NAME[r.stat]].join('|');
function judge(r) {
  if (r.line !== null) return {line: r.line, side: r.ls, conf: lsure(r)};
  if (r.act !== null) return {line: null};
  const k = key(r), line = k in typed ? typed[k] : SEEN[k] ?? null;
  if (line === null || !isFinite(line) || !r.q) return {line: null, open: true};
  const q = r.q.split('|').map(Number); let p;  // q holds the 2%, 4% ... 98% outcomes
  if (line <= q[0]) p = 0.98; else if (line >= q.at(-1)) p = 0.02;
  else { const i = q.findIndex(v => v > line), a = q[i - 1], b = q[i]; p = 1 - 0.02 * (i + (line - a) / (b - a)); }
  const o = 100 / (1 + Math.exp(0.1367 - 0.1928 * Math.log(p / (1 - p)))), side = r.exp > line ? 'o' : 'u';
  return {line: +line, side, conf: side === 'o' ? o : 100 - o, open: true};
}
const setLine = (r, v) => { typed[key(r)] = v === '' ? null : +v; try { localStorage.setItem('pp-lines', JSON.stringify(typed)); } catch {} };
const lineBox = (at, r, line, after) => at.append('input').attr('type', 'number').attr('step', 0.5).attr('min', 0).attr('inputmode', 'decimal').attr('placeholder', 'Line').attr('aria-label', `Line for ${people().get(r.id).name}, ${NAME[r.stat]}`).property('value', line ?? '').on('input', function () { setLine(r, this.value); after(judge(r)); });
const lineText = j => j.line === null ? ['—'] : [`${j.side === 'o' ? 'Over' : 'Under'} ${one(j.line)}`, p1(j.conf)];
// normal, expected, gap, call, actual, line and side: the same cells in both tables
function cells(tr, r) {
  const td = c => tr.append('td').attr('class', c || null), none = r.med === null;
  td().text(none ? '—' : one(r.med)); two(td(), one(r.exp), `${r.lo} to ${r.hi}`);
  td().text(none ? '—' : plus(r.exp - r.med));
  if (none) td('l').text('—'); else two(td('l'), `${over(r) ? 'Over' : 'Under'} ${p1(sure(r))}`, r.act === null ? null : r.act === r.med ? 'Even' : (callOk(r) ? '✓ Right' : '✗ Wrong') + (scored(r) ? '' : ', not scored'));
  if (r.act === null) td().text('Not played'); else two(td(), String(r.act), none ? null : `${plus(r.act - r.med)} vs normal`);
  const j = judge(r), l = td(), s = td('l');
  const side = j => { s.selectAll('*').remove(); s.text(''); const [a, b] = lineText(j); if (j.line === null) return s.text(a); two(s, `${a}, ${b}`, r.act === null ? null : r.act === r.line ? 'Even' : lineOk(r) ? '✓ Right' : '✗ Wrong'); };
  if (j.open) lineBox(l, r, j.line, side); else l.text(j.line === null ? '—' : one(j.line));
  side(j);
}
const touches = r => [r.vol === null ? one(r.evol) : String(r.vol), r.vol === null ? (r.uvol === null ? 'expected' : `expected, usually ${one(r.uvol)}`) : `expected ${one(r.evol)}`];

// ---- one player
const P = {id: null, stat: null, season: 2026, view: 'out'}, START = 'Chuba Hubbard';
function current() {
  const pp = people(), G = games(); if (!pp || !G) return null;
  if (P.id === null || !pp.has(P.id)) { let n = START; try { n = localStorage.getItem('pp-player') || START; } catch {} const all = [...pp.values()]; P.id = (all.find(p => p.name === n) ?? all[0]).id; }
  const p = pp.get(P.id), all = G.filter(r => r.id === P.id), has = ORDER[p.position].filter(s => all.some(r => r.stat === s));
  if (!has.includes(P.stat)) P.stat = has[0];
  const mine = all.filter(r => r.stat === P.stat);
  return {p, has, mine, list: mine.filter(r => !P.season || r.season === P.season).sort((a, b) => a.season - b.season || a.week - b.week)};
}
const drawPlayer = () => ['who', 'stats', 'next', 'season', 'facts', 'volhead', 'log'].forEach(n => dash.draw(n));
const seasonBox = () => document.querySelectorAll('#pp-season');
function choose(id, jump, stat) {
  P.id = id; if (stat) P.stat = stat; try { localStorage.setItem('pp-player', people().get(id).name); } catch {}
  if (P.season && !games().some(r => r.id === id && r.season === P.season)) { P.season = 0; seasonBox().forEach(b => { b.value = 0; }); }
  drawPlayer();
  if (jump) document.querySelector('#player')?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'});
}
seasonBox().forEach(b => b.addEventListener('change', () => { P.season = +b.value; drawPlayer(); }));
document.querySelectorAll('#pp-view').forEach(b => b.addEventListener('change', () => { P.view = b.value; document.querySelectorAll('[data-key=out]').forEach(k => { k.hidden = P.view === 'vol'; }); dash.draw('season'); }));
dash.draw('who', el => {
  const c = current(); el.replaceChildren(); if (!c) return;
  const d = d3.select(el); d.append('h2').text(c.p.name);
  d.append('span').attr('class', 'pp-small').text(`${c.p.position}, ${c.p.team}` + (c.p.rk === null ? '' : `. ${c.p.position}${c.p.rk} by recent scoring`));
});
dash.draw('stats', el => {
  const c = current(); if (!c) return el.replaceChildren();
  d3.select(el).selectAll('button').data(c.has, s => s).join('button').order().attr('type', 'button').attr('aria-pressed', s => s === P.stat).text(s => NAME[s]).on('click', (e, s) => { P.stat = s; drawPlayer(); });
});
const fact = (d, t, v, note) => { const x = d.append('div'); x.append('dt').text(t); const dd = x.append('dd').text(v); if (note) dd.append('small').text(note); return dd; };
const matchup = r => `${r.home ? 'vs' : 'at'} ${r.opp}` + (r.allow === null ? '' : `, allows ${most(r.allow)}`);
dash.draw('next', el => {
  const c = current(); el.replaceChildren(); if (!c) return;
  const r = c.mine.filter(r => r.act === null)[0] ?? [...c.mine].sort((a, b) => b.season - a.season || b.week - a.week)[0], d = d3.select(el); if (!r) return;
  const up = r.act === null, j = judge(r);
  fact(d, up ? `Next game, week ${r.week}` : `Latest, ${r.season} week ${r.week}`, `${r.home ? 'vs' : 'at'} ${r.opp}`, r.allow === null ? null : `Allows ${most(r.allow)} to ${c.p.position}s`);
  fact(d, 'Normal game', r.med === null ? '—' : one(r.med), r.l3 === null ? null : `${one(r.l3)} over his last 3`);
  fact(d, 'We expect', one(r.exp), `${r.lo} to ${r.hi} half the time` + (r.med === null ? '' : `, ${plus(r.exp - r.med)} from normal`));
  if (r.med !== null) fact(d, 'Our call', over(r) ? 'Over normal' : 'Under normal', `${p1(sure(r))} sure`);
  fact(d, `Expected ${VOL[r.stat].toLowerCase()}`, one(r.evol), r.uvol === null ? null : `Usually ${one(r.uvol)}`);
  if (up) { const dd = fact(d, 'Line', ''), out = () => { const [a, b] = lineText(judge(r)); note.text(b ? `${a}, ${b} sure` : 'Type one in'); }; lineBox(dd, r, j.line, out); const note = dd.append('small'); out(); }
  else fact(d, 'Actual', String(r.act), j.line === null ? null : `Line was ${one(j.line)}`);
});
dash.draw('facts', el => {
  const c = current(); el.replaceChildren(); if (!c) return;
  const d = d3.select(el), s = c.list.filter(scored), l = c.list.filter(lined), n = s.length, sum = (a, f) => a.filter(f).length;
  if (!n) fact(d, 'Beat his normal game', '—', 'Too few games or too small a role to score');
  else {
    fact(d, 'Beat his normal game', `${sum(s, r => r.act > r.med)} of ${n}`, pc(sum(s, r => r.act > r.med), n));
    fact(d, 'Our calls right', `${sum(s, callOk)} of ${n}`, pc(sum(s, callOk), n));
    fact(d, 'Actual minus expected', plus(d3.mean(s, r => r.act - r.exp)), `Off by ${one(d3.mean(s, r => Math.abs(r.act - r.exp)))} on average`);
  }
  if (l.length) {
    fact(d, 'Went over the line', `${sum(l, r => r.act > r.line)} of ${l.length}`, pc(sum(l, r => r.act > r.line), l.length));
    fact(d, 'Our side of the line right', `${sum(l, lineOk)} of ${l.length}`, pc(sum(l, lineOk), l.length));
  }
});
const tipBox = el => d3.select(el).append('div').attr('class', 'pp-tip').attr('hidden', true);
const placeTip = (tip, w, cx, text, top) => { tip.attr('hidden', null).text(text); const n = tip.node().offsetWidth; tip.style('left', Math.max(0, Math.min(w - n, cx + 14 + n > w ? cx - n - 14 : cx + 14)) + 'px').style('top', (top ?? 8) + 'px'); };
const story = r => `${r.season} week ${r.week} ${r.home ? 'vs' : 'at'} ${r.opp}\nNormal ${r.med === null ? 'not set yet' : one(r.med)}\nWe expected ${one(r.exp)} (${r.lo} to ${r.hi})${r.med === null ? '' : `\nCall: ${over(r) ? 'over' : 'under'} normal, ${p1(sure(r))} sure`}\n${judge(r).line === null ? 'No line' : 'Line ' + one(judge(r).line)}\n${r.act === null ? 'Not played yet' : 'Actual ' + r.act}\n${VOL[r.stat]}: ${r.vol === null ? '' : r.vol + ', '}expected ${one(r.evol)}${r.uvol === null ? '' : ', usually ' + one(r.uvol)}`;
dash.draw('season', el => {
  const c = current(); if (!c) return;
  const box = el.clientWidth; if (!box) return;
  el.replaceChildren();
  const L = P.view === 'gap' ? c.list.filter(r => r.med !== null) : c.list; if (!L.length) { el.textContent = 'No games for this stat and season.'; return; }
  const V = {out: r => ({e: r.exp, a: r.act, n: r.med, l: judge(r).line, lo: r.lo, hi: r.hi}), vol: r => ({e: r.evol, a: r.vol, n: r.uvol, l: null}), gap: r => ({e: r.exp - r.med, a: r.act === null ? null : r.act - r.med, n: 0, l: judge(r).line === null ? null : judge(r).line - r.med, lo: r.lo - r.med, hi: r.hi - r.med})}[P.view], D = L.map(V);
  const m = {t: 12, r: 8, b: P.season ? 26 : 42, l: 44}, H = 300, w = Math.max(box, m.l + m.r + L.length * (P.season ? 13 : 24)), vals = D.flatMap(v => [v.e, v.a, v.n, v.l, v.lo, v.hi]).filter(v => v !== null && v !== undefined);
  const x = d3.scaleBand(d3.range(L.length), [m.l, w - m.r]).paddingInner(0.3), y = d3.scaleLinear([Math.min(0, d3.min(vals)), (d3.max(vals) || 1) * 1.05], [H - m.b, m.t]).nice(), mid = i => x(i) + x.bandwidth() / 2;
  const svg = d3.select(el).append('svg').attr('width', w).attr('height', H).attr('role', 'img').attr('aria-label', `${c.p.name}, ${NAME[P.stat].toLowerCase()} by week: what we expected, a normal game and the actual result. The table below has the same numbers.`);
  for (const t of y.ticks(5)) { svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(t)).attr('y2', y(t)).style('stroke', 'var(--cds-chart-grid)'); svg.append('text').attr('x', m.l - 8).attr('y', y(t) + 4).attr('text-anchor', 'end').text(P.view === 'gap' && t > 0 ? '+' + t : t); }
  D.forEach((v, i) => { if (v.n === null) return; svg.append('line').attr('x1', x(i) - x.step() * 0.15).attr('x2', x(i) + x.step() * 0.85).attr('y1', y(v.n)).attr('y2', y(v.n)).style('stroke', 'var(--color-fg-muted)').attr('stroke-width', 2).attr('opacity', 0.6); });
  const b = Math.min(24, x.bandwidth()), tip = tipBox(el);
  L.forEach((r, i) => {
    const v = D[i], cx = mid(i), g = svg.append('g');
    if (v.lo !== undefined) g.append('rect').attr('x', cx - 4).attr('width', 8).attr('rx', 4).attr('y', y(v.hi)).attr('height', Math.max(2, y(v.lo) - y(v.hi))).style('fill', 'var(--c0)').attr('opacity', 0.28);
    if (v.l !== null) g.append('line').attr('x1', cx - b / 2).attr('x2', cx + b / 2).attr('y1', y(v.l)).attr('y2', y(v.l)).style('stroke', 'var(--color-fg)').attr('stroke-width', 3);
    const dot = (q, col) => g.append('circle').attr('cx', cx).attr('cy', y(q)).attr('r', x.step() < 19 ? 4 : 5).style('fill', `var(${col})`).style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
    dot(v.e, '--c0'); if (v.a !== null) dot(v.a, '--c1');
    svg.append('text').attr('x', cx).attr('y', H - m.b + 17).attr('text-anchor', 'middle').text(x.step() < 19 && (L.length - 1 - i) % 2 ? '' : r.week);
    if (!P.season && (!i || L[i - 1].season !== r.season)) svg.append('text').attr('class', 'b').attr('x', x(i)).attr('y', H - 6).text(r.season);
    svg.append('rect').attr('x', x(i) - x.step() * 0.15).attr('width', x.step()).attr('y', 0).attr('height', H).attr('fill', 'transparent').on('pointerenter pointerdown', () => placeTip(tip, w, cx, story(r))).on('pointerleave', () => tip.attr('hidden', true));
  });
  el.scrollLeft = w;
});
dash.draw('volhead', el => { current(); el.textContent = VOL[P.stat] ?? 'Targets'; });
dash.draw('log', el => {
  const c = current(); el.replaceChildren(); if (!c) return;
  for (const r of [...c.list].reverse()) {
    const tr = d3.select(el).append('tr').attr('class', r.act === null ? 'next' : null);
    two(tr.append('td').attr('class', 'l'), `${P.season ? '' : r.season + ' '}Week ${r.week}`, matchup(r));
    cells(tr, r); two(tr.append('td'), ...touches(r)); tr.append('td').text(r.snap === null ? '—' : r.snap + '%');
  }
});

// ---- search box
let found = [], at = 0;
const boxes = document.querySelectorAll('#pp-q'), lists = () => document.querySelectorAll('#pp-hits');
const show = on => { lists().forEach(l => { l.hidden = !on; }); boxes.forEach(b => b.setAttribute('aria-expanded', on)); if (on) dash.draw('hits'); };
const take = p => { boxes.forEach(b => { b.value = ''; }); show(false); choose(p.id); };
dash.draw('hits', el => {
  el.replaceChildren(...found.map((p, i) => {
    const li = document.createElement('li'), s = document.createElement('span');
    li.setAttribute('role', 'option'); li.setAttribute('aria-selected', i === at); s.textContent = `${p.position}, ${p.team}`; li.append(p.name, s);
    li.addEventListener('pointerdown', e => { e.preventDefault(); take(p); }); return li;
  }));
  if (!found.length) { const li = document.createElement('li'); li.textContent = 'No player by that name'; el.append(li); }
  el.children[at]?.scrollIntoView({block: 'nearest'});
});
boxes.forEach(b => {
  const look = () => {
    const f = plain(b.value).trim(), pp = people(); if (!f || !pp) return show(false);
    const start = p => plain(p.name).split(' ').some(w => w.startsWith(f)) || plain(p.name).startsWith(f);
    found = [...pp.values()].filter(p => plain(p.name).includes(f) || p.team.toLowerCase() === f).sort((x, y) => start(y) - start(x) || (x.rk ?? 999) - (y.rk ?? 999)).slice(0, 12); at = 0; show(true);
  };
  b.addEventListener('input', look); b.addEventListener('focus', look); b.addEventListener('blur', () => show(false));
  b.addEventListener('keydown', e => {
    if (e.key === 'Escape') return show(false);
    if (b.getAttribute('aria-expanded') !== 'true' || !found.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length; dash.draw('hits'); }
    if (e.key === 'Enter') { e.preventDefault(); take(found[at]); }
  });
});

// ---- trends: what each factor's groups are. cut: a value falls in the first group whose limit it is under
const rel = (a, b) => a === null || b === null ? null : a / Math.max(b, 0.5) - 1;
const far = w => ['30%+ below ' + w, '15 to 30% below', 'Up to 15% below', 'Up to 15% above', '15 to 30% above', '30%+ above ' + w], FAR = [-0.3, -0.15, 0, 0.15, 0.3, Infinity];
const F = {
  gap: {v: r => rel(r.exp, r.med), cut: FAR, lab: far('normal')},
  conf: {v: sure, cut: [55, 60, 65, 70, 101], lab: ['50 to 55%', '55 to 60%', '60 to 65%', '65 to 70%', '70% or more']},
  lgap: {v: r => r.line === null ? null : rel(r.exp, r.line), cut: FAR, lab: far('the line')},
  ln: {v: r => rel(r.line, r.med), cut: FAR, lab: far('normal')},
  role: {v: r => rel(r.evol, r.uvol), cut: [-0.2, -0.1, 0, 0.1, 0.25, Infinity], lab: ['20%+ fewer', '10 to 20% fewer', 'Up to 10% fewer', 'Up to 10% more', '10 to 25% more', '25%+ more']},
  gone: {v: r => r.gone, cut: [5, 15, 30, Infinity], lab: ['Under 5%', '5 to 15%', '15 to 30%', '30% or more']},
  form: {v: r => rel(r.l3, r.med), cut: [-0.4, -0.15, 0.15, 0.4, Infinity], lab: ['40%+ below', '15 to 40% below', 'Within 15%', '15 to 40% above', '40%+ above']},
  allow: {v: r => r.allow, cut: [6.5, 12.5, 20.5, 26.5, Infinity], lab: ['Softest 6', '7th to 12th', '13th to 20th', '21st to 26th', 'Toughest 6']},
  spread: {v: r => r.spread, cut: [-6.9, -2.9, 2.9, 6.9, Infinity], lab: ['Underdog by 7+', 'Underdog by 3 to 6.5', 'Within 2.5', 'Favored by 3 to 6.5', 'Favored by 7+']},
  imp: {v: r => r.imp, cut: [17, 20, 23, 26, Infinity], lab: ['Under 17', '17 to 20', '20 to 23', '23 to 26', '26 or more']},
  home: {v: r => r.home, cut: [0.5, 2], lab: ['Away', 'Home']},
  games: {v: r => r.games, cut: [6.5, 9.5, 12.5, 99], lab: ['4 to 6', '7 to 9', '10 to 12', '13 or more']},
  pos: {v: r => ['QB', 'RB', 'WR', 'TE'].indexOf(people().get(r.id).position), cut: [0.5, 1.5, 2.5, 3.5], lab: ['QB', 'RB', 'WR', 'TE']},
  stat: {v: r => ALLSTAT.indexOf(r.stat), cut: [0.5, 1.5, 2.5, 3.5], lab: ALLSTAT.map(s => NAME[s])}
};
const group = (f, r) => { const v = F[f].v(r); return v === null || Number.isNaN(v) ? -1 : F[f].cut.findIndex(c => v < c); };
const M = {beat: {use: scored, hit: r => r.act > r.med, say: 'beat their normal game'}, ok: {use: scored, hit: callOk, say: 'landed on the side we called'}, lover: {use: r => scored(r) && lined(r), hit: r => r.act > r.line, say: 'went over the line'}, lok: {use: r => scored(r) && lined(r), hit: lineOk, say: 'landed on our side of the line'}};
const T = {by: 'gap', by2: '', m: 'beat', stat: '', pos: '', season: 0, call: ''};
const pick = (f, r) => (!f.stat || r.stat === f.stat) && (!f.season || r.season === f.season) && (!f.call || (r.conf !== null && over(r) === (f.call === 'o'))) && (!f.pos || people().get(r.id).position === f.pos);
const trendRows = () => { const G = games(); return G && people() ? G.filter(r => M[T.m].use(r) && pick(T, r)) : null; };
const tally = (d, hit) => ({n: d.length, k: d.filter(hit).length});
dash.draw('trendnote', el => {
  const d = trendRows(); if (!d) return el.replaceChildren();
  const m = M[T.m], a = tally(d, m.hit); if (!a.n) return void (el.textContent = 'No games match these filters.');
  let s = `Overall, ${num(a.k)} of ${num(a.n)} (${p1(100 * a.k / a.n)}) ${m.say}.`;
  if (!T.by2) {
    const g = F[T.by].lab.map((lab, i) => ({lab, ...tally(d.filter(r => group(T.by, r) === i), m.hit)})).filter(x => x.n >= 50).sort((x, y) => y.k / y.n - x.k / x.n);
    if (g.length > 1) { const hi = g[0], lo = g.at(-1); s += ` Highest: ${hi.lab} (${pc(hi.k, hi.n)}). Lowest: ${lo.lab} (${pc(lo.k, lo.n)}).`; }
  }
  el.textContent = s;
});
dash.draw('trend', el => {
  const d = trendRows(); el.replaceChildren(); if (!d?.length) return;
  const m = M[T.m], all = tally(d, m.hit), base = 100 * all.k / all.n, S = d3.select(el);
  if (!T.by2 || T.by2 === T.by) {
    const box = S.append('div').attr('class', 'pp-bars');
    F[T.by].lab.forEach((lab, i) => {
      const {n, k} = tally(d.filter(r => group(T.by, r) === i), m.hit); if (!n) return;
      const v = 100 * k / n, e = 196 * Math.sqrt(v / 100 * (1 - v / 100) / n), row = box.append('div').attr('class', 'pp-bar');
      row.append('span').text(lab); const t = row.append('div').attr('class', 'pp-track');
      t.append('i').attr('class', n < 50 ? 'few' : null).style('width', v + '%'); if (n > 1) t.append('s').style('left', Math.max(0, v - e) + '%').style('width', Math.min(100, v + e) - Math.max(0, v - e) + '%'); t.append('u').style('left', base + '%');
      const o = row.append('span'); o.append('b').text(p1(v)); o.append('small').text(`${num(k)} of ${num(n)}`);
    });
    return;
  }
  const R = F[T.by].lab, C = F[T.by2].lab, g = new Map(); for (const r of d) { const k = group(T.by, r) + '|' + group(T.by2, r), x = g.get(k) ?? {n: 0, k: 0}; x.n++; x.k += m.hit(r); g.set(k, x); }
  const tb = S.append('div').attr('class', 'pp-scroll').append('table').attr('class', 'pp-grid pp-board'), hr = tb.append('thead').append('tr'); hr.append('th').attr('class', 'l'); C.forEach(c => hr.append('th').text(c));
  const body = tb.append('tbody');
  R.forEach((lab, i) => { const tr = body.append('tr'); tr.append('td').attr('class', 'l').text(lab); C.forEach((c, j) => {
    const x = g.get(i + '|' + j), td = tr.append('td').attr('class', 'h'); if (!x) return td.text('—');
    const v = 100 * x.k / x.n, off = v - base; two(td, pc(x.k, x.n), `${num(x.k)} of ${num(x.n)}${x.n < 50 ? ', few' : ''}`);
    if (x.n >= 50) td.style('background', `color-mix(in srgb, var(${off > 0 ? '--c0' : '--c1'}) ${Math.min(45, Math.abs(off) * 1.8).toFixed(0)}%, var(--color-panel))`);
  }); });
  const k = S.append('div').attr('class', 'pp-key pp-small').style('margin-top', '10px');
  for (const [c, t] of [['--c0', 'Above the overall rate'], ['--c1', 'Below it']]) { const s = k.append('span'); s.append('i').style('background', `color-mix(in srgb, var(${c}) 45%, var(--color-panel))`); s.append('span').text(t); }
  k.append('span').text('No shading: fewer than 50 games');
});
document.querySelectorAll('[data-t]').forEach(e => e.addEventListener('change', () => { const k = e.dataset.t; T[k] = k === 'season' ? +e.value : e.value; dash.draw('trendnote'); dash.draw('trend'); }));

// ---- every game as a dot
const S = {x: 'gap', y: 'act', stat: 're', pos: '', season: 2026};
const X = {gap: r => r.exp - r.med, ln: r => r.line === null ? null : r.line - r.med, lgap: r => r.line === null ? null : r.exp - r.line, role: r => r.uvol === null ? null : r.evol - r.uvol, form: r => r.l3 === null ? null : r.l3 - r.med};
const Y = {act: r => r.act - r.med, aline: r => r.line === null ? null : r.act - r.line, aexp: r => r.act - r.exp, avol: r => r.vol === null ? null : r.vol - r.evol};
const XL = {gap: 'Our number minus normal', ln: 'Line minus normal', lgap: 'Our number minus the line', role: 'Expected touches minus usual', form: 'Last 3 games minus normal'}, YL = {act: 'Actual minus normal', aline: 'Actual minus the line', aexp: 'Actual minus our number', avol: 'Actual touches minus expected'};
const dots = () => { const G = games(); return G && people() ? G.filter(r => scored(r) && pick({...S, call: ''}, r)).map(r => ({r, x: X[S.x](r), y: Y[S.y](r)})).filter(d => d.x !== null && d.y !== null) : null; };
dash.draw('dotnote', el => {
  const d = dots(); if (!d) return el.replaceChildren(); if (d.length < 3) return void (el.textContent = 'Too few games match these filters.');
  const mx = d3.mean(d, q => q.x), my = d3.mean(d, q => q.y), c = d3.sum(d, q => (q.x - mx) * (q.y - my)) / Math.sqrt(d3.sum(d, q => (q.x - mx) ** 2) * d3.sum(d, q => (q.y - my) ** 2) || 1), same = d.filter(q => q.x * q.y > 0).length, a = Math.abs(c);
  el.textContent = `${num(d.length)} games. The two ${a < 0.1 ? 'barely move together' : a < 0.25 ? 'move together a little' : a < 0.5 ? 'move together somewhat' : 'move together strongly'}${a >= 0.1 && c < 0 ? ', in opposite directions' : ''} (correlation ${c.toFixed(2)}). Both were on the same side of zero in ${pc(same, d.length)} of them.`;
});
dash.draw('scatter', el => {
  const d = dots(); if (!d) return; const w = el.clientWidth; if (!w) return; el.replaceChildren(); if (!d.length) return;
  const H = Math.min(460, Math.max(320, w * 0.5)), m = {t: 28, r: 14, b: 44, l: 48}, x = d3.scaleLinear(d3.extent(d, q => q.x), [m.l, w - m.r]).nice(), y = d3.scaleLinear(d3.extent(d, q => q.y), [H - m.b, m.t]).nice();
  const svg = d3.select(el).append('svg').attr('width', w).attr('height', H).attr('role', 'img').attr('aria-label', `${XL[S.x]} against ${YL[S.y].toLowerCase()} for ${d.length} games`);
  const sg = t => t > 0 ? '+' + t : t;
  for (const t of y.ticks(6)) { svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(t)).attr('y2', y(t)).style('stroke', t ? 'var(--cds-chart-grid)' : 'var(--color-fg-muted)'); svg.append('text').attr('x', m.l - 8).attr('y', y(t) + 4).attr('text-anchor', 'end').text(sg(t)); }
  for (const t of x.ticks(w < 500 ? 5 : 8)) { svg.append('line').attr('y1', m.t).attr('y2', H - m.b).attr('x1', x(t)).attr('x2', x(t)).style('stroke', t ? 'var(--cds-chart-grid)' : 'var(--color-fg-muted)'); svg.append('text').attr('x', x(t)).attr('y', H - m.b + 17).attr('text-anchor', 'middle').text(sg(t)); }
  svg.append('text').attr('x', (m.l + w - m.r) / 2).attr('y', H - 6).attr('text-anchor', 'middle').text(XL[S.x]); svg.append('text').attr('x', 4).attr('y', 14).text(YL[S.y]);
  const tip = tipBox(el), pp = people();
  svg.append('g').selectAll('circle').data(d).join('circle').attr('class', 'pt').attr('cx', q => x(q.x)).attr('cy', q => y(q.y)).attr('r', w < 500 ? 3.5 : 4).style('fill', q => `var(${callOk(q.r) ? '--c0' : '--c1'})`).attr('fill-opacity', 0.5)
    .on('pointerenter pointerdown', (e, q) => placeTip(tip, w, x(q.x), `${pp.get(q.r.id).name}, ${pp.get(q.r.id).position}\n${story(q.r)}`, Math.min(Math.max(0, y(q.y) - 60), H - 190))).on('pointerleave', e => { if (e.pointerType === 'mouse') tip.attr('hidden', true); });
  const used = []; [...d].sort((a, b) => b.y - a.y).slice(0, 5).forEach(q => { const px = x(q.x), py = y(q.y), end = px > w * 0.6; if (used.some(u => Math.abs(u[1] - py) < 14 && Math.abs(u[0] - px) < 170)) return; used.push([px, py]); svg.append('text').attr('class', 'b').attr('x', px + (end ? -8 : 8)).attr('y', py + 4).attr('text-anchor', end ? 'end' : 'start').text(pp.get(q.r.id).name); });
});
document.querySelectorAll('[data-s]').forEach(e => e.addEventListener('change', () => { const k = e.dataset.s; S[k] = k === 'season' ? +e.value : e.value; dash.draw('dotnote'); dash.draw('scatter'); }));

// ---- everyone in one week
const B = {week: null, pos: '', stat: '', call: '', conf: 0, sort: 'conf', find: ''}, wk = r => r.season * 100 + r.week;
dash.draw('boardweek', el => {
  const d = games(); if (!d) return el.replaceChildren();
  const next = new Set(d.filter(r => r.act === null).map(wk)), W = [...new Set(d.filter(r => r.games >= 4).map(wk))].sort((a, b) => b - a);
  B.week ??= W[0];
  el.replaceChildren(...W.map(w => new Option(`${Math.floor(w / 100)} week ${w % 100}${next.has(w) ? ' (upcoming)' : ''}`, w)), new Option('All of 2026', 2026), new Option('All of 2025', 2025));
  el.value = B.week;
});
const nl = f => r => { const l = judge(r).line; return l === null ? null : f(r, l); };
const SORT = {conf: sure, up: r => r.exp - r.med, down: r => r.med - r.exp, lup: nl((r, l) => r.exp - l), ldown: nl((r, l) => l - r.exp), role: r => rel(r.evol, r.uvol), boom: r => r.act === null ? null : r.act - r.med, bust: r => r.act === null ? null : r.med - r.act};
function boardRows() {
  const G = games(), pp = people(); if (!G || !pp) return null;
  const f = plain(B.find).trim(), s = SORT[B.sort];
  return G.filter(r => r.core === 1 && r.games >= 4 && r.med !== null && (B.week < 9999 ? r.season === B.week && r.act !== null : wk(r) === B.week) && pick({...B, season: 0}, r) && sure(r) >= B.conf && (!f || plain(pp.get(r.id).name).includes(f) || r.team.toLowerCase() === f))
    .map(r => ({r, p: pp.get(r.id), s: s(r)})).filter(x => x.s !== null).sort((a, b) => b.s - a.s || a.p.name.localeCompare(b.p.name));
}
dash.draw('boardnote', el => {
  const d = boardRows(); if (!d) return el.replaceChildren();
  const g = d.filter(x => scored(x.r)), l = g.filter(x => lined(x.r)), k = g.filter(x => callOk(x.r)).length, j = l.filter(x => lineOk(x.r)).length, more = d.length > 200 ? ' Showing the first 200.' : '';
  el.textContent = !d.length ? 'Nothing matches these filters.' : g.length ? `Our call was right on ${num(k)} of these ${num(g.length)} (${p1(100 * k / g.length)}).${l.length ? ` Our side of the line was right on ${num(j)} of ${num(l.length)} (${p1(100 * j / l.length)}).` : ''}${more}` : `${d.length} calls for games not played yet.${more}`;
});
const nameCell = (tr, p, stat) => { const td = tr.append('td').attr('class', 'l'); td.append('button').attr('type', 'button').attr('class', 'pp-link').text(p.name).on('click', () => choose(p.id, true, stat)); td.append('small').text(`${p.position}, ${p.team}`); td.append('small').text(NAME[stat]); };
dash.draw('boardtable', el => {
  const d = boardRows(); el.replaceChildren(); if (!d) return;
  for (const {r, p} of d.slice(0, 200)) {
    const tr = d3.select(el).append('tr'); nameCell(tr, p, r.stat);
    cells(tr, r); two(tr.append('td'), ...touches(r));
    two(tr.append('td').attr('class', 'l'), `${B.week < 9999 ? 'Wk ' + r.week + ' ' : ''}${r.home ? 'vs' : 'at'} ${r.opp}`, r.allow === null ? null : `Allows ${most(r.allow)}`);
  }
});
document.querySelectorAll('[data-b]').forEach(e => e.addEventListener(e.type === 'search' ? 'input' : 'change', () => { const k = e.dataset.b; B[k] = k === 'week' || k === 'conf' ? +e.value : e.value; dash.draw('boardtable'); dash.draw('boardnote'); }));

// ---- compare players
const C = {season: 2026, pos: '', stat: '', min: 6, sort: 'beat'};
dash.draw('comparetable', el => {
  const G = games(), pp = people(); el.replaceChildren(); if (!G || !pp) return;
  const g = {};
  for (const r of G) {
    if (!scored(r) || !pick({...C, call: ''}, r)) continue;
    const x = g[r.id + r.stat] ??= {p: pp.get(r.id), stat: r.stat, n: 0, beat: 0, ok: 0, exp: 0, act: 0, l: 0, lo: 0, ls: 0};
    x.n++; x.beat += r.act > r.med; x.ok += callOk(r); x.exp += r.exp; x.act += r.act; if (lined(r)) { x.l++; x.lo += r.act > r.line; x.ls += r.line; }
  }
  // too low or too high is judged as a share of our number, so passing yards don't fill the list
  const off = x => (x.act - x.exp) / x.exp, by = {beat: x => x.beat / x.n, miss: x => -x.beat / x.n, ahead: off, behind: x => -off(x), ok: x => x.ok / x.n, bad: x => -x.ok / x.n, line: x => x.l >= C.min ? x.lo / x.l : -1}[C.sort];
  const d = Object.values(g).filter(x => x.n >= C.min).sort((a, b) => by(b) - by(a) || b.n - a.n).slice(0, 200);
  if (!d.length) return void d3.select(el).append('tr').append('td').attr('class', 'l').attr('colspan', 8).text('Nobody has that many games. Try a lower number.');
  for (const x of d) {
    const tr = d3.select(el).append('tr'); nameCell(tr, x.p, x.stat);
    two(tr.append('td'), pc(x.beat, x.n), `${x.beat} of ${x.n}`); two(tr.append('td'), pc(x.ok, x.n), `${x.ok} of ${x.n}`);
    if (x.l) two(tr.append('td'), pc(x.lo, x.l), `${x.lo} of ${x.l}`); else tr.append('td').text('—');
    for (const v of [one(x.exp / x.n), x.l ? one(x.ls / x.l) : '—', one(x.act / x.n), plus((x.act - x.exp) / x.n)]) tr.append('td').text(v);
  }
});
document.querySelectorAll('[data-p]').forEach(e => e.addEventListener('change', () => { const k = e.dataset.p; C[k] = k === 'season' || k === 'min' ? +e.value : e.value; dash.draw('comparetable'); }));

// ---- our record
const fill = (el, data) => d3.select(el).selectAll('tr').data(data).join('tr').selectAll('td').data(x => x).join('td').attr('class', (v, i) => i ? null : 'l').text(v => v);
const rate = r => r ? p1(100 * r.right / r.n) : '—';
dash.draw('modeltable', el => { if (!rows('record')) return el.replaceChildren(); fill(el, ['all', ...ALLSTAT].map(s => { const r = rec('med', s); return r ? [NAME[s] ?? 'Every call', num(r.n), rate(r), p1(100 - 100 * r.beat / r.n), `${pc(r.oright, r.on)} of ${num(r.on)}`, rate(rec('med', s + 2025)), rate(rec('med', s + 2026))] : []; })); });
dash.draw('conftable', el => { const d = rows('record'); if (!d) return el.replaceChildren(); fill(el, d.filter(r => r.kind === 'conf').sort((a, b) => parseInt(a.label) - parseInt(b.label)).map(r => [r.label, num(r.n), rate(r)])); });
dash.draw('linetable', el => { if (!rows('record')) return el.replaceChildren(); fill(el, ['all', ...ALLSTAT].map(s => { const r = rec('line', s); return r ? [NAME[s] ?? 'Every line', num(r.n), rate(r), p1(100 * r.need / r.n), p1(100 - 100 * r.beat / r.n)] : []; })); });

}
