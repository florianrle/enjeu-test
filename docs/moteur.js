/* Enjeu · moteur.js : fonctions pures (aucun écran). Testées par test_moteur.js. */
'use strict';
const MOTEUR = (() => {
  const BOITES = [1, 3, 7, 16, 35], MAX_JOUR = 8, CARTES_CH = 6;
  const p2 = n => String(n).padStart(2, '0');
  const jour = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const plus = (j, n) => { const [a, m, d] = j.split('-').map(Number); return jour(new Date(a, m - 1, d + n, 12)); };
  const lundi = j => { const [a, m, d] = j.split('-').map(Number), x = new Date(a, m - 1, d, 12); return plus(j, -((x.getDay() + 6) % 7)); };
  /* lu : carte vue ('sujet.chapitre.carte') ; chap : chapitre terminé ('sujet.chapitre', 'sujet.f' = fin du sujet) ; pos : dernière carte */
  const vide = () => ({ v: 1, reset: 0, lu: {}, chap: {}, pos: {}, ex: {}, jours: {}, coeurs: {}, reg: { obj: 10, son: true, t: 0 }, accueil: 0 });

  /* ---- révision espacée : raté = demain ; réussi = boîte suivante (1, 3, 7, 16, 35 jours) ---- */
  function note(x, ok, t = Date.now()) {
    const b = ok ? Math.min((x ? x.b : 0) + 1, BOITES.length - 1) : 0;
    return { b, d: plus(jour(t), BOITES[b]), t, r: ok ? 1 : 0, f: (x ? x.f || 0 : 0) + (ok ? 0 : 1) };
  }
  /* un chapitre n'est « lu » que si ses six cartes ont été vues : c'est LA règle, on n'interroge jamais sur le reste */
  const chapLu = (S, C, id, c) => { const s = C.sujets[id]; return !!s && !!s.chapitres[c] && s.chapitres[c].cartes.every((_, i) => S.lu[`${id}.${c}.${i}`]); };
  function finChap(S, C, id, c, t = Date.now()) {
    if (!chapLu(S, C, id, c)) return false;
    S.chap[`${id}.${c}`] = S.chap[`${id}.${c}`] || t;
    C.sujets[id].chapitres[c].rappel.forEach((_, j) => { const k = `${id}.${c}.${j}`; if (!S.ex[k]) S.ex[k] = { b: 0, d: plus(jour(t), 1), t, r: 1, f: 0 }; });
    return true;
  }
  const rappel = (C, k) => { const [id, c, j] = k.split('.'), s = C.sujets[id], ch = s && s.chapitres[c]; return ch && ch.rappel[j]; };
  /* les rappels du jour : seulement du lu, 8 au plus par jour, groupés par sujet (le plus en retard d'abord) */
  function dus(S, C, auj = jour()) {
    const reste = Math.max(0, MAX_JOUR - ((S.jours[auj] || {}).r || 0)), g = {};
    for (const k of Object.keys(S.ex)) { const [id, c] = k.split('.'); if (S.ex[k].d <= auj && S.chap[`${id}.${c}`] && chapLu(S, C, id, c) && rappel(C, k)) (g[id] = g[id] || []).push(k); }
    const o = [];
    const prem = l => l.map(k => S.ex[k].d).sort()[0];
    for (const id of Object.keys(g).sort((a, b) => prem(g[a]) < prem(g[b]) ? -1 : prem(g[a]) > prem(g[b]) ? 1 : a < b ? -1 : 1)) o.push(...g[id].sort());
    return o.slice(0, reste);
  }

  /* ---- où reprendre un sujet ---- */
  function reprise(S, C, id) {
    const s = C.sujets[id], p = S.pos[id]; if (!s || !p) return { c: 0, i: 0 };
    if (p.c === 'fin') return { c: 'fin', i: 0 };
    if (p.c === 'q') return { c: 'q', i: 0 };
    if (p.i >= CARTES_CH) return p.c < s.chapitres.length - 1 ? { c: p.c + 1, i: 0 } : { c: 'fin', i: 0 };
    return { c: Math.max(0, Math.min(s.chapitres.length - 1, p.c | 0)), i: Math.max(0, p.i | 0) };
  }
  const nLu = (S, id, c) => { let n = 0; for (let i = 0; i < CARTES_CH; i++) if (S.lu[`${id}.${c}.${i}`]) n++; return n; };
  const fini = (S, C, id) => !!C.sujets[id] && [0, 1, 2, 3].every(c => S.chap[`${id}.${c}`]);

  /* ---- série : un jour manqué par semaine (lundi à dimanche) ne casse rien ---- */
  const actif = x => !!x && (x.n > 0 || x.s >= 60);
  function serie(jours, auj) {
    const debut = Object.keys(jours).filter(j => actif(jours[j])).sort()[0];
    if (!debut) return { n: 0, pauses: [] };
    let n = actif(jours[auj]) ? 1 : 0, j = plus(auj, -1), attente = [];
    const pauses = [], prises = new Set();
    while (j >= debut) {
      if (actif(jours[j])) { n++; pauses.push(...attente); attente = []; }
      else { const s = lundi(j); if (prises.has(s)) break; prises.add(s); attente.push(j); }
      j = plus(j, -1);
    }
    return { n, pauses };
  }

  /* ---- fusion de deux appareils : jamais d'écrasement ---- */
  function fusion(a, b) {
    a = { ...vide(), ...a }; b = { ...vide(), ...b };
    const R = Math.max(a.reset || 0, b.reset || 0), bon = x => x && (x.t || 0) > R, o = vide();
    const union = (k, f) => { for (const s of [a[k] || {}, b[k] || {}]) for (const c of Object.keys(s)) if (bon(s[c])) o[k][c] = o[k][c] ? f(o[k][c], s[c]) : { ...s[c] }; };
    const recent = (x, y) => (y.t > x.t || (y.t === x.t && JSON.stringify(y) > JSON.stringify(x))) ? { ...y } : x;
    union('ex', recent); union('coeurs', recent); union('pos', recent);
    const mx = (x, y, k) => Math.max(x[k] || 0, y[k] || 0);
    union('jours', (x, y) => ({ s: mx(x, y, 's'), n: mx(x, y, 'n'), r: mx(x, y, 'r'), t: mx(x, y, 't') }));
    for (const k of ['lu', 'chap']) for (const s of [a[k] || {}, b[k] || {}]) for (const c of Object.keys(s)) if (s[c] > R) o[k][c] = Math.max(o[k][c] || 0, s[c]);
    o.reg = recent({ ...a.reg }, b.reg || { t: 0 });
    o.reset = R; o.accueil = Math.max(...[a.accueil || 0, b.accueil || 0].map(t => t > R ? t : 0));
    return o;
  }
  /* les mots à définir : où ils sont dans un texte (sans accent ni casse, début de mot, pluriel accepté), sans recouvrement */
  function mots(texte, liste) {
    const n = t => t.toLowerCase().replace(/[  \s]/g, ' ').replace(/’/g, "'"), T = n(texte), o = [];
    liste.forEach((m, k) => {
      const w = n(m.m).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), r = new RegExp(`(^|[^\\p{L}\\p{N}])(${w}(?:s|x)?)(?![\\p{L}\\p{N}])`, 'u').exec(T);
      if (r) { const a = r.index + r[1].length, z = a + r[2].length; if (!o.some(x => a < x.z && z > x.a)) o.push({ a, z, k }); }
    });
    return o.sort((x, y) => x.a - y.a);
  }
  return { BOITES, MAX_JOUR, CARTES_CH, jour, plus, lundi, vide, note, chapLu, finChap, rappel, dus, reprise, nLu, fini, serie, actif, fusion, mots };
})();
if (typeof module !== 'undefined') module.exports = MOTEUR;
