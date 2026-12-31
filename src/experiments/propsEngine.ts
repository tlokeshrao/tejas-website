// @ts-nocheck
// Ported from the Claude dashboard; runs against a tiny `dash` shim (see PropsLab.tsx).
export default function run(dash, d3, root) {
const document = {
  querySelectorAll: (q) => root.querySelectorAll(q),
  querySelector: (q) => root.querySelector(q),
  createElement: (t) => window.document.createElement(t),
};


const NAME = {re: 'Receiving yards', c: 'Catches', ru: 'Rushing yards', p: 'Passing yards'}, ORDER = {QB: ['p', 'ru'], RB: ['ru', 're', 'c'], WR: ['re', 'c', 'ru'], TE: ['re', 'c', 'ru']};
const BIGM = {ru: 100, re: 100, p: 300}, bigText = r => r.boom === null ? '—' : r.boom < 1 ? 'Under 1%' : Math.round(r.boom) + '%', bigName = r => BIGM[r.stat] ? BIGM[r.stat] + '+ yards' : null;
const VOL = {re: 'Targets', c: 'Targets', ru: 'Carries', p: 'Pass attempts'}, ALLSTAT = ['ru', 're', 'c', 'p'];
document.querySelectorAll('.pp').forEach(r => { r.style.setProperty('--c0', dash.colors[0]); r.style.setProperty('--c1', dash.colors[1]); });
const rows = id => { const d = dash.data(id); return d.status === 'ok' ? d.data : null; };
const TEXT = new Set(['stat', 'team', 'opp', 'ls', 'q']), toRow = r => { const x = {}; for (const k in r) x[k] = TEXT.has(k) ? r[k] || '' : r[k] === null || r[k] === undefined || r[k] === '' ? null : +r[k]; if (x.line !== null && x.lconf !== null) x.ls = x.lconf > 50 ? 'o' : 'u'; return x; };  // our side of a line is the one our chance favors
// scored: enough games and a big enough role, and the result was not exactly his normal game
const scored = r => r.act !== null && r.core === 1 && r.games >= 4 && r.med !== null && r.act !== r.med && !r.hurt;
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
      if (+r.core === 1 && +r.games >= 4 && med !== null && act !== med && +r.hurt !== 1) {
        const o = +r.conf > 50, beat = act > med, v = {right: +(o === beat), beat: +beat, on: +o, oright: +(o && beat)}, c = Math.max(+r.conf, 100 - r.conf);
        add('med', 'all', v); add('med', r.stat, v); add('med', 'all' + r.season, v); add('med', r.stat + r.season, v);
        add('conf', c < 55 ? '50 to 55% sure' : c < 60 ? '55 to 60% sure' : c < 65 ? '60 to 65% sure' : c < 70 ? '65 to 70% sure' : '70% sure or more', v);
      }
      if (line !== null && line > (r.stat === 'c' ? 2 : 15) && act !== line) {
        const o = +r.lconf > 50, v = {right: +(o === act > line), beat: +(act > line), need: 1 / +(o ? r.over : r.under)};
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
  if (r.act !== null) return r.line === null ? {line: null} : {line: r.line, side: r.ls, conf: lsure(r)};
  const k = key(r), line = k in typed ? typed[k] : r.line ?? SEEN[k] ?? null;
  if (line !== null && line === r.line) return {line, side: r.ls, conf: lsure(r), open: true};
  if (line === null || !isFinite(line) || !r.q) return {line: null, open: true};
  const q = r.q.split('|').map(Number); let p;  // q holds the 2%, 4% ... 98% outcomes
  if (line <= q[0]) p = 0.98; else if (line >= q.at(-1)) p = 0.02;
  else { const i = q.findIndex(v => v > line), a = q[i - 1], b = q[i]; p = 1 - 0.02 * (i + (line - a) / (b - a)); }
  const o = 100 / (1 + Math.exp(0.1322 - 0.2274 * Math.log(p / (1 - p)))), side = o > 50 ? 'o' : 'u';
  return {line: +line, side, conf: side === 'o' ? o : 100 - o, open: true};
}
const setLine = (r, v) => { typed[key(r)] = v === '' ? null : +v; try { localStorage.setItem('pp-lines', JSON.stringify(typed)); } catch {} };
const lineBox = (at, r, line, after) => at.append('input').attr('type', 'number').attr('step', 0.5).attr('min', 0).attr('inputmode', 'decimal').attr('placeholder', 'Line').attr('aria-label', `Line for ${people().get(r.id).name}, ${NAME[r.stat]}`).property('value', line ?? '').on('input', function () { setLine(r, this.value); after(judge(r)); });
const wary = (r, line) => line !== null && r.exp >= line * 1.2;  // the line was closer than us in 57% of these
const lineText = j => j.line === null ? ['—'] : [`${j.side === 'o' ? 'Over' : 'Under'} ${one(j.line)}`, p1(j.conf)];
// normal, expected, gap, call, actual, line and side: the same cells in both tables
function cells(tr, r) {
  const td = c => tr.append('td').attr('class', c || null), none = r.med === null;
  td().text(none ? '—' : one(r.med)); two(td(), one(r.exp), `${r.lo} to ${r.hi}`);
  td().text(none ? '—' : plus(r.exp - r.med));
  if (none) td('l').text('—'); else two(td('l'), `${over(r) ? 'Over' : 'Under'} ${p1(sure(r))}`, r.act === null ? null : r.act === r.med ? 'Even' : (callOk(r) ? '✓ Right' : '✗ Wrong') + (r.hurt ? ', left hurt' : scored(r) ? '' : ', not scored'));
  if (r.act === null) td().text('Not played'); else two(td(), String(r.act), none ? null : `${plus(r.act - r.med)} vs normal`);
  const j = judge(r), l = td(), s = td('l');
  const side = j => { s.selectAll('*').remove(); s.text(''); const [a, b] = lineText(j); if (j.line === null) return s.text(a); two(s, `${a}, ${b}`, r.act === null ? null : r.act === r.line ? 'Even' : lineOk(r) ? '✓ Right' : '✗ Wrong'); if (wary(r, j.line)) s.append('small').text('Far above the line, don’t trust'); };
  if (j.open) lineBox(l, r, j.line, side); else l.text(j.line === null ? '—' : one(j.line));
  side(j);
}
const touches = r => [r.vol === null ? one(r.evol) : String(r.vol), r.vol === null ? (r.uvol === null ? 'expected' : `expected, usually ${one(r.uvol)}`) : `expected ${one(r.evol)}`];

// ---- why: how far each reason moved our number away from our average number for him this season
const WHY = {usage: 'How much he’s been used lately', share: 'His share of this week’s work', form: 'How well he’s been playing', script: 'Point spread and total', defense: 'The defense he faces', offense: 'How his team’s offense plays', health: 'His health', other: 'Home, weather, rest and age'};
let rawR = null, REASON = new Map();
const reason = r => { const d = rows('reasons'); if (d && d !== rawR) { rawR = d; REASON = new Map(d.map(x => [x.id + x.stat, x])); } return r.season === 2026 && r.week === 17 ? REASON.get(r.id + r.stat) : undefined; };
const detail = (k, r) => ({usage: `${one(r.evol)} ${VOL[r.stat].toLowerCase()} expected${r.uvol === null ? '' : ', usually ' + one(r.uvol)}`, share: r.gone > 0 ? `Players now out had ${r.gone}% of the work` : '', form: r.l3 === null ? '' : `${one(r.l3)} over his last 3, normal is ${r.med === null ? 'not set' : one(r.med)}`, script: `${r.spread > 0 ? 'Favored by' : r.spread < 0 ? 'Underdog by' : 'Even game,'} ${r.spread ? one(Math.abs(r.spread)) + ',' : ''} team expected to score ${one(r.imp)}`, defense: r.allow === null ? '' : `${r.opp} allows ${most(r.allow)} to his position`})[k] || '';
// AI-written reasons ('written' data). Used only while our number still rounds to the one the reason was written for, and the id still means the same player.
let rawA = null, WROTE = new Map();
const wrote = r => { if (r.season !== 2026 || r.week !== 17) return; let d = null; try { d = rows('written'); } catch (e) { return; } if (!d) return; if (d !== rawA) { rawA = d; WROTE = new Map(d.map(x => [x.id + x.stat, x])); } const x = WROTE.get(r.id + r.stat), p = x && people()?.get(r.id); return p && p.name === x.name && Math.abs(+x.exp - r.exp) < 0.05 ? x : undefined; };
// Do the study findings push the same way as our call against normal? Only for unplayed week 17 rows whose number hasn't moved since the push was worked out.
let rawF = null, PUSH = new Map();
const agrees = r => { if (r.season !== 2026 || r.week !== 17 || r.conf === null || r.med === null) return ''; let d = null; try { d = rows('findings'); } catch (e) { return ''; } if (!d) return ''; if (d !== rawF) { rawF = d; PUSH = new Map(d.map(x => [x.id + x.stat, x])); } const x = PUSH.get(r.id + r.stat), p = x && people()?.get(r.id); if (!p || p.name !== x.name || Math.abs(+x.exp - r.exp) >= 0.05) return ''; return (x.push === 'up') === over(r) ? 'findings agree' : 'findings disagree'; };
function aiWhy(box, r, x) {
  const L = typeof x.reasons === 'string' ? JSON.parse(x.reasons) : x.reasons, top = d3.max(L, l => Math.abs(l.move ?? 0)) || 1, sg = v => { const t = r.stat === 'c' ? v.toFixed(1) : Math.abs(v) < 1 ? v.toFixed(1) : v.toFixed(0); return (v > 0 ? '+' : '') + t.replace('-', '−'); };
  box.append('p').attr('class', 'pp-whyhead').text(x.headline);
  L.forEach(l => { const q = box.append('div').attr('class', 'pp-why'); q.append('span').text(l.text); const b = q.append('span').attr('class', 'pp-whybar'); if (l.move) b.append('i').style(l.move > 0 ? 'left' : 'right', '50%').style('width', 50 * Math.abs(l.move) / top + '%').style('background', `var(${l.move > 0 ? '--c0' : '--c1'})`); q.append('b').text(l.move ? sg(l.move) : ''); });
  if (x.against) box.append('p').attr('class', 'pp-whynote').call(p => { p.append('b').text('On the other side: '); p.append('span').text(x.against); });
  if (x.unseen) box.append('p').attr('class', 'pp-whynote').call(p => { p.append('b').text('What the model can miss: '); p.append('span').text(x.unseen); });
  box.append('p').attr('class', 'pp-small').text('Written by AI after studying his games and testing each reason on the model. A number is how far that one thing moves ours from his usual. Reasons overlap, so they don’t add up to the total.');
}
function whyList(box, r) {
  const ai = wrote(r); if (ai) return void aiWhy(box, r, ai);
  const w = reason(r); if (!w) return void box.append('p').attr('class', 'pp-small').text('No breakdown for this one yet.');
  const floor = Math.max(+w.from, +w.to) * 0.02, all = Object.keys(WHY).map(k => ({k, v: +w[k]})).sort((x, y) => Math.abs(y.v) - Math.abs(x.v)), main = all.filter(x => x.k === 'script' || Math.abs(x.v) >= floor), rest = d3.sum(all.filter(x => !main.includes(x)), x => x.v), top = d3.max(all, x => Math.abs(x.v)) || 1, dp = r.stat === 'c' ? 2 : 1, sg = v => (+v.toFixed(dp) > 0 ? '+' : '') + String(+v.toFixed(dp)).replace('-', '−');
  const line = (t, v, note, bar) => { const q = box.append('div').attr('class', 'pp-why'), n = q.append('span'); n.text(t); if (note) n.append('small').text(note); const b = q.append('span').attr('class', 'pp-whybar'); if (bar) b.append('i').style(bar > 0 ? 'left' : 'right', '50%').style('width', 50 * Math.abs(bar) / top + '%').style('background', `var(${bar > 0 ? '--c0' : '--c1'})`); q.append('b').text(v); };
  line('Our average number for him this season', (+w.from).toFixed(dp === 2 ? 1 : 0));
  main.forEach(x => line(WHY[x.k], sg(x.v), detail(x.k, r), x.v)); if (Math.abs(rest) >= 0.5 * 10 ** -dp) line('Everything else', sg(rest), '', rest);
  line('We expect', one(r.exp));
  box.append('p').attr('class', 'pp-small').text(`If the spread were even we’d say ${one(+w.close)}. Favored by 10.5 we’d say ${one(+w.fav)}, and as a 10.5-point underdog ${one(+w.dog)}.`);
}

// ---- situations: how our side of the line did, group by group
const total = r => 2 * r.imp - r.spread, four = r => GP.four.cut.findIndex(c => GP.four.v(r) < c);
const edge = r => lsure(r) - 100 / (r.ls === 'o' ? r.over : r.under), fits = r => !small(r) && edge(r) >= 3 && Math.abs(r.spread) >= 6.5;
const GP = {
  size: {v: r => Math.abs(r.spread), cut: [2.9, 6.4, 9.9, 99], lab: ['Spread 0 to 2.5', 'Spread 3 to 6', 'Spread 6.5 to 9.5', 'Spread 10 or more']},
  side: {v: r => r.spread, cut: [-9.9, -6.4, -2.9, 2.9, 6.4, 9.9, 99], lab: ['Underdog by 10+', 'Underdog by 6.5 to 9.5', 'Underdog by 3 to 6', 'Within 2.5', 'Favored by 3 to 6', 'Favored by 6.5 to 9.5', 'Favored by 10+']},
  edge: {v: edge, cut: [0, 3, 999], lab: ['Price asks too much', 'Clears the price by under 3 points', 'Clears the price by 3+ points']},
  four: {v: r => r.spread === 0 ? 4 : (r.spread > 0 ? 0 : 2) + (Math.abs(r.spread) >= 6.5 ? 0 : 1), cut: [0.5, 1.5, 2.5, 3.5, 9], lab: ['Favored by 6.5 or more', 'Favored by less than 6.5', 'Underdog by 6.5 or more', 'Underdog by less than 6.5', 'Even spread']},
  total: {v: r => total(r), cut: [44.9, 99], lab: ['Low total (44.5 or less)', 'High total (45 or more)']},
  ou: {v: r => +(r.ls === 'o'), cut: [0.5, 2], lab: ['Unders', 'Overs']}, pos: F0('pos'), stat: F0('stat')
};
function F0(k) { return {v: r => F[k].v(r), get cut() { return F[k].cut; }, get lab() { return F[k].lab; }}; }
const Z = {by: 'four', by2: 'total', pos: '', stat: '', ou: '', edge: '3', total: ''};
const bets = () => { const G = games(); return G && people() ? G.filter(lined) : null; };
const score = d => { const n = d.length, k = d.filter(lineOk).length; return {n, k, rate: n ? 100 * k / n : 0, need: n ? d3.mean(d, r => 100 / (r.ls === 'o' ? r.over : r.under)) : 0, roi: n ? 100 * d3.mean(d, r => lineOk(r) ? (r.ls === 'o' ? r.over : r.under) - 1 : -1) : 0}; };
const cash = v => (v < -0.5 ? '−\u2060$' : v >= 0.5 ? '+$' : '$') + Math.abs(v).toFixed(0);
dash.draw('sitnote', el => {
  const d = bets(); if (!d) return el.replaceChildren();
  const a = score(d.filter(fits)), y = [2025, 2026].map(s => score(d.filter(r => fits(r) && r.season === s))), o = score(d.filter(r => !fits(r)));
  el.textContent = `When one team is favored by 6.5 or more and our chance is at least 3 points above what the price needs, our side was right on ${a.k} of ${a.n} (${p1(a.rate)}, needed ${p1(a.need)}), about ${cash(a.roi)} per $100, with ${cash(y[0].roi)} in 2025 and ${cash(y[1].roi)} in 2026. Everything else was ${p1(o.rate)} and ${cash(o.roi)}.`;
});
dash.draw('sit', el => {
  const d = bets(); el.replaceChildren(); if (!d) return;
  const f = d.filter(r => (!Z.edge || edge(r) >= +Z.edge) && (!Z.total || total(r) > 44.9 === (Z.total === 'h')) && (!Z.ou || r.ls === Z.ou) && (!Z.stat || r.stat === Z.stat) && (!Z.pos || people().get(r.id).position === Z.pos)), at = (k, r) => GP[k].cut.findIndex(c => GP[k].v(r) < c), two2 = Z.by2 && Z.by2 !== Z.by;
  const g = d3.rollup(f, x => x, r => at(Z.by, r) * 100 + (two2 ? at(Z.by2, r) : 0));
  for (const [k, x] of [...g].sort((p, q) => p[0] - q[0])) {
    const s = score(x), A = score(x.filter(r => r.season === 2025)), E = score(x.filter(r => r.season === 2026)), tr = d3.select(el).append('tr'), thin = Math.min(A.n, E.n) < 40;
    two(tr.append('td').attr('class', 'l'), GP[Z.by].lab[Math.floor(k / 100)], two2 ? GP[Z.by2].lab[k % 100] : null);
    const v = thin ? 'Too few' : A.roi > 0 && E.roi > 0 ? 'Yes' : A.roi <= 0 && E.roi <= 0 ? 'Lost in both' : 'Only one';
    tr.append('td').attr('class', 'l').append(v === 'Yes' ? 'b' : 'span').text(v); two(tr.append('td'), cash(s.roi), `${s.k} of ${s.n}`); two(tr.append('td'), p1(s.rate), `needed ${p1(s.need)}`);
    for (const q of [A, E]) two(tr.append('td'), q.n ? cash(q.roi) : '—', q.n ? `${q.k} of ${q.n}` : null);
  }
});
document.querySelectorAll('[data-z]').forEach(e => e.addEventListener('change', () => { Z[e.dataset.z] = e.value; dash.draw('sit'); }));
const Y9 = {pos: 'RB', stat: 're'}, YSTAT = {QB: ['p'], RB: ['ru', 're', 'c'], WR: ['re', 'c'], TE: ['re', 'c']};
dash.draw('hstat', el => { if (!YSTAT[Y9.pos].includes(Y9.stat)) Y9.stat = YSTAT[Y9.pos][0]; el.replaceChildren(...YSTAT[Y9.pos].map(k => new Option(NAME[k], k))); el.value = Y9.stat; });
dash.draw('history', el => {
  const d = rows('history'); el.replaceChildren(); if (!d) return; const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%';
  for (const r of d.filter(r => r.pos === Y9.pos && r.stat === Y9.stat)) { const tr = d3.select(el).append('tr'); two(tr.append('td').attr('class', 'l'), r.grp, r.total); two(tr.append('td'), sg(+r.yds), `give or take ${(1.96 * r.se).toFixed(0)}`); tr.append('td').text(sg(+r.touch)); tr.append('td').text(num(+r.n)); }
});
document.querySelectorAll('[data-y]').forEach(e => e.addEventListener('change', () => { Y9[e.dataset.y] = e.value; if (e.dataset.y === 'pos') dash.draw('hstat'); dash.draw('history'); }));
dash.draw('reasoncheck', el => {
  const d = rows('check'); el.replaceChildren(); if (!d) return;
  for (const r of d) { const tr = d3.select(el).append('tr'); tr.append('td').attr('class', 'l').text(WHY[r.reason]); tr.append('td').text(r.size + '%'); tr.append('td').text(`${num(+r.n)} of ${num(+r.games)}`); const c = (h, n) => +n >= 60 ? pc(+h, +n) : 'Too few'; tr.append('td').append('b').text(c(r.hit, r.n)); tr.append('td').text(c(r.hit2025, r.n2025)); tr.append('td').text(c(r.hit2026, r.n2026)); }
});

// ---- the next game that has lines loaded
const N = {team: '', sort: 'who'}, EXTRA = {"Chase Brown": {"ru": 11.5, "td": 1.769}, "Derrick Henry": {"ru": 12.5, "td": 2.05}, "Justice Hill": {"ru": 8.5, "td": 2.95}, "Samaje Perine": {"ru": 9.5, "td": 2.075}, "Jacoby Brissett": {"p": 31.5, "td": 11.0}, "Joe Burrow": {"p": 34.5, "td": 6.25}, "Andrei Iosivas": {"td": 3.7}, "Devin Duvernay": {"td": 11.0}, "Dohnte Meyers": {"td": 9.0}, "Drew Sample": {"td": 6.75}, "Elijah Sarratt": {"td": 9.5}, "Ja'Kobi Lane": {"td": 4.05}, "Ja'Marr Chase": {"td": 1.652}, "Jack Endries": {"td": 7.0}, "Josh Cuevas": {"td": 9.125}, "Mark Andrews": {"td": 4.5}, "Matthew Hibner": {"td": 7.5}, "Mike Gesicki": {"td": 3.525}, "Tee Higgins": {"td": 2.025}, "Zay Flowers": {"td": 2.8}};
const price = d => d >= 2 ? '+' + Math.round(100 * (d - 1)) : '−' + Math.round(100 / (d - 1));
function nextRows() {
  const G = games(), pp = people(); if (!G || !pp) return null;
  return G.filter(r => r.act === null && r.line !== null).map(r => { const over = r.ls === 'o', pay = over ? r.over : r.under, sure = lsure(r), need = 100 / pay; return {r, p: pp.get(r.id), over, pay, sure, need, edge: sure - need, tiny: small(r)}; });
}
const TEAMN = {CIN: 'Bengals', BAL: 'Ravens'};
dash.draw('nextteams', el => {
  const d = nextRows(); if (!d) return el.replaceChildren();
  d3.select(el).selectAll('button').data(['', ...new Set(d.map(x => x.r.team))].sort(), t => t).join('button').order().attr('type', 'button').attr('aria-pressed', t => t === N.team).text(t => t ? TEAMN[t] ?? t : 'Both teams').on('click', (e, t) => { N.team = t; dash.draw('nextteams'); dash.draw('nextprops'); });
});
dash.draw('nextnote', el => {
  const d = nextRows(), a = rec('line', 'all'); if (!d || !a) return el.replaceChildren();
  if (!d.length) return void (el.textContent = 'No lines are loaded for a game that hasn’t been played yet.');
  const big = d.filter(x => !x.tiny), o = big.filter(x => x.over).length;
  el.textContent = `Every line we have for this game. We lean under on ${big.length - o} of the ${big.length} bigger ones. Our side has been right ${p1(100 * a.right / a.n)} of the time and needed ${p1(100 * a.need / a.n)}, so a lean alone isn’t a pick. The picks are above.`;
});
function propRow(box, x, named) {
  const {r, p} = x, row = box.append('div').attr('class', 'pp-prop' + (x.tiny ? ' tiny' : '')), top = row.append('div').attr('class', 'pp-ptop');
  const nm = top.append('div'); if (named) nm.append('button').attr('type', 'button').attr('class', 'pp-link').text(p.name).on('click', () => choose(p.id, true, r.stat)); nm.append(named ? 'small' : 'b').text(NAME[r.stat]);
  const c = top.append('div').attr('class', 'r'); c.append('b').text(`${x.over ? 'Over' : 'Under'} ${one(r.line)}`); c.append('small').text(`${p1(x.sure)} sure, needs ${p1(x.need)}`);
  const max = Math.max(r.hi, r.line, r.med ?? 0, r.exp) * 1.12 || 1, at = v => 100 * v / max + '%', t = row.append('div').attr('class', 'pp-range').attr('role', 'img').attr('aria-label', `We expect ${one(r.exp)}, likely ${r.lo} to ${r.hi}. The line is ${one(r.line)}.`);
  t.append('i').style('left', at(r.lo)).style('width', 100 * (r.hi - r.lo) / max + '%'); t.append('u').style('left', at(r.line)); t.append('s').style('left', at(r.exp));
  const f = row.append('div').attr('class', 'pp-pf'), cell = (k, v) => { const s = f.append('span'); s.append('small').text(k); s.append('b').text(v); };
  cell('We expect', one(r.exp)); cell('Normal', r.med === null ? '—' : one(r.med)); cell(VOL[r.stat] === 'Pass attempts' ? 'Attempts' : VOL[r.stat], one(r.evol) + (r.uvol === null ? '' : ` (usual ${one(r.uvol)})`)); cell('Price', price(x.pay)); if (r.boom >= 10) row.append('small').text(`${bigText(r)} chance of ${bigName(r)}`);
  const w = wary(r, r.line) ? 'Our number is far above the line, so don’t trust it.' : x.tiny ? 'Small line, mostly chance.' : x.sure < 52 ? 'No real lean.' : r.exp <= r.line * 0.7 ? 'Far below the line, so we may be missing a bigger role.' : '';
  if (w) row.append('small').attr('class', 'pp-flag').text(w);
  if (!x.over && r.exp > r.line && !x.tiny) row.append('small').text('Our number is above the line, but it’s an average, and a few big games pull averages up. He lands under more often than not.');
  const de = row.append('details'); de.append('summary').text('Why ' + one(r.exp) + '?'); whyList(de.append('div').attr('class', 'pp-whys'), r);
}
dash.draw('nextprops', el => {
  const all = nextRows(); el.replaceChildren(); if (!all) return;
  const d = all.filter(x => !N.team || x.r.team === N.team), root = d3.select(el).attr('class', 'pp-props');
  const cut = (l, w) => { if (N.all || l.length <= 5) return l; more = [l.length, w]; return l.slice(0, 4); }; let more = null; queueMicrotask(() => { if (more) root.append('div').attr('class', 'pp-seg').append('button').attr('type', 'button').text(`Show all ${more[0]} ${more[1]}`).on('click', () => { N.all = true; dash.draw('nextprops'); }); });
  if (N.sort === 'edge') { cut([...d].sort((a, b) => a.tiny - b.tiny || b.edge - a.edge), 'lines').forEach(x => propRow(root.append('div').attr('class', 'pp-pcard'), x, true)); return; }
  const by = d3.group(d, x => x.p.id), big = g => g.some(x => !x.tiny);
  cut([...by.values()].sort((a, b) => big(b) - big(a) || (a[0].p.rk ?? 999) - (b[0].p.rk ?? 999)), 'players').forEach(g => {
    const p = g[0].p, c = root.append('div').attr('class', 'pp-pcard'), h = c.append('div').attr('class', 'pp-pname');
    h.append('button').attr('type', 'button').attr('class', 'pp-link').text(p.name).on('click', () => choose(p.id, true)); h.append('small').text(`${p.position}, ${TEAMN[p.team] ?? p.team}`);
    g.sort((a, b) => ORDER[p.position].indexOf(a.r.stat) - ORDER[p.position].indexOf(b.r.stat)).forEach(x => propRow(c, x, false));
  });
});
dash.draw('nextextra', el => {
  const d = nextRows(); el.replaceChildren(); if (!d) return;
  const pp = [...people().values()], G = games().filter(r => r.act === null);
  for (const [n, e] of Object.entries(EXTRA).sort((a, b) => (a[1].td ?? 99) - (b[1].td ?? 99))) {
    const p = pp.find(q => q.name === n), k = p?.position === 'QB' ? 'p' : 'ru', r = p && G.find(r => r.id === p.id && r.stat === k), tr = d3.select(el).append('tr');
    tr.append('td').attr('class', 'l').text(n); two(tr.append('td'), e[k] === undefined ? '—' : one(e[k]), e[k] === undefined ? null : k === 'p' ? 'pass attempts' : 'carries');
    tr.append('td').text(e[k] !== undefined && r ? one(r.evol) : '—'); two(tr.append('td'), e.td ? price(e.td) : '—', e.td ? `${(100 / e.td).toFixed(0)}% to break even` : null);
  }
});
document.querySelectorAll('#pp-nsort').forEach(b => b.addEventListener('change', () => { N.sort = b.value; dash.draw('nextprops'); }));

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
const drawPlayer = () => ['who', 'stats', 'next', 'why', 'season', 'facts', 'volhead', 'log'].forEach(n => dash.draw(n));
const seasonBox = () => document.querySelectorAll('#pp-season');
function choose(id, jump, stat) {
  P.id = id; if (stat) P.stat = stat; try { localStorage.setItem('pp-player', people().get(id).name); } catch {}
  if (P.season && !games().some(r => r.id === id && r.season === P.season)) { P.season = 0; seasonBox().forEach(b => { b.value = 0; }); }
  if (jump) openTab('players');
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
  if (r.med !== null) fact(d, 'Our call', over(r) ? 'Over normal' : 'Under normal', `${p1(sure(r))} sure${agrees(r) ? ', ' + agrees(r) : ''}`);
  if (r.boom !== null) fact(d, 'Big game chance', bigText(r), bigName(r));
  fact(d, `Expected ${VOL[r.stat].toLowerCase()}`, one(r.evol), r.uvol === null ? null : `Usually ${one(r.uvol)}`);
  if (up) { const dd = fact(d, 'Line', ''), out = () => { const [a, b] = lineText(judge(r)); note.text(b ? `${a}, ${b} sure${wary(r, judge(r).line) ? '. Far above the line, don’t trust' : ''}` : 'Type one in'); }; lineBox(dd, r, j.line, out); const note = dd.append('small'); out(); }
  else fact(d, 'Actual', String(r.act), j.line === null ? null : `Line was ${one(j.line)}`);
});
dash.draw('why', el => {
  const c = current(); el.replaceChildren(); if (!c) return; const r = c.mine.find(r => r.act === null); if (!r || !(wrote(r) || reason(r))) return;
  const de = d3.select(el).append('details'); de.append('summary').text(`Why we expect ${one(r.exp)} in week ${r.week}`); whyList(de.append('div').attr('class', 'pp-whys'), r);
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
const story = r => `${r.season} week ${r.week} ${r.home ? 'vs' : 'at'} ${r.opp}\nNormal ${r.med === null ? 'not set yet' : one(r.med)}\nWe expected ${one(r.exp)} (${r.lo} to ${r.hi})${r.med === null ? '' : `\nCall: ${over(r) ? 'over' : 'under'} normal, ${p1(sure(r))} sure`}\n${judge(r).line === null ? 'No line' : 'Line ' + one(judge(r).line)}\n${r.act === null ? 'Not played yet' : 'Actual ' + r.act + (r.hurt ? ' (left hurt)' : '')}\n${VOL[r.stat]}: ${r.vol === null ? '' : r.vol + ', '}expected ${one(r.evol)}${r.uvol === null ? '' : ', usually ' + one(r.uvol)}`;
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

// ---- graphs: accuracy by situation, and what goes with it
const W = {who: 'med', x: 'spread'}, PAIRS = [['QB', 'p'], ['RB', 'ru'], ['RB', 're'], ['RB', 'c'], ['WR', 're'], ['WR', 'c'], ['TE', 're'], ['TE', 'c']];
const WX = {
  spread: {name: 'Point spread', v: r => r.spread, cut: [-9.9, -6.4, -2.9, 2.9, 6.4, 9.9, 99], lab: ['Underdog 10+', 'Underdog 6.5 to 9.5', 'Underdog 3 to 6', 'Within 2.5', 'Favored 3 to 6', 'Favored 6.5 to 9.5', 'Favored 10+'], ends: ['Big underdog', 'Even', 'Big favorite'], tight: ['Underdog', '', 'Favorite']},
  swing: {name: 'Volatility', v: r => r.swing, five: true, ends: ['Steady', '', 'Swingy']},
  total: {name: 'Point total', v: r => total(r), five: true, ends: ['Low total', '', 'High total']},
  conf: {name: 'Our confidence', v: r => W.who === 'med' ? sure(r) : lsure(r), five: true, ends: ['Less sure', '', 'More sure']},
  size: {name: 'Our number', v: r => r.exp, five: true, ends: ['Small', '', 'Big']},
  role: {name: 'Touches against usual', v: r => rel(r.evol, r.uvol), five: true, ends: ['Fewer', '', 'More']},
  allow: {name: 'Defense (1 = softest)', v: r => r.allow, five: true, ends: ['Soft', '', 'Tough']},
  games: {name: 'Games played', v: r => r.games, five: true, ends: ['Early season', '', 'Late']}
};
const wok = r => W.who === 'med' ? callOk(r) : lineOk(r);
const wrows = () => { const G = games(), pp = people(); return G && pp ? G.filter(W.who === 'med' ? scored : lined).map(r => ({r, pos: pp.get(r.id).position, ok: +wok(r)})) : null; };
dash.draw('accgrid', el => {
  const d = wrows(); el.replaceChildren(); if (!d) return; const box = el.clientWidth; if (!box) return;
  const f = WX[W.x], cols = box < 620 ? 2 : 4, gap = 14, w = Math.floor((box - gap * (cols - 1)) / cols), H = 170, m = {t: 26, r: 6, b: 24, l: 32}, root = d3.select(el).style('gap', gap + 'px').style('grid-template-columns', `repeat(${cols},minmax(0,1fr))`);
  for (const [pos, stat] of PAIRS) {
    const z = d.filter(q => q.pos === pos && q.r.stat === stat).map(q => ({...q, x: f.v(q.r)})).filter(q => q.x !== null && Number.isFinite(q.x)), cell = root.append('div').attr('class', 'pp-chart').style('min-height', 0); if (z.length < 150) { cell.append('p').attr('class', 'pp-small').text(`${pos} ${NAME[stat].toLowerCase()}: too few games`); continue; }
    const srt = z.map(q => q.x).sort((p, q) => p - q), cut = f.five ? [1, 2, 3, 4].map(i => srt[Math.floor(i * srt.length / 5)]).concat(Infinity) : f.cut, k = cut.length, bins = d3.range(k).map(i => z.filter(q => cut.findIndex(c => f.five ? q.x < c : q.x <= c) === i));
    const x = d3.scalePoint(d3.range(k), [m.l + 12, w - m.r - 10]), y = d3.scaleLinear([0.3, 0.85], [H - m.b, m.t]).clamp(true), all = d3.mean(z, q => q.ok);
    const svg = cell.append('svg').attr('width', w).attr('height', H).attr('role', 'img').attr('aria-label', `${pos} ${NAME[stat]}: ${bins.map((b, i) => `${f.lab ? f.lab[i] : 'group ' + (i + 1)} ${pc(d3.sum(b, q => q.ok), b.length)}`).join(', ')}`);
    svg.append('text').attr('class', 'b').attr('x', 0).attr('y', 13).text(`${pos} ${NAME[stat].toLowerCase()}`);
    for (const t of [0.4, 0.6, 0.8]) { svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(t)).attr('y2', y(t)).style('stroke', 'var(--cds-chart-grid)'); svg.append('text').attr('x', m.l - 5).attr('y', y(t) + 4).attr('text-anchor', 'end').text(100 * t + '%'); }
    svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(all)).attr('y2', y(all)).style('stroke', 'var(--color-fg-muted)').attr('stroke-dasharray', '4 3');
    const tip = tipBox(cell.node());
    bins.forEach((b, i) => {
      if (b.length < 20) return; const n = b.length, p = d3.mean(b, q => q.ok), se = 1.96 * Math.sqrt(p * (1 - p) / n), cx = x(i);
      svg.append('line').attr('x1', cx).attr('x2', cx).attr('y1', y(p - se)).attr('y2', y(p + se)).style('stroke', 'var(--color-fg)').attr('stroke-width', 2).attr('opacity', 0.3);
      const yr = [2025, 2026].map(s => b.filter(q => q.r.season === s));
      yr.forEach((q, j) => { if (q.length >= 10) svg.append('circle').attr('cx', cx + (j ? 4 : -4)).attr('cy', y(d3.mean(q, o => o.ok))).attr('r', 4).style('fill', `var(--c${j})`).style('stroke', 'var(--color-panel)').attr('stroke-width', 1.5); });
      const lab = f.lab ? f.lab[i] : `${one(d3.min(b, q => q.x) * (W.x === 'role' ? 100 : 1))} to ${one(d3.max(b, q => q.x) * (W.x === 'role' ? 100 : 1))}${['swing', 'conf', 'role'].includes(W.x) ? '%' : ''}`;
      svg.append('rect').attr('x', cx - x.step() / 2).attr('width', x.step()).attr('y', 0).attr('height', H).attr('fill', 'transparent').on('pointerenter pointerdown', () => placeTip(tip, w, cx, `${lab}\nRight ${pc(d3.sum(b, q => q.ok), n)} of ${n}\n2025: ${pc(d3.sum(yr[0], q => q.ok), yr[0].length)} of ${yr[0].length}\n2026: ${pc(d3.sum(yr[1], q => q.ok), yr[1].length)} of ${yr[1].length}`, 20)).on('pointerleave', () => tip.attr('hidden', true));
    });
    (w < 230 && f.tight || f.ends).forEach((t, i) => t && (i !== 1 || w > 230) && svg.append('text').attr('x', [m.l, x((k - 1) / 2) ?? w / 2, w - m.r][i]).attr('y', H - 6).attr('text-anchor', ['start', 'middle', 'end'][i]).text(t));
  }
});
const rank = v => { const o = v.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]), r = Array(v.length); for (let i = 0; i < o.length;) { let j = i; while (j < o.length && o[j][0] === o[i][0]) j++; for (let k = i; k < j; k++) r[o[k][1]] = (i + j) / 2; i = j; } return r; };
const corr = (u, v) => { const p = rank(u), q = rank(v), mp = d3.mean(p), mq = d3.mean(q); return d3.sum(p, (x, i) => (x - mp) * (q[i] - mq)) / Math.sqrt(d3.sum(p, x => (x - mp) ** 2) * d3.sum(q, x => (x - mq) ** 2) || 1); };
function corrCells() {
  const d = wrows(); if (!d) return null; const out = [];
  for (const k of Object.keys(WX)) for (const [pos, stat] of [['All', ''], ...PAIRS]) {
    const z = d.filter(q => pos === 'All' || (q.pos === pos && q.r.stat === stat)).map(q => ({x: WX[k].v(q.r), ok: q.ok, s: q.r.season})).filter(q => q.x !== null && Number.isFinite(q.x)), c = t => corr(t.map(q => q.x), t.map(q => q.ok)), y = [2025, 2026].map(s => z.filter(q => q.s === s));
    const v = z.length < 150 ? null : c(z), a = v === null ? [] : y.map(c); out.push({k, pos, stat, n: z.length, v, a, held: v !== null && Math.abs(v) > 1.96 / Math.sqrt(z.length) && a[0] * a[1] > 0});
  }
  return out;
}
dash.draw('corrnote', el => {
  const c = corrCells(); if (!c) return el.replaceChildren(); const g = c.filter(x => x.pos !== 'All' && x.k !== 'conf' && x.v !== null), h = g.filter(x => x.held), top = d3.max(g, x => Math.abs(x.v));
  el.textContent = `Leaving out our own confidence, ${h.length} of ${g.length} boxes stand out and point the same way in both seasons. Luck alone would give about ${Math.round(g.length * 0.045)}. The strongest is ${top.toFixed(2)}, where 0 is no link and 1 is a perfect one.`;
});
dash.draw('corrhead', el => { d3.select(el).selectAll('*').remove(); const tr = d3.select(el); tr.append('th').attr('class', 'l').text('Goes with being right?'); for (const [p, s] of [['All', ''], ...PAIRS]) { const h = tr.append('th'); h.text(p); if (s) h.append('small').style('display', 'block').text({p: 'pass', ru: 'rush', re: 'rec yds', c: 'catches'}[s]); } });
dash.draw('corrgrid', el => {
  const c = corrCells(); el.replaceChildren(); if (!c) return;
  for (const k of Object.keys(WX)) { const tr = d3.select(el).append('tr'); tr.append('td').attr('class', 'l').append('b').text(WX[k].name); for (const x of c.filter(q => q.k === k)) { const td = tr.append('td').attr('class', 'h'); if (x.v === null) { td.text('—'); continue; } td.style('background', `color-mix(in srgb, var(${x.v > 0 ? '--c0' : '--c1'}) ${Math.min(70, Math.abs(x.v) * 280).toFixed(0)}%, var(--color-panel))`).attr('title', `2025: ${x.a[0].toFixed(2)}, 2026: ${x.a[1].toFixed(2)}, ${x.n} calls`); td.append(x.held ? 'b' : 'span').text((x.v > 0 ? '+' : '') + x.v.toFixed(2).replace('-', '−') + (x.held ? ' ✓' : '')); } }
});
const swingers = () => { const d = wrows(); if (!d) return null; return [...d3.group(d.filter(q => q.r.swing !== null), q => q.r.id + q.r.stat).values()].filter(g => g.length >= 10).map(g => ({r: g[0].r, n: g.length, x: d3.mean(g, q => q.r.swing), y: d3.mean(g, q => q.ok), miss: 100 * d3.median(g, q => Math.abs(q.r.act - q.r.exp) / Math.max(1, q.r.exp))})); };
const V2 = {y: 'y'};
dash.draw('swingnote', el => { const d = swingers(); if (!d) return el.replaceChildren(); const c = corr(d.map(q => q.x), d.map(q => q[V2.y])); el.textContent = `${d.length} players with 10 or more calls in a stat. Correlation ${c.toFixed(2).replace('-', '−')}: ${Math.abs(c) < 0.1 ? 'no real link' : Math.abs(c) < 0.25 ? 'a weak link' : 'a clear link'}.`; });
dash.draw('swingdots', el => {
  const d = swingers(); if (!d) return; const w = el.clientWidth; if (!w) return; el.replaceChildren(); const H = Math.min(400, Math.max(280, w * 0.45)), m = {t: 26, r: 14, b: 40, l: 46}, acc = V2.y === 'y', hi = d3.quantile(d.map(q => q.x).sort(d3.ascending), 0.99), x = d3.scaleLinear([d3.min(d, q => q.x), hi], [m.l, w - m.r]).nice().clamp(true), y = d3.scaleLinear(acc ? [0, 1] : [0, d3.quantile(d.map(q => q.miss).sort(d3.ascending), 0.99)], [H - m.b, m.t]).clamp(true), pp = people();
  const svg = d3.select(el).append('svg').attr('width', w).attr('height', H).attr('role', 'img').attr('aria-label', `Volatility against ${acc ? 'how often we were right' : 'how far off we were'} for ${d.length} players`);
  for (const t of y.ticks(5)) { svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(t)).attr('y2', y(t)).style('stroke', 'var(--cds-chart-grid)'); svg.append('text').attr('x', m.l - 6).attr('y', y(t) + 4).attr('text-anchor', 'end').text((acc ? Math.round(100 * t) : t) + '%'); }
  for (const t of x.ticks(6)) svg.append('text').attr('x', x(t)).attr('y', H - m.b + 16).attr('text-anchor', 'middle').text(t + '%');
  svg.append('text').attr('x', (m.l + w - m.r) / 2).attr('y', H - 5).attr('text-anchor', 'middle').text(w < 500 ? 'Volatility' : 'Volatility: how much his results swing around his average'); svg.append('text').attr('x', 4).attr('y', 13).text(acc ? 'How often we were right' : 'Usual miss, as a share of our number');
  const tip = tipBox(el); svg.append('g').selectAll('circle').data(d).join('circle').attr('class', 'pt').attr('cx', q => x(q.x)).attr('cy', q => y(q[V2.y])).attr('r', 4).style('fill', 'var(--c0)').attr('fill-opacity', 0.5).on('pointerenter pointerdown', (e, q) => placeTip(tip, w, x(q.x), `${pp.get(q.r.id).name}, ${pp.get(q.r.id).position}\n${NAME[q.r.stat]}\nVolatility ${q.x.toFixed(0)}%\nRight ${(100 * q.y).toFixed(0)}% of ${q.n}\nUsual miss ${q.miss.toFixed(0)}%`, Math.max(0, Math.min(y(q[V2.y]) - 50, H - 120)))).on('pointerleave', () => tip.attr('hidden', true));
  const S5 = [...d].sort((p, q) => p.x - q.x), line = d3.range(5).map(i => { const b = S5.slice(Math.floor(i * d.length / 5), Math.floor((i + 1) * d.length / 5)); return [x(d3.mean(b, q => q.x)), y(d3.sum(b, q => q[V2.y] * q.n) / d3.sum(b, q => q.n))]; });
  svg.append('path').attr('d', d3.line()(line)).attr('fill', 'none').style('stroke', 'var(--c1)').attr('stroke-width', 2.5);
});
const drawG = () => ['accgrid', 'corrnote', 'corrgrid', 'swingnote', 'swingdots'].forEach(n => dash.draw(n));
document.querySelectorAll('[data-w]').forEach(e => e.addEventListener('change', () => { W[e.dataset.w] = e.value; if (e.dataset.w === 'x') dash.draw('accgrid'); else drawG(); }));
document.querySelectorAll('#pp-v2').forEach(e => e.addEventListener('change', () => { V2.y = e.value; dash.draw('swingnote'); dash.draw('swingdots'); }));

// ---- every prediction against the result
const SP = {who: 'med', box: 'link', spr: '', stat: 're', pos: '', season: 0, top: '', team: '', opp: '', find: '', po: '', ro: '', pd: '', rd: '', ot: '', dt: '', wks: '4', by: 'team'};
const bar = r => SP.who === 'med' ? r.med : r.line, pok = r => SP.who === 'med' ? callOk(r) : lineOk(r), barName = () => SP.who === 'med' ? 'his normal game' : 'the line';
const QF = ['po', 'ro', 'pd', 'rd'], QL = {po: ['Top 8 pass offense', '2nd quarter', '3rd quarter', 'Bottom 8 pass offense'], ro: ['Top 8 run offense', '2nd quarter', '3rd quarter', 'Bottom 8 run offense'], pd: ['Top 8 pass defense', '2nd quarter', '3rd quarter', 'Bottom 8 pass defense'], rd: ['Top 8 run defense', '2nd quarter', '3rd quarter', 'Bottom 8 run defense'], ot: ['Heating up most', 'A little better', 'A little worse', 'Cooling off most'], dt: ['Tightening most', 'A little better', 'A little worse', 'Loosening most']};
const quart = (r, k) => r[k] === null ? null : k === 'ot' || k === 'dt' ? r[k] : Math.ceil(r[k] / 8);
const WKS = [[1, 3], [4, 6], [7, 9], [10, 12], [13, 15], [16, 18]], wkg = r => WKS.findIndex(([, b]) => r.week <= b);
const sfit = r => (!SP.wks || (SP.wks === '4' ? r.week > 3 : wkg(r) === SP.wks.slice(1) - 0)) && (!SP.team || r.team === SP.team) && (!SP.opp || r.opp === SP.opp) && [...QF, 'ot', 'dt'].every(k => !SP[k] || quart(r, k) === +SP[k]) && (!SP.find.trim() || plain(people().get(r.id).name).includes(plain(SP.find).trim()));
// ---- how our predictions track results: by spread (matrix), then dot by dot
const spreadOk = r => !SP.spr || (SP.spr === 'fav' ? r.spread > 0 : SP.spr === 'dog' ? r.spread < 0 : SP.spr === 'big' ? Math.abs(r.spread) >= 6.5 : BY.spread.v(r) === +SP.spr);
const rowsFor = (F) => { const G = games(); return G && people() ? G.filter(r => (SP.who === 'med' ? scored(r) : lined(r)) && r.spread !== null && pick({...F, call: ''}, r) && sfit(r) && (!SP.top || (SP.who === 'med' ? sure(r) >= 65 : edge(r) >= 3))).map(r => ({r, x: r.exp - bar(r), y: r.act - bar(r), ok: +pok(r)})) : null; };
const pdots = () => rowsFor(SP)?.filter(q => spreadOk(q.r)) ?? null;
const f2 = v => v.toFixed(2).replace('-', '−'), linkOf = d => corr(d.map(q => q.x), d.map(q => q.y)), MATMIN = 30;
function matrix() {
  const d = rowsFor({...SP, stat: '', pos: ''}); if (!d) return null; const right = SP.box === 'right', val = t => right ? d3.mean(t, q => q.ok) : linkOf(t);
  return PAIRS.map(([pos, stat]) => {
    const row = d.filter(q => q.r.stat === stat && people().get(q.r.id).position === pos), by = d3.group(row, q => BY.spread.v(q.r));
    const cells = d3.range(7).map(i => { const c = by.get(i) ?? []; if (c.length < MATMIN) return {i, n: c.length, v: null}; const v = val(c), rest = row.filter(q => BY.spread.v(q.r) !== i), w = rest.length >= MATMIN ? val(rest) : null, p = d3.mean(row, q => q.ok);
      const z = w === null ? 0 : right ? (v - w) / Math.sqrt(p * (1 - p) * (1 / c.length + 1 / rest.length)) : (Math.atanh(v) - Math.atanh(w)) / Math.sqrt(1.06 / (c.length - 3) + 1.06 / (rest.length - 3)); return {i, n: c.length, v, odd: Math.abs(z) > 1.96}; });
    return {pos, stat, cells: [...cells, {i: '', n: row.length, v: row.length < MATMIN ? null : val(row)}]};
  });
}
const MSTAT = {p: 'passing', ru: 'rushing', re: 'receiving yards', c: 'catches'}, MH = [['Underdog', '10+'], ['Underdog', '6.5 to 9.5'], ['Underdog', '3 to 6'], ['Close game', 'within 2.5'], ['Favored', '3 to 6'], ['Favored', '6.5 to 9.5'], ['Favored', '10+'], ['Any', 'spread']];
dash.draw('mathead', el => { const tr = d3.select(el); tr.selectAll('*').remove(); tr.append('th').attr('class', 'l').text('Stat'); MH.forEach(([a, b]) => { const h = tr.append('th'); h.append('span').text(a); h.append('small').style('display', 'block').text(b); }); });
dash.draw('matnote', el => {
  const M = matrix(); if (!M) return void (el.textContent = ''); const C = M.flatMap(m => m.cells.slice(0, 7)).filter(c => c.v !== null), odd = C.filter(c => c.odd).length, all = M.map(m => m.cells[7].v).filter(v => v !== null), b = SP.who === 'med' ? 'his normal game' : 'the line';
  if (C.length < 5) return void (el.textContent = 'Too few predictions with these filters to compare spreads. Loosen one.');
  const lo = d3.min(all), hi = d3.max(all), say = SP.box === 'right' ? `Across every spread we’re right ${Math.round(100 * lo)} to ${Math.round(100 * hi)}% of the time against ${b}, depending on the stat.` : hi < 0.2 ? `How far we are from ${b} says little about how far he lands from it (${f2(lo)} to ${f2(hi)} by stat).` : `The further we are from ${b}, the further he tends to land the same way (${f2(lo)} to ${f2(hi)} by stat).`;
  el.textContent = `${say} ${odd ? `${odd} of ${C.length} boxes, marked ✱, ${odd === 1 ? 'differs' : 'differ'}` : `None of the ${C.length} boxes differ`} from the rest of their row by more than luck usually gives. Luck alone would mark about ${Math.max(1, Math.round(C.length * 0.05))}.`;
});
dash.draw('matgrid', el => {
  const M = matrix(); el.replaceChildren(); if (!M) return; const right = SP.box === 'right';
  for (const m of M) {
    const tr = d3.select(el).append('tr'), name = `${m.pos} ${MSTAT[m.stat]}`; tr.append('td').attr('class', 'l').append('b').text(name);
    for (const c of m.cells) {
      const td = tr.append('td').attr('class', 'h'); if (c.v === null) { td.append('span').text('—'); td.append('small').text(c.n ? 'only ' + c.n : 'none'); continue; }
      const s = right ? (c.v - 0.5) * 2.6 : c.v * 1.5, t = right ? Math.round(100 * c.v) + '%' : f2(c.v); td.style('background', `color-mix(in srgb, var(${s > 0 ? '--c0' : '--c1'}) ${Math.min(60, Math.abs(s) * 100).toFixed(0)}%, var(--color-panel))`);
      const on = SP.stat === m.stat && SP.pos === m.pos && SP.spr === String(c.i);
      td.append('button').attr('type', 'button').attr('class', 'pp-cell').attr('aria-pressed', on).attr('aria-label', `${name}, ${MH[c.i === '' ? 7 : c.i].join(' ')}: ${t}, ${c.n} predictions. Show these in the graph.`).text(t + (c.odd ? ' ✱' : '')).on('click', () => { Object.assign(SP, on ? {stat: '', pos: '', spr: ''} : {stat: m.stat, pos: m.pos, spr: String(c.i)}); document.querySelectorAll('[data-sp]').forEach(e => { e.value = String(SP[e.dataset.sp]); }); drawS(); }); td.append('small').text(num(c.n));
    }
  }
});
dash.draw('dothead', el => { const s = [SP.pos, SP.stat ? NAME[SP.stat].toLowerCase() : ''].filter(Boolean).join(' '), sp = SP.spr === '' ? '' : {fav: 'favored', dog: 'underdog', big: 'spread of 6.5 or more'}[SP.spr] ?? WX.spread.lab[+SP.spr].toLowerCase(); el.textContent = `What we expected against what he did${s || sp ? ': ' + [s, sp].filter(Boolean).join(', ') : ''}`; });
dash.draw('spreadnote', el => {
  const d = pdots(); if (!d) return void (el.textContent = ''); if (!d.length) return void (el.textContent = 'No predictions match these filters.'); const base = `${num(d.length)} predictions, ${pc(d3.sum(d, q => q.ok), d.length)} right.`, b = SP.who === 'med' ? 'his normal game' : 'the line';
  if (d.length < 50) return void (el.textContent = base + ' Too few to look for a link.');
  const s = [...d].sort((p, q) => p.x - q.x), k = Math.floor(d.length / 5), up = a => pc(d3.sum(a, q => +(q.y > 0)), a.length);
  el.textContent = `${base} Among the fifth where our number was highest against ${b}, ${up(s.slice(-k))} beat it. Among the lowest fifth, ${up(s.slice(0, k))} did. The link is ${f2(linkOf(d))}, where 0 is none and 1 is perfect.`;
});
dash.draw('spreaddots', el => {
  const d = pdots(); if (!d) return; const w = el.clientWidth; if (!w) return; el.replaceChildren(); if (!d.length) return;
  const phone = w < 520, H = phone ? 400 : Math.min(520, Math.max(420, w * 0.48)), m = {t: 30, r: 14, b: 48, l: 44}, q = (k, a) => d3.quantile(d.map(v => v[k]).sort(d3.ascending), a), few = d.length < 200, x = d3.scaleLinear([Math.min(0, q('x', few ? 0 : 0.002)), Math.max(0, q('x', few ? 1 : 0.998))], [m.l, w - m.r]).nice().clamp(true), y = d3.scaleLinear([Math.min(0, q('y', few ? 0 : 0.002)), Math.max(0, q('y', few ? 1 : 0.995))], [H - m.b, m.t]).nice().clamp(true), sg = t => t > 0 ? '+' + t : String(t).replace('-', '−'), b = barName(), unit = SP.stat === 'c' ? 'catches' : SP.stat ? 'yards' : 'yards or catches';
  const svg = d3.select(el).append('svg').attr('width', w).attr('height', H).attr('role', 'img').attr('aria-label', `Our number minus ${b} across, his result minus ${b} up, for ${d.length} predictions.`), txt = (tx, ty, a, t, c) => svg.append('text').attr('class', c || null).attr('x', tx).attr('y', ty).attr('text-anchor', a).text(t);
  for (const t of y.ticks(6)) { svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(t)).attr('y2', y(t)).style('stroke', t ? 'var(--cds-chart-grid)' : 'var(--color-fg-muted)'); txt(m.l - 6, y(t) + 4, 'end', sg(t)); }
  for (const t of x.ticks(phone ? 5 : 9)) { svg.append('line').attr('x1', x(t)).attr('x2', x(t)).attr('y1', m.t).attr('y2', H - m.b).style('stroke', t ? 'var(--cds-chart-grid)' : 'var(--color-fg-muted)'); txt(x(t), H - m.b + 17, 'middle', sg(t)); }
  txt(4, 14, 'start', `↑ What he did, minus ${b}, in ${unit}`); txt(w - m.r, H - 6, 'end', `What we expected, minus ${b} →`);
  const tip = tipBox(el), pp = people(), jit = r => SP.stat === 'c' ? ((r.id * 37 + r.week * 101 + r.season * 13) % 100 / 100 - 0.5) * 0.4 : 0;
  svg.append('g').selectAll('circle').data(d).join('circle').attr('class', 'pt').attr('cx', v => x(v.x)).attr('cy', v => y(v.y + jit(v.r))).attr('r', phone ? 2.5 : 3.5).style('fill', v => `var(${v.ok ? '--c0' : '--c1'})`).attr('fill-opacity', d.length > 1200 ? 0.35 : 0.55)
    .on('pointerenter pointerdown', (e, v) => placeTip(tip, w, x(v.x), `${pp.get(v.r.id).name}, ${pp.get(v.r.id).position}\n${v.r.spread ? (v.r.spread > 0 ? 'Favored by ' : 'Underdog by ') + Math.abs(v.r.spread) : 'Even game'}\n${story(v.r)}`, Math.min(Math.max(0, y(v.y) - 60), H - 210))).on('pointerleave', e => { if (e.pointerType === 'mouse') tip.attr('hidden', true); });
  if (d.length < 50) return; const s = [...d].sort((p, v) => p.x - v.x), n = d.length < 200 ? 5 : 8, mid = d3.range(n).map(i => { const g = s.slice(Math.floor(i * s.length / n), Math.floor((i + 1) * s.length / n)); return [x(d3.median(g, v => v.x)), y(d3.median(g, v => v.y))]; });
  for (const [c, k] of [['--color-panel', 6], ['--color-fg', 2.5]]) svg.append('path').attr('d', d3.line()(mid)).attr('fill', 'none').style('stroke', `var(${c})`).attr('stroke-width', k).attr('pointer-events', 'none');
});
// the same predictions, split by any one thing
const teamRow = v => ({k: v, lab: v}), BY = {
  team: {v: r => r.team}, opp: {v: r => r.opp}, player: {v: r => r.id, lab: k => people().get(k).name, min: 10},
  stat: {v: r => r.stat, lab: k => NAME[k], ord: ALLSTAT}, pos: {v: r => people().get(r.id).position, ord: ['QB', 'RB', 'WR', 'TE']}, season: {v: r => r.season, ord: [2025, 2026]}, wks: {v: wkg, lab: k => `Weeks ${WKS[k].join(' to ')}`, ord: [0, 1, 2, 3, 4, 5]},
  spread: {v: r => WX.spread.cut.findIndex(c => r.spread <= c), lab: k => WX.spread.lab[k], ord: [0, 1, 2, 3, 4, 5, 6]},
  conf: {v: r => SP.who === 'med' ? Math.min(4, Math.floor((sure(r) - 50) / 5)) : Math.max(0, Math.min(3, Math.floor((lsure(r) - 50) / 2))), lab: k => SP.who === 'med' ? ['50 to 55%', '55 to 60%', '60 to 65%', '65 to 70%', '70% or more'][k] + ' sure' : ['Under 52%', '52 to 54%', '54 to 56%', '56% or more'][k] + ' sure', ord: [0, 1, 2, 3, 4]},
  total: {v: r => [41, 44.5, 48].findIndex(c => total(r) <= c) + 1 || 4, lab: k => ['41 or less', '41.5 to 44.5', '45 to 48', 'Over 48'][k - 1], ord: [1, 2, 3, 4]},
  swing: {v: r => r.swing === null ? null : r.swing < 40 ? 1 : r.swing < 55 ? 2 : r.swing < 75 ? 3 : 4, lab: k => ['Steady (under 40%)', '40 to 55%', '55 to 75%', 'Swingy (75% or more)'][k - 1], ord: [1, 2, 3, 4]},
  ...Object.fromEntries([...QF, 'ot', 'dt'].map(k => [k, {v: r => quart(r, k), lab: q => QL[k][q - 1], ord: [1, 2, 3, 4]}]))
};
const split = () => { const d = pdots(); if (!d) return null; const b = BY[SP.by], g = d3.group(d.filter(q => b.v(q.r) !== null), q => b.v(q.r)), out = [...g].map(([k, z]) => ({k, lab: b.lab ? b.lab(k) : String(k), n: z.length, ok: d3.sum(z, q => q.ok), up: d3.sum(z, q => +(q.r.act > bar(q.r)))})).filter(x => x.n >= (b.min ?? 20)); return out.sort(b.ord ? (p, q) => b.ord.indexOf(p.k) - b.ord.indexOf(q.k) : (p, q) => q.ok / q.n - p.ok / p.n); };
dash.draw('splitnote', el => {
  const z = split(); if (!z) return el.replaceChildren(); if (z.length < 2) return void (el.textContent = 'Not enough predictions to compare groups. Loosen a filter.');
  const n = d3.sum(z, x => x.n), p = d3.sum(z, x => x.ok) / n, c = d3.sum(z, x => (x.ok - x.n * p) ** 2 / (x.n * p * (1 - p) || 1)), f = z.length - 1, big = c > f * (1 - 2 / (9 * f) + 1.645 * Math.sqrt(2 / (9 * f))) ** 3;
  el.textContent = big ? 'The gaps between these groups are bigger than luck usually gives. Try enough filters and a few will be, so look for a reason too.' : 'The gaps between these groups are about what luck alone would give.';
});
dash.draw('split', el => {
  const z = split(); el.replaceChildren(); if (!z) return; dash.draw('upname');
  const show = z.length > 40 ? [...z.slice(0, 15), null, ...z.slice(-15)] : z;
  for (const x of show) { const tr = d3.select(el).append('tr'); if (!x) { tr.append('td').attr('class', 'l').attr('colspan', 4).text(`${z.length - 30} more in between`); continue; } const p = x.ok / x.n, se = 1.96 * Math.sqrt(p * (1 - p) / x.n); tr.append('td').attr('class', 'l').append('b').text(x.lab); two(tr.append('td'), pc(x.ok, x.n), `${Math.max(0, 100 * (p - se)).toFixed(0)} to ${Math.min(100, 100 * (p + se)).toFixed(0)}%`); tr.append('td').text(num(x.n)); tr.append('td').text(pc(x.up, x.n)); }
});
const drawS = () => ['matnote', 'matgrid', 'dothead', 'spreadnote', 'spreaddots', 'splitnote', 'split'].forEach(n => dash.draw(n));
dash.draw('upname', el => { el.textContent = SP.who === 'med' ? 'He beat normal' : 'He beat the line'; });
dash.draw('teamopts', el => { const G = games(); if (!G) return; const v = el.value; el.replaceChildren(new Option('All', ''), ...[...new Set(G.map(r => r.team))].sort().map(t => new Option(t, t))); el.value = v; });
dash.draw('nameopts', el => { const pp = people(), G = games(); if (!pp || !G) return; const s = new Set(G.filter(r => r.core === 1).map(r => r.id)); el.replaceChildren(...[...pp.values()].filter(p => s.has(p.id)).map(p => p.name).sort().map(n => new Option(n, n))); });
document.querySelectorAll('[data-sp]').forEach(e => e.addEventListener(e.type === 'search' ? 'input' : 'change', () => { const k = e.dataset.sp; SP[k] = k === 'season' ? +e.value : e.value; if (k === 'by') { dash.draw('splitnote'); dash.draw('split'); } else if (k === 'box') { dash.draw('matnote'); dash.draw('matgrid'); } else drawS(); }));
document.querySelectorAll('#pp-clear').forEach(b => b.addEventListener('click', () => { for (const k of ['pos', 'spr', 'top', 'team', 'opp', 'find', 'stat', ...QF, 'ot', 'dt']) SP[k] = ''; SP.season = 0; SP.wks = '4'; document.querySelectorAll('[data-sp]').forEach(e => { e.value = String(SP[e.dataset.sp]); }); drawS(); }));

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
const SORT = {conf: sure, big: r => r.boom, up: r => r.exp - r.med, down: r => r.med - r.exp, lup: nl((r, l) => r.exp - l), ldown: nl((r, l) => l - r.exp), role: r => rel(r.evol, r.uvol), boom: r => r.act === null ? null : r.act - r.med, bust: r => r.act === null ? null : r.med - r.act};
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
const nameCell = (tr, p, stat) => { const td = tr.append('td').attr('class', 'l'); td.append('button').attr('type', 'button').attr('class', 'pp-link').text(p.name).on('click', () => choose(p.id, true, stat)); td.append('small').text(`${p.position}, ${p.team}`); td.append('small').text(NAME[stat]); return td; };
// Chance of a bad passing day, from the game simulator ('badday' data). Bad = 75% or less of his average over his last 8 games.
const badDays = () => { const d = rows('badday'); return d ? d.map(x => ({id: +x.id, w: +x.season * 100 + +x.week, chance: +x.chance, below: +x.below, act: x.actual === null || x.actual === '' ? null : +x.actual, dud: +x.dud === 1})) : null; };
dash.draw('biglist', el => {
  const G = games(), pp = people(); el.replaceChildren(); el.className = ''; if (!G || !pp || !B.week || B.week < 9999) return;
  const d = G.filter(r => wk(r) === B.week && r.boom !== null && pick({...B, season: 0, call: ''}, r)); if (!d.length) return; const root = d3.select(el).attr('class', 'pp-bigs');
  for (const [k, t] of [['ru', '100+ rushing yards'], ['re', '100+ receiving yards'], ['p', '300+ passing yards']]) {
    const z = d.filter(r => r.stat === k).sort((x, y) => y.boom - x.boom).slice(0, 5); if (!z.length) continue; const b = root.append('div'); b.append('h3').text('Best shots at ' + t);
    for (const r of z) { const q = b.append('div'), l = q.append('span'); l.append('button').attr('type', 'button').attr('class', 'pp-link').text(pp.get(r.id).name).on('click', () => choose(r.id, true, r.stat)); l.append('small').text(`${r.home ? 'vs' : 'at'} ${r.opp}`); q.append('b').text(bigText(r) + (r.act === null ? '' : r.act >= BIGM[k] ? ' ✓' : ` (${r.act})`)); }
  }
  const M = new Map(d.filter(r => r.stat === 'p').map(r => [+r.id, r])), Q = (badDays() ?? []).filter(x => x.w === B.week && M.has(x.id)).sort((x, y) => y.chance - x.chance).slice(0, 5); if (!Q.length) return;
  const b = root.append('div'); b.append('h3').text('Quarterbacks at risk of a bad day');
  for (const x of Q) { const r = M.get(x.id), q = b.append('div'), l = q.append('span'); l.append('button').attr('type', 'button').attr('class', 'pp-link').text(pp.get(r.id).name).on('click', () => choose(r.id, true, 'p')); l.append('small').text(`${x.below} yards or less`); q.append('b').text(Math.round(x.chance) + '%' + (x.act === null ? '' : x.dud ? ' ✓' : ` (${x.act})`)); }
  if (Q.some(x => x.act === null)) b.append('p').attr('class', 'pp-small').text('Made before final injury reports.');
});
dash.draw('boardtable', el => {
  const d = boardRows(); el.replaceChildren(); if (!d) return;
  for (const {r, p} of d.slice(0, 200)) {
    const tr = d3.select(el).append('tr'), td = nameCell(tr, p, r.stat); td.append('small').text(`${B.week < 9999 ? 'Wk ' + r.week + ' ' : ''}${r.home ? 'vs' : 'at'} ${r.opp}`);
    two(tr.append('td').attr('class', 'l'), `${over(r) ? 'Over' : 'Under'} ${one(r.med)}`, `${p1(sure(r))} sure${agrees(r) ? ', ' + agrees(r) : ''}${r.act === null ? '' : r.act === r.med ? ', even' : callOk(r) ? ', ✓ right' : ', ✗ wrong'}`);
    two(tr.append('td'), bigText(r), bigName(r)); two(tr.append('td'), one(r.exp), `${r.lo} to ${r.hi}`);
    const j = judge(r), l = tr.append('td'), note = () => { const q = judge(r); n.text(q.line === null ? '' : `${q.side === 'o' ? 'Over' : 'Under'} ${p1(q.conf)}${wary(r, q.line) ? ', don’t trust' : r.act === null || r.act === r.line ? '' : lineOk(r) ? ' ✓' : ' ✗'}`); }; let n; if (j.open) lineBox(l, r, j.line, note); else l.append('b').text(j.line === null ? '—' : one(j.line)); n = l.append('small'); note();
    if (r.act === null) tr.append('td').text('—'); else two(tr.append('td'), String(r.act), `${plus(r.act - r.med)} vs normal${r.hurt ? ', left hurt' : ''}`); two(tr.append('td'), ...touches(r));
  }
});
dash.draw('bigrec', el => {
  const G = games(); el.replaceChildren(); if (!G) return; const d = G.filter(r => r.act !== null && r.boom !== null);
  for (const [lo, hi, t] of [[0, 5, 'Under 5%'], [5, 10, '5 to 10%'], [10, 20, '10 to 20%'], [20, 30, '20 to 30%'], [30, 101, '30% or more']]) { const z = d.filter(r => r.boom >= lo && r.boom < hi), k = z.filter(r => r.act >= BIGM[r.stat]).length, tr = d3.select(el).append('tr'); tr.append('td').attr('class', 'l').text(t); for (const v of [num(z.length), z.length ? p1(d3.mean(z, r => r.boom)) : '—', z.length ? `${p1(100 * k / z.length)}` : '—']) tr.append('td').text(v); }
});
// Next tick and two ticks under ('ticks': weekly top 10 per stat, 'tickall': everyone's counts)
const TQ = {base: 'normal', week: 'next', stat: '', show: '5', find: ''}; let rawT = null, TK = [], rawA2 = null, TA = [];
const nn = v => v === null || v === undefined || v === '' ? null : +v;
const ticks = () => { const d = rows('ticks'); if (!d) return null; if (d !== rawT) { rawT = d; TK = d.map(x => ({...x, id: +x.id, season: +x.season, week: +x.week, home: +x.home, rank: +x.rank, start: +x.start, next: +x.next, two: +x.two, p: +x.p, p2: +x.p2, act: nn(x.act), hurt: +x.hurt, ai: nn(x.ai)})); } return TK; };
const tickAll = () => { const d = rows('tickall'); if (!d) return null; if (d !== rawA2) { rawA2 = d; TA = d.map(x => ({base: x.base, stat: x.stat, season: +x.season, week: +x.week, n: +x.n, hit: +x.hit, n2: +x.n2, h2: +x.h2})); } return TA; };
const upNext = d => { const u = d.filter(x => x.act === null); return u.length ? d3.max(u, wk) : null; };
const inScope = (x, w) => TQ.week === 'all' ? true : TQ.week === '2025' || TQ.week === '2026' ? x.season === +TQ.week : wk(x) === w;
const tickWeek = d => TQ.week === 'next' ? upNext(d) ?? d3.max(d, wk) : +TQ.week;
const tickBase = (scoped = true) => { const d = ticks(); if (!d) return null; const w = tickWeek(d); return d.filter(x => x.base === TQ.base && (!TQ.stat || x.stat === TQ.stat) && (!scoped || inScope(x, w))); };
const hitN = x => x.act >= x.next, hit2 = x => x.act >= x.two;
dash.draw('tickweek', el => {
  const d = ticks(); if (!d) return el.replaceChildren(); const u = upNext(d), w = [...new Set(d.map(wk))].sort((x, y) => y - x).filter(x => x !== u);
  el.replaceChildren(...(u ? [new Option(`Week ${u % 100}, not played`, 'next')] : []), new Option('All played weeks', 'all'), new Option('All of 2026', '2026'), new Option('All of 2025', '2025'), ...w.map(x => new Option(`Week ${x % 100}, ${Math.floor(x / 100)}`, x))); el.value = TQ.week; if (el.selectedIndex < 0) { el.value = 'all'; TQ.week = 'all'; }
});
const tickPlayed = () => { let d = tickBase(), wide = false; if (!d) return null; if (!d.some(x => x.act !== null)) { d = tickBase(false); wide = true; } return {d: d.filter(x => x.act !== null), wide}; };
dash.draw('tickscope', el => {
  const q = tickPlayed(); if (!q) return el.replaceChildren(); const w = tickWeek(ticks());
  const when = q.wide || TQ.week === 'all' ? '2025 and 2026 so far' : TQ.week.length === 4 ? 'All of ' + TQ.week : `Week ${w % 100}, ${Math.floor(w / 100)}`;
  el.textContent = `${when}${TQ.stat ? ', ' + NAME[TQ.stat].toLowerCase() : ', all four stats'}${q.wide ? '. This week hasn’t been played, so these are the past weeks.' : '.'}`;
});
dash.draw('tickrates', el => {
  const q = tickPlayed(), A = tickAll(); el.replaceChildren(); if (!q || !A) return; const w = tickWeek(ticks());
  const row = (lab, sub, n, h, n2, h2, s1, s2) => { const tr = d3.select(el).append('tr'), td = tr.append('td').attr('class', 'l'); td.append('b').text(lab); if (sub) td.append('small').text(sub); for (const [k, m, v] of [[h, n, s1], [h2, n2, s2]]) { const c = tr.append('td'); c.append('b').text(pc(k, m)); c.append('small').text(`${num(k)}/${num(m)}`); if (v !== undefined && m) c.append('small').text(`we said ${v.toFixed(0)}%`); } };
  const grp = (lab, sub, z) => { const y = z.filter(x => x.two > 0); row(lab, sub, z.length, z.filter(hitN).length, y.length, y.filter(hit2).length, d3.mean(z, x => x.p), d3.mean(y, x => x.p2)); };
  const top = q.d.filter(x => x.rank <= 5); grp('Our top 5', 'each week, each stat', top); grp('Our top 10', null, q.d);
  const a = A.filter(x => x.base === TQ.base && (!TQ.stat || x.stat === TQ.stat) && (q.wide || inScope(x, w))), S = k => d3.sum(a, x => x[k]); row('Everyone', TQ.base === 'line' ? 'with a line' : 'regular players', S('n'), S('hit'), S('n2'), S('h2'));
  const L = q.d.filter(x => x.ai !== null); if (L.length) { const all = L.length < q.d.length ? 'same weeks as the AI' : null; const raw = (lab, sub, z) => { const y = z.filter(x => x.two > 0); row(lab, sub, z.length, z.filter(hitN).length, y.length, y.filter(hit2).length); }; raw('The AI’s 5', all ? '2026, weeks 2 to 16' : null, L.filter(x => x.ai === 1)); if (all) raw('Our top 5', all, L.filter(x => x.rank <= 5)); }
});
const tickList = () => {
  const d = tickBase(), pp = people(); if (!d || !pp) return null; const f = TQ.find.trim().toLowerCase();
  return d.filter(x => (TQ.week !== 'all' || x.act !== null) && (TQ.show === '5' ? x.rank <= 5 : TQ.show === 'ai' ? x.ai === 1 : TQ.show === 'miss' ? x.act !== null && x.two > 0 && !hit2(x) : true) && (!f || (pp.get(x.id).name + ' ' + pp.get(x.id).team).toLowerCase().includes(f))).sort((x, y) => wk(y) - wk(x) || ALLSTAT.indexOf(x.stat) - ALLSTAT.indexOf(y.stat) || x.rank - y.rank);
};
dash.draw('ticknote', el => {
  const d = tickList(); if (!d) return el.replaceChildren(); const g = d.filter(x => x.act !== null), y = g.filter(x => x.two > 0), more = d.length > 150 ? ' Showing the first 150.' : '';
  el.textContent = !d.length ? (TQ.show === 'ai' ? 'The AI only picked for 2026 weeks 2 to 16, counting up from the betting line.' : TQ.show === 'miss' ? 'Nobody here missed it, or the games haven’t been played.' : 'Nobody matches these filters.') : TQ.show === 'miss' ? `${num(d.length)} of our top 10 missed even two under.${more}` : g.length ? `${num(g.filter(hitN).length)} of these ${num(g.length)} reached the next tick, and ${num(y.filter(hit2).length)} of ${num(y.length)} reached two under.${more}` : `${d.length} players, not played yet.${more}`;
});
dash.draw('tickfrom', el => { el.textContent = TQ.base === 'line' ? 'Line' : 'Normal'; });
dash.draw('ticklist', el => {
  const d = tickList(), pp = people(); el.replaceChildren(); if (!d) return; const many = new Set(d.map(wk)).size > 1;
  for (const x of d.slice(0, 150)) {
    const tr = d3.select(el).append('tr'), td = nameCell(tr, pp.get(x.id), x.stat); td.append('small').text(`${many ? `Wk ${x.week}, ${x.season}, ` : ''}${x.home ? 'vs' : 'at'} ${x.opp}`); td.append('small').text(`Our #${x.rank}${x.ai === 1 ? ', AI pick' : ''}`);
    tr.append('td').text(one(x.start));
    const cell = (v, p, ok) => { const c = tr.append('td'); c.append('b').text(v > 0 ? v : '—'); if (v <= 0) return; c.append('small').text(p.toFixed(0) + '%'); if (x.act !== null) c.append('small').text(ok ? '✓' : '✗ missed'); };
    cell(x.next, x.p, hitN(x)); cell(x.two, x.p2, hit2(x)); if (x.act === null) tr.append('td').text('—'); else two(tr.append('td'), String(x.act), x.hurt ? 'left hurt' : '');
  }
});
document.querySelectorAll('[data-tk]').forEach(e => e.addEventListener(e.type === 'search' ? 'input' : 'change', () => { TQ[e.dataset.tk] = e.value; if (e.dataset.tk === 'show' && e.value === 'ai') { TQ.base = 'line'; if (TQ.week === 'next') TQ.week = 'all'; document.querySelectorAll('[data-tk=base]').forEach(b => { b.value = 'line'; }); dash.draw('tickweek'); } ['tickscope', 'tickrates', 'ticknote', 'tickfrom', 'ticklist'].forEach(n => dash.draw(n)); }));
dash.draw('badrec', el => {
  const D = badDays(); el.replaceChildren(); if (!D) return; const d = D.filter(x => x.act !== null);
  for (const [lo, hi, t] of [[0, 10, 'Under 10%'], [10, 20, '10 to 20%'], [20, 30, '20 to 30%'], [30, 101, '30% or more']]) { const z = d.filter(x => x.chance >= lo && x.chance < hi), k = z.filter(x => x.dud).length, tr = d3.select(el).append('tr'); tr.append('td').attr('class', 'l').text(t); for (const v of [num(z.length), z.length ? p1(d3.mean(z, x => x.chance)) : '—', z.length ? p1(100 * k / z.length) : '—']) tr.append('td').text(v); }
});
document.querySelectorAll('[data-b]').forEach(e => e.addEventListener(e.type === 'search' ? 'input' : 'change', () => { const k = e.dataset.b; B[k] = k === 'week' || k === 'conf' ? +e.value : e.value; dash.draw('boardtable'); dash.draw('boardnote'); dash.draw('biglist'); }));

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

// ---- picks: kinds of pick ("pockets"), this week's, and every past one at FanDuel's price
const KD = {
  lb: {name: 'Lead back, team a bigger favorite than usual', side: 'u', why: 'Teams that are ahead throw to their lead back less.'}, cu: {name: 'We give the under 56% or more', side: 'u', why: 'Our corrected chance, checked at FanDuel’s line.'},
  fr: {name: 'Just became a bigger first read', side: 'u', why: 'Lines jump after a receiver gets more first looks, usually by too much.'}, nq: {name: 'Back’s catches with a new quarterback', side: 'u'}, wm: {name: 'Much worse against man coverage', side: 'u'}, wr: {name: 'Wind, or his top receiver is out', side: 'u'},
  ud: {name: 'Underdog quarterback or low total', side: 'u'}, fb: {name: 'Backup back filling in', side: 'o'}, fd: {name: 'First downs per target', side: 'o'}, ht: {name: 'Hot tight end', side: 'o'}, rs: {name: 'Rushing signs line up', side: 'o'}};
const CORE = ['lb', 'cu', 'fr'], nz = v => v === null || v === undefined || v === '' ? null : +v;
let rawD = null, PAST = null, rawK = null, WEEKP = null;
const past = () => { const d = rows('fd'), pp = people(); if (!d || !pp) return null; if (d !== rawD) { rawD = d; PAST = d.map(r => { const id = nz(r.id), p = pp.get(id), pk = r.pk ? String(r.pk).split(' ') : [], s = new Set(pk.map(k => KD[k].side)); return {id, name: p?.name ?? r.name, pos: p?.position ?? '', team: r.team, opp: r.opp, season: +r.season, week: +r.week, stat: r.stat, line: +r.line, over: +r.over, under: +r.under, act: +r.act, u: nz(r.u), pj: nz(r.pj), spread: nz(r.spread), pk, split: s.size > 1, side: s.size === 1 ? [...s][0] : 'u', find: plain(p?.name ?? r.name)}; }); } return PAST; };
const weekPicks = () => { const d = rows('picks'); if (!d) return null; if (d !== rawK) { rawK = d; WEEKP = d.map(r => ({...r, id: nz(r.id), season: +r.season, week: +r.week, home: +r.home, line: nz(r.line), over: nz(r.over), under: nz(r.under), u: nz(r.u), act: nz(r.act), pk: String(r.pk).split(' '), side: r.call === 'over' ? 'o' : 'u', pass: r.call === 'pass'})); } return WEEKP; };
const pays = r => r.side === 'o' ? r.over : r.under, won = r => r.side === 'o' ? r.act > r.line : r.act < r.line, gain = r => won(r) ? 100 * (pays(r) - 1) : -100;
// record with a likely range; results in the same game move together, so the range is worked out game by game
function tallyUp(d) {
  d = d.filter(r => r.act !== r.line); const n = d.length; if (!n) return {n: 0, k: 0, roi: 0, lo: 0, hi: 0, rate: 0, need: 0};
  const k = d.filter(won).length, roi = d3.mean(d, gain), se = Math.sqrt(d3.sum(d3.rollup(d, g => d3.sum(g, r => gain(r) - roi), r => r.season * 1e6 + r.week * 1e4 + (r.team < r.opp ? tix(r.team) * 100 : tix(r.opp) * 100)).values(), v => v * v)) / n;
  return {n, k, rate: 100 * k / n, need: d3.mean(d, r => 100 / pays(r)), roi, lo: roi - 1.96 * se, hi: roi + 1.96 * se};
}
const TI = new Map(), tix = t => { if (!TI.has(t)) TI.set(t, TI.size); return TI.get(t); };
const rec3 = t => `${num(t.k)} of ${num(t.n)} (${p1(t.rate)}, needed ${p1(t.need)})`, span = t => `${cash(t.lo)} to ${cash(t.hi)}`;
const PK = {kind: 'core', season: '', week: '', stat: '', side: '', team: '', opp: '', find: '', pos: '', res: '', by: 'week', show: 50};
const KINDS = {core: 'Pockets we’re picking now', all: 'All 11 pockets', split: 'Pockets disagreed, so a pass', every: 'Every line, our side'};
function pastRows(kind = PK.kind, skip) {
  const d = past(); if (!d) return null; const f = plain(PK.find).trim();
  return d.filter(r => (!PK.season || r.season === +PK.season) && (!PK.week || r.week === +PK.week) && (!PK.stat || r.stat === PK.stat) && (!PK.team || r.team === PK.team) && (!PK.opp || r.opp === PK.opp) && (!PK.pos || r.pos === PK.pos) && (!f || r.find.includes(f))
    && (kind === 'every' ? r.u !== null && !small(r) : kind === 'split' ? r.split : kind === 'all' ? r.pk.length && !r.split : kind === 'core' ? !r.split && r.pk.some(k => CORE.includes(k)) : r.pk.includes(kind)))
    .map(r => ({...r, side: KD[kind]?.side ?? (kind === 'every' ? (r.u >= 50 ? 'u' : 'o') : r.side)})).filter(r => skip || ((!PK.side || r.side === PK.side) && (!PK.res || (r.act !== r.line && won(r) === (PK.res === 'w')))));
}
dash.draw('pastteams', el => { const d = past(); if (!d) return el.replaceChildren(); const v = PK[el.dataset.pk]; el.replaceChildren(new Option('All', ''), ...[...new Set(d.map(r => r.team))].sort().map(t => new Option(t, t))); el.value = v; });
dash.draw('pastweeks', el => { el.replaceChildren(new Option('All', ''), ...d3.range(2, 19).map(w => new Option('Week ' + w, w))); el.value = PK.week; });
dash.draw('pastkinds', el => { el.replaceChildren(...Object.entries(KINDS).map(([k, v]) => new Option(v, k)), ...Object.entries(KD).map(([k, v]) => new Option('Only: ' + v.name, k))); el.value = PK.kind; });
dash.draw('pastsum', el => {
  const d = pastRows(); el.replaceChildren(); if (!d) return; const t = tallyUp(d), s = d3.select(el), even = d.length - t.n;
  if (!t.n) return void s.append('p').text('No past picks match these filters.');
  const x = s.append('dl').attr('class', 'pp-facts');
  fact(x, 'Won', `${num(t.k)} of ${num(t.n)}`, even ? `${even} more landed on the line` : null); fact(x, 'Win rate', p1(t.rate), `Needed ${p1(t.need)} at these prices`);
  fact(x, 'Return per $100', cash(t.roi), t.n < 30 ? 'Too few to read much into' : `Likely ${span(t)}`);
  const y = [2025, 2026].map(q => tallyUp(d.filter(r => r.season === q))); fact(x, '2025, then 2026', y.map(q => q.n ? cash(q.roi) : '—').join(', '), y.map(q => num(q.n)).join(' and ') + ' picks');
});
const drawBox = (el, H, label, fn) => { const w = el.clientWidth; if (!w) return; el.replaceChildren(); const svg = d3.select(el).append('svg').attr('width', w).attr('height', H).attr('role', 'img').attr('aria-label', label); fn(svg, w, tipBox(el)); };
const SC = {2025: '--c0', 2026: '--c1'};
dash.draw('pastline', el => {
  const d = pastRows(); if (!d) return; const S = [2025, 2026].map(y => { let c = 0, n = 0; const g = d3.group(d.filter(r => r.season === y && r.act !== r.line), r => r.week); return {y, pts: [...g.keys()].sort((a, b) => a - b).map(w => { const q = g.get(w); n += q.length; return {y, w, m: d3.sum(q, gain), n: q.length, k: q.filter(won).length, c: c += d3.sum(q, gain), all: n}; })}; }).filter(s => s.pts.length), P0 = S.flatMap(s => s.pts);
  if (!P0.length) return el.replaceChildren();
  const m = {t: 14, r: 46, b: 30, l: 58}, H = 250, big = v => (v < 0 ? '−' : '') + '$' + num(Math.abs(Math.round(v)));
  drawBox(el, H, 'Running total by week for each season, betting $100 on every pick shown.', (svg, w, tip) => {
    const x = d3.scaleLinear([1, d3.max(P0, p => p.w)], [m.l, w - m.r]), y = d3.scaleLinear(d3.extent([0, ...P0.map(p => p.c)]), [H - m.b, m.t]).nice();
    for (const t of y.ticks(4)) { svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(t)).attr('y2', y(t)).style('stroke', t ? 'var(--cds-chart-grid)' : 'var(--color-fg-muted)'); svg.append('text').attr('x', m.l - 8).attr('y', y(t) + 4).attr('text-anchor', 'end').text(big(t)); }
    x.ticks(8).filter(Number.isInteger).forEach(t => svg.append('text').attr('x', x(t)).attr('y', H - 10).attr('text-anchor', 'middle').text((t === 1 ? 'Wk ' : '') + t));
    const ends = S.map(s => y(s.pts.at(-1).c)); if (ends.length > 1 && Math.abs(ends[0] - ends[1]) < 14) { const o = ends[0] <= ends[1] ? -1 : 1, c = (ends[0] + ends[1]) / 2; ends[0] = c + 7 * o; ends[1] = c - 7 * o; }
    S.forEach((s, i) => { const pts = s.pts[0].w > 1 ? [{w: s.pts[0].w - 1, c: 0}, ...s.pts] : s.pts; svg.append('path').attr('d', d3.line(p => x(p.w), p => y(p.c))(pts)).attr('fill', 'none').style('stroke', `var(${SC[s.y]})`).attr('stroke-width', 2); const e = s.pts.at(-1); svg.append('circle').attr('cx', x(e.w)).attr('cy', y(e.c)).attr('r', 4).style('fill', `var(${SC[s.y]})`); svg.append('text').attr('class', 'b').attr('x', x(e.w) + 8).attr('y', ends[i] + 4).text(s.y); });
    const cur = svg.append('line').attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--color-fg-muted)').attr('opacity', 0);
    const at = e => { const q = Math.round(x.invert(d3.pointer(e, svg.node())[0])), h = P0.filter(p => p.w === q); if (!h.length) return hide(); cur.attr('x1', x(q)).attr('x2', x(q)).attr('opacity', 0.6); placeTip(tip, w, x(q), `Week ${q}\n` + h.map(p => `${p.y}: ${p.k} of ${p.n} won, ${cash(p.m)}\nTotal so far ${big(p.c)} on ${p.all} picks`).join('\n')); }, hide = () => { cur.attr('opacity', 0); tip.attr('hidden', true); };
    svg.append('rect').attr('x', m.l).attr('width', w - m.l - m.r).attr('height', H).attr('fill', 'transparent').on('pointermove pointerdown', at).on('pointerleave', hide);
  });
});
const CB = [[0, 50, 'Under 50'], [50, 52, '50'], [52, 54, '52'], [54, 56, '54'], [56, 58, '56'], [58, 60, '58'], [60, 101, '60+']];
const confBins = () => { const d = pastRows('every', true); return d && CB.map(([a, b, lab]) => { const q = d.filter(r => r.u >= a && r.u < b).map(r => ({...r, side: 'u'})), t = tallyUp(q), se = t.n ? 100 * Math.sqrt(t.rate / 100 * (1 - t.rate / 100) / t.n) : 0; return {a, b, lab, ...t, l: Math.max(0, t.rate - 1.96 * se), h: Math.min(100, t.rate + 1.96 * se)}; }); };
dash.draw('curvenote', el => {
  const B2 = confBins(); if (!B2) return void (el.textContent = ''); const sum = (a, b) => tallyUp(pastRows('every', true).filter(r => r.u >= a && r.u < b).map(r => ({...r, side: 'u'}))), hi = sum(56, 101), lo = sum(50, 56), top = B2.at(-1);
  el.textContent = !hi.n ? 'No unders at 56% or more with these filters.' : `At 56% or more, unders won ${rec3(hi)}, ${cash(hi.roi)} per $100. From 50 to 56% they won ${p1(lo.rate)} of ${num(lo.n)}, ${cash(lo.roi)}.` + (top.n < 30 ? '' : ` It ${top.rate > B2[5].rate ? 'keeps rising' : 'stops rising'} at 60%, where they won ${top.k} of ${top.n} (${p1(top.rate)}), so ${top.rate > B2[5].rate ? 'that’s still a small group' : 'don’t treat 60% as better than 58%'}.`);
});
dash.draw('pastcurve', el => {
  const D = confBins(); if (!D) return; const Q = D.filter(b => b.n >= 10), H = 270, m = {t: 24, r: 8, b: 46, l: 38}; if (!Q.length) return void (el.textContent = 'Too few lines with these filters.');
  drawBox(el, H, 'How often the under won, by the chance we gave it, with the rate needed to break even.', (svg, w, tip) => {
    const x = d3.scaleBand(D.map(b => b.lab), [m.l, w - m.r]), y = d3.scaleLinear([Math.max(0, Math.min(40, d3.min(Q, b => b.l))), Math.min(100, Math.max(70, d3.max(Q, b => b.h)))], [H - m.b, m.t]).nice(5), mid = b => x(b.lab) + x.bandwidth() / 2, wide = x.bandwidth() > 60;
    for (const t of y.ticks(4)) { svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(t)).attr('y2', y(t)).style('stroke', 'var(--cds-chart-grid)'); svg.append('text').attr('x', m.l - 6).attr('y', y(t) + 4).attr('text-anchor', 'end').text(t + '%'); }
    for (const b of D) {
      svg.append('text').attr('x', mid(b)).attr('y', H - 28).attr('text-anchor', 'middle').text(b.a === 0 ? '<50%' : b.lab + (b.a === 60 ? '' : wide ? ` to ${b.b}%` : '%')); svg.append('text').attr('x', mid(b)).attr('y', H - 10).attr('text-anchor', 'middle').text(num(b.n)); if (b.n < 10) continue;
      svg.append('line').attr('x1', mid(b)).attr('x2', mid(b)).attr('y1', y(b.l)).attr('y2', y(b.h)).style('stroke', 'var(--c0)').attr('opacity', 0.4).attr('stroke-width', 3);
      svg.append('line').attr('x1', mid(b) - 13).attr('x2', mid(b) + 13).attr('y1', y(b.need)).attr('y2', y(b.need)).style('stroke', 'var(--color-fg)').attr('stroke-width', 2);
      svg.append('circle').attr('cx', mid(b)).attr('cy', y(b.rate)).attr('r', 5.5).style('fill', 'var(--c0)').style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
      svg.append('text').attr('class', 'b').attr('x', mid(b)).attr('y', y(b.h) - 6).attr('text-anchor', 'middle').text(b.rate.toFixed(0) + '%');
      svg.append('rect').attr('x', x(b.lab)).attr('width', x.bandwidth()).attr('height', H).attr('fill', 'transparent').on('pointerenter pointerdown', () => placeTip(tip, w, mid(b), `We said ${b.a ? b.a + (b.a === 60 ? '% or more' : ` to ${b.b}%`) : 'under 50%'}\nWon ${b.k} of ${b.n}, ${p1(b.rate)}\nNeeded ${p1(b.need)}\n${cash(b.roi)} per $100`, y.range()[0] - 100)).on('pointerleave', () => tip.attr('hidden', true));
    }
  });
});
dash.draw('pastkindplot', el => {
  if (!past()) return; const D = Object.entries(KD).map(([k, v]) => { const d = pastRows(k); return {k, v, a: tallyUp(d.filter(r => r.season === 2025)), b: tallyUp(d.filter(r => r.season === 2026)), t: tallyUp(d)}; }).filter(x => x.t.n >= 5);
  if (!D.length) return void (el.textContent = 'Too few picks with these filters.'); const R = 74, m = {t: 24, l: 10, r: 10}, H = m.t + D.length * R;
  drawBox(el, H, 'Return per $100 for each pocket in 2025 and 2026, with the likely range.', (svg, w, tip) => {
    const x = d3.scaleLinear([-60, 100], [m.l, w - m.r]).clamp(true);
    for (const t of w < 500 ? [-50, 0, 50, 100] : [-50, -25, 0, 25, 50, 75, 100]) { svg.append('line').attr('x1', x(t)).attr('x2', x(t)).attr('y1', m.t - 4).attr('y2', H).style('stroke', t ? 'var(--cds-chart-grid)' : 'var(--color-fg-muted)'); svg.append('text').attr('x', x(t)).attr('y', 14).attr('text-anchor', t === 100 ? 'end' : 'middle').text(cash(t)); }
    D.forEach((q, i) => {
      const y0 = m.t + i * R; const lab = svg.append('text').attr('class', 'b').attr('x', m.l).attr('y', y0 + 15).style('paint-order', 'stroke').style('stroke', 'var(--color-panel)').attr('stroke-width', 4).text(q.v.name); lab.append('tspan').style('font-weight', 400).text(` (${q.v.side === 'o' ? 'over' : 'under'}s)`);
      [[2025, q.a], [2026, q.b]].forEach(([s, t], j) => { const y = y0 + 31 + j * 18; if (!t.n) return; const thin = t.n < 20;
        svg.append('line').attr('x1', x(t.lo)).attr('x2', x(t.hi)).attr('y1', y).attr('y2', y).style('stroke', `var(${SC[s]})`).attr('stroke-width', 3).attr('opacity', thin ? 0.15 : 0.35); svg.append('circle').attr('cx', x(t.roi)).attr('cy', y).attr('r', 5).style('fill', `var(${SC[s]})`).style('stroke', 'var(--color-panel)').attr('stroke-width', 2).attr('opacity', thin ? 0.5 : 1); });
      svg.append('rect').attr('y', y0).attr('width', w).attr('height', R).attr('fill', 'transparent').style('cursor', 'pointer').on('pointerenter pointerdown', () => placeTip(tip, w, w / 2, `Both: ${q.t.k} of ${q.t.n}, ${cash(q.t.roi)}\n` + [[2025, q.a], [2026, q.b]].map(([s, t]) => t.n ? `${s}: ${t.k} of ${t.n}, ${cash(t.roi)} (${span(t)})` : `${s}: none`).join('\n'), Math.min(H - 80, y0 + 18))).on('pointerleave', () => tip.attr('hidden', true));
    });
  });
});
const KSHORT = r => r.pk.map(k => KD[k].name).join('; ') || 'No pocket';
const SPR = [[-99, -6.4, 'Underdog by 6.5 or more'], [-6.4, -0.1, 'Underdog by less than 6.5'], [-0.1, 0.1, 'Even spread'], [0.1, 6.4, 'Favored by less than 6.5'], [6.4, 99, 'Favored by 6.5 or more']];
const PB = {week: r => `${r.season} week ${r.week}`, team: r => r.team, opp: r => 'vs ' + r.opp, player: r => r.name, stat: r => NAME[r.stat], pos: r => r.pos || 'Other', side: r => r.side === 'o' ? 'Overs' : 'Unders', price: r => pays(r) < 1.7 ? 'Favorite, −143 or shorter' : pays(r) < 2 ? '−142 to −101' : 'Even money or better', spread: r => SPR.find(q => r.spread >= q[0] && r.spread < q[1])?.[2] ?? 'No spread'};
dash.draw('pastsplit', el => {
  const d = pastRows(); el.replaceChildren(); if (!d) return; const g = [...d3.group(d, PB[PK.by])].map(([k, q]) => ({k, t: tallyUp(q), w: q[0].season * 100 + q[0].week, o: q[0].spread})).filter(x => x.t.n >= (PK.by === 'player' ? 5 : 1) || (PK.by === 'player' && PK.find && x.t.n));
  g.sort(PK.by === 'week' ? (a, b) => b.w - a.w : PK.by === 'spread' ? (a, b) => b.o - a.o : (a, b) => b.t.n - a.t.n);
  for (const x of g.slice(0, 100)) { const tr = d3.select(el).append('tr'); tr.append('td').attr('class', 'l').text(x.k); two(tr.append('td'), p1(x.t.rate), `${num(x.t.k)} of ${num(x.t.n)}`); tr.append('td').text(p1(x.t.need)); two(tr.append('td'), cash(x.t.roi), x.t.n < 30 ? 'few picks' : span(x.t)); }
  if (!g.length) d3.select(el).append('tr').append('td').attr('class', 'l').attr('colspan', 4).text('No group has enough picks.');
});
dash.draw('pastlist', el => {
  const d = pastRows(); el.replaceChildren(); if (!d) return; d.sort((a, b) => b.season - a.season || b.week - a.week || (b.u ?? 0) - (a.u ?? 0));
  for (const r of d.slice(0, PK.show)) {
    const tr = d3.select(el).append('tr'), td = tr.append('td').attr('class', 'l'); if (r.id === null) td.append('b').text(r.name); else td.append('button').attr('type', 'button').attr('class', 'pp-link').text(r.name).on('click', () => choose(r.id, true, r.stat)); td.append('small').text(`${r.team} vs ${r.opp}`); td.append('small').text(`${r.season} week ${r.week}`);
    const c = tr.append('td').attr('class', 'l'); c.append('b').text(`${r.side === 'o' ? 'Over' : 'Under'} ${one(r.line)}`); c.append('small').text(`${NAME[r.stat]}, ${price(pays(r))}`); 
    two(tr.append('td'), String(r.act), r.act === r.line ? 'Even' : won(r) ? '✓ Won' : '✗ Lost'); tr.append('td').text(r.u === null ? '—' : p1(r.side === 'o' ? 100 - r.u : r.u)); tr.append('td').attr('class', 'l pp-kind').text(r.pk.length ? KSHORT(r) : '—');
  }
});
dash.draw('pastmore', el => { const d = pastRows(); el.replaceChildren(); if (!d) return; el.append(`Showing ${num(Math.min(PK.show, d.length))} of ${num(d.length)}, newest first. `); if (d.length > PK.show) d3.select(el).append('button').attr('type', 'button').attr('class', 'pp-link').text('Show 100 more').on('click', () => { PK.show += 100; dash.draw('pastlist'); dash.draw('pastmore'); }); });
const drawPast = () => ['pastsum', 'pastline', 'pastsplit', 'pastlist', 'pastmore', 'curvenote', 'pastcurve', 'pastkindplot'].forEach(n => dash.draw(n));
document.querySelectorAll('[data-pk]').forEach(e => e.addEventListener(e.type === 'search' ? 'input' : 'change', () => { PK[e.dataset.pk] = e.value; PK.show = 50; if (e.dataset.pk === 'by') dash.draw('pastsplit'); else drawPast(); }));
document.querySelector('#pp-pkclear')?.addEventListener('click', () => { Object.assign(PK, {kind: 'core', season: '', week: '', stat: '', side: '', team: '', opp: '', find: '', pos: '', res: '', show: 50}); document.querySelectorAll('[data-pk]').forEach(e => { e.value = PK[e.dataset.pk]; }); drawPast(); });
dash.draw('livelog', el => {
  const d = weekPicks(); if (!d) return void (el.textContent = ''); const g = d.filter(r => !r.pass && r.line !== null && r.pk.some(k => CORE.includes(k))), z = g.filter(r => r.act !== null), t = tallyUp(z.map(r => ({...r, team: r.team, opp: r.opp})));
  el.textContent = !g.length ? 'No picks have been saved with a price yet.' : !z.length ? `0 of 0 so far. ${g.length} picks are saved with a price for week ${g[0].week}, and none of those games has been graded yet.` : `${rec3(t)}, ${cash(t.roi)} per $100. ${g.length - z.length} saved picks are still waiting on results.`;
});

// ---- this week's picks
const kindRec = k => { const d = past(); return d ? tallyUp(d.filter(r => r.pk.includes(k)).map(r => ({...r, side: KD[k].side}))) : null; };
const gameRow = r => games()?.find(g => g.id === r.id && g.stat === r.stat && g.season === r.season && g.week === r.week);
const clears = r => r.u === null || r.line === null ? null : (r.side === 'o' ? 100 - r.u : r.u) - 100 / pays(r);
function pickCard(root, list, lead) {
  const r0 = list[0], c = root.append('div').attr('class', 'pp-pcard'), h = c.append('div').attr('class', 'pp-pname');
  h.append('button').attr('type', 'button').attr('class', 'pp-link').text(r0.name).on('click', () => choose(r0.id, true, r0.stat)); h.append('small').text(`${r0.pos}, ${r0.team} ${r0.home ? 'vs' : 'at'} ${r0.opp}`);
  for (const r of list) {
    const row = c.append('div').attr('class', 'pp-prop'), top = row.append('div').attr('class', 'pp-ptop'), g = gameRow(r), v = clears(r), l = top.append('div'), q = top.append('div').attr('class', 'r'); l.append('b').text(NAME[r.stat]);
    if (g) l.append('small').text(`We expect ${one(g.exp)}${g.med === null ? '' : `, normal ${one(g.med)}`}`);
    q.append('b').text(r.line === null ? (r.side === 'o' ? 'Over' : 'Under') : `${r.side === 'o' ? 'Over' : 'Under'} ${one(r.line)}`); q.append('small').text(r.line === null ? 'No line yet' : `${price(pays(r))} at FanDuel`);
    if (r.line !== null) row.append('small').text(r.u === null ? 'We don’t have our own chance for this one.' : `We give it ${p1(r.side === 'o' ? 100 - r.u : r.u)}, and the price needs ${p1(100 / pays(r))}.`);
    if (v !== null && v <= -2) row.append('small').attr('class', 'pp-flag').text('The price asks for more than we give it.');
    if (!lead) row.append('small').text(r.pk.filter(k => CORE.includes(k)).map(k => ({cu: 'We give the under 56% or more.', fr: 'He just became a bigger first read.'})[k]).join(' '));
    if (g) { const de = row.append('details'); de.append('summary').text('Why ' + one(g.exp) + '?'); whyList(de.append('div').attr('class', 'pp-whys'), g); }
  }
}
const ST = ['c', 're', 'ru', 'p'], byMan = l => [...d3.group(l, r => r.name + r.team).values()].map(g => g.sort((a, b) => ST.indexOf(a.stat) - ST.indexOf(b.stat)));
dash.draw('pickhead', el => { const d = weekPicks(); el.textContent = d?.length ? `Week ${d[0].week} picks` : 'This week’s picks'; });
const kindLine = (box, k) => { const t = kindRec(k); if (!t) return; const p = box.append('p'); p.append('b').text(KD[k].name + '. '); p.append('span').text(`${KD[k].why ? KD[k].why + ' ' : ''}Past picks won ${rec3(t)}, ${cash(t.roi)} per $100, likely ${span(t)}.`); };
dash.draw('picklist', el => {
  const d = weekPicks(); el.replaceChildren(); if (!d || !past() || !games()) return; const root = d3.select(el).attr('class', 'pp-in0'), live = d.filter(r => !r.pass && r.act === null);
  const sec = (t, sub) => { const s = root.append('section').attr('class', 'pp-tier'); s.append('h3').attr('class', 'pp-fh').text(t); if (sub) s.append('p').text(sub); return s; }, grid = s => s.append('div').attr('class', 'pp-props');
  const lb = live.filter(r => r.pk.includes('lb')); if (lb.length) { const s = sec('Held up in two tests'); kindLine(s, 'lb'); const g = grid(s); byMan(lb).forEach(m => pickCard(g, m, true)); }
  const rest = live.filter(r => !r.pk.includes('lb') && r.pk.some(k => k === 'cu' || k === 'fr')), pr = rest.filter(r => r.line !== null), wait = rest.filter(r => r.line === null);
  const s = sec('Promising, not proven', 'We found these on the same lines we scored them on, so expect them to do worse from here.'); kindLine(s, 'cu'); kindLine(s, 'fr');
  if (pr.length) { const g = grid(s); byMan(pr).sort((a, b) => d3.max(b, x => clears(x) ?? -9) - d3.max(a, x => clears(x) ?? -9)).forEach(m => pickCard(g, m)); }
  if (wait.length) { const M = byMan(wait), de = s.append('details'); de.append('summary').text(`${M.length} more players waiting for a line`); const tb = de.append('div').attr('class', 'pp-scroll').append('table').attr('class', 'pp-board'), hr = tb.append('thead').append('tr'); [['Player', 'l'], ['Pick', 'l'], ['We expect', '']].forEach(([t, c]) => hr.append('th').attr('class', c || null).text(t)); const b = tb.append('tbody');
    M.forEach(m => { const tr = b.append('tr'), r = m[0], td = tr.append('td').attr('class', 'l'); td.append('button').attr('type', 'button').attr('class', 'pp-link').text(r.name).on('click', () => choose(r.id, true, r.stat)); td.append('small').text(`${r.pos}, ${r.team} ${r.home ? 'vs' : 'at'} ${r.opp}`); const c = tr.append('td').attr('class', 'l'), e = tr.append('td'); m.forEach(q => { c.append('div').text('Under, ' + NAME[q.stat].toLowerCase()); const g = gameRow(q); e.append('div').text(g ? one(g.exp) : '—'); }); }); }
  const ps = d.filter(r => r.pass); if (ps.length) { const de = root.append('details'); de.append('summary').text(`${ps.length} passes, where two pockets disagree`); de.append('p').attr('class', 'pp-small').text(ps.map(r => `${r.name} (${r.team}) ${NAME[r.stat].toLowerCase()}`).join(', ') + '.'); }
});

// ---- pages: one shown at a time, drawn when opened
const drawIn = el => new Set([...el.querySelectorAll('[data-draw]')].map(e => e.dataset.draw)).forEach(n => dash.draw(n));
function openTab(k) {
  const now = document.querySelector('#page-' + k); if (!now || !now.hidden) return;
  document.querySelectorAll('.pp-page').forEach(p => { p.hidden = p !== now; }); document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === k));
  try { localStorage.setItem('pp-tab', k); } catch {} drawIn(now);
}
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => openTab(b.dataset.tab)));
document.querySelectorAll('.pp details').forEach(d => d.addEventListener('toggle', () => { if (d.open && d.querySelector('[data-draw]')) drawIn(d); }));


}
