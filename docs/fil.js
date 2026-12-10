/* Enjeu · fil.js : les cartes d'un sujet (visuels, lecture, fin de chapitre, fin de sujet, rappels, questions). */
'use strict';

/* dans les titres, « bloque-t-il » ne se coupe pas */
const titre = q => gras(q).replace(/(\S)-(?=(t-)?(il|elle|on|ce|ils|elles|tu|vous|je|le|la|les)(?![\p{L}]))/gu, '$1\u2011').replace(/\u2011t-/g, '\u2011t\u2011');

/* ================= VISUELS ================= */
const nbCourt = v => (+v).toLocaleString('fr-FR', { maximumFractionDigits: Math.abs(v) >= 100 ? 0 : 1 });
/* un cadre assez large pour se repérer (28 degrés au moins), resserré autour du lieu, avec le nom des pays autour */
function carteLieu(v) {
  const tient = k => { const [x, y] = laea(v.lon, v.lat, CARTES.cadres[k].c); return CARTES.cadres[k].c[2] >= 28 && x > 180 && x < 820 && y > 150 && y < 650; };
  const cadre = Object.keys(CARTES.cadres).filter(tient).sort((a, b) => CARTES.cadres[a].c[2] - CARTES.cadres[b].c[2])[0] || 'monde';
  const [x, y] = proj(cadre, v.lon, v.lat), M0 = cadre === 'monde', B = M0 ? VUE_MONDE : [0, 0, 1000, 800];
  const w = B[2] * (M0 ? .4 : .8), h = w * .8, X = Math.min(Math.max(x - w / 2, B[0]), B[0] + B[2] - w), Y = Math.min(Math.max(y - h / 2, B[1]), B[1] + B[3] - h), r = w / 52, f = w / 24, pris = [[x - 3 * r, y - 3 * r, x + 3 * r, y + 3 * r]];
  const noms = Object.entries(CARTES.etiq || {}).filter(([, e]) => sansAccent(e[0]) !== sansAccent(v.n) && (M0 || Math.hypot(e[1] - CARTES.cadres[cadre].c[0], e[2] - CARTES.cadres[cadre].c[1]) < 80)).map(([, e]) => [e[0], ...proj(cadre, e[1], e[2]), e[3]]).sort((p, q) => p[3] - q[3]).filter(([n, a, b]) => {
    const l = n.length * f * .29, o = [a - l, b - f * .6, a + l, b + f * .6];
    if (o[0] < X + 4 * r || o[2] > X + w - 4 * r || o[1] < Y + h * .14 || o[3] > Y + h * .76 || pris.some(p => o[0] < p[2] + f * .3 && o[2] > p[0] - f * .3 && o[1] < p[3] && o[3] > p[1])) return false;
    pris.push(o); return true;
  }).slice(0, 7);
  return carteSvg(cadre, { vb: [X, Y, w, h].map(n => +n.toFixed(1)), plus: noms.map(([n, a, b]) => `<text x="${a.toFixed(1)}" y="${(b + f * .3).toFixed(1)}" font-size="${f.toFixed(1)}">${esc(n)}</text>`).join('') + `<circle class="pulse" cx="${x}" cy="${y}" r="${r * 2.4}"/><circle class="pin" cx="${x}" cy="${y}" r="${r}"/>` })
    .replace('xMidYMid meet', 'xMidYMid slice') + `<b class="lieu">${esc(v.n)}</b>`;
}
function visuel(v, id) {
  const k = v && v.k;
  if (k === 'chaine') return `<ol class="v-chaine">${v.l.map((x, i) => `<li style="--i:${i}"><i></i><span>${gras(x)}</span></li>`).join('')}</ol>`;
  if (k === 'face') return `<div class="v-face"><div class="a"><b>${esc(v.a[0])}</b><span>${gras(v.a[1])}</span></div><div class="b"><b>${esc(v.b[0])}</b><span>${gras(v.b[1])}</span></div></div>`;
  if (k === 'barres') { const m = Math.max(...v.d.map(x => x[1])) || 1; return `<div class="v-barres"><p>${esc(v.t)}${v.an ? ` <small>${esc(v.an)}</small>` : ''}</p>${v.d.map(([n, x]) => `<div class="${x === m ? 'max' : ''}"><span>${esc(n)}</span><b>${nbCourt(x)} <small>${esc(v.u)}</small></b><i style="--w:${x / m}"></i></div>`).join('')}</div>`; }
  if (k === 'gros') return `<div class="v-gros" style="--n:${Math.max(4, String(v.v).length)}"><b>${esc(v.v)}</b><span>${gras(v.l)}</span></div>`;
  if (k === 'frise') return `<ol class="v-frise">${v.d.map((x, i) => `<li style="--i:${i}"><b>${esc(x[0])}</b><i></i><span>${gras(x[1])}</span></li>`).join('')}</ol>`;
  if (k === 'carte' && CARTES) return `<div class="v-carte">${carteLieu(v)}</div>`;
  return `<div class="v-photo">${fondPhoto(id)}</div>`;
}

/* ================= TEXTE AVEC MOTS DÉFINIS ================= */
function avecMots(html, s) {
  const d = document.createElement('div'); d.innerHTML = html; const faits = new Set();
  const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT), t = []; while (w.nextNode()) t.push(w.currentNode);
  for (const n of t) {
    const l = M.mots(n.data, s.mots || []).filter(x => !faits.has(x.k)); if (!l.length) continue;
    const f = document.createDocumentFragment(); let p = 0;
    for (const x of l) { faits.add(x.k); f.append(n.data.slice(p, x.a)); const b = document.createElement('span'); b.className = 'mot'; b.setAttribute('role', 'button'); b.tabIndex = 0; b.dataset.m = x.k; b.textContent = n.data.slice(x.a, x.z); f.append(b); p = x.z; }
    f.append(n.data.slice(p)); n.replaceWith(f);
  }
  return d.innerHTML;
}
const definit = (s, k) => { const m = s.mots[k]; if (m) { Son('tic'); feuille({ titre: m.m[0].toUpperCase() + m.m.slice(1), texte: m.d, annuler: 'Fermer' }); } };

/* ================= CŒURS ================= */
const garde1 = cle => { const x = S.coeurs[cle]; return !!x && !x.off; };
function coeur(cle) { const on = garde1(cle); S.coeurs[cle] = on ? { t: Date.now(), off: 1 } : { t: Date.now() }; garde(); return !on; }
function carteDe(cle) { const [id, c, i] = cle.split('.'), s = suj(id); if (!s) return null; const x = c === 'q' ? mesQ(id).find(y => y.id === i) : ((s.chapitres[c] || {}).cartes || [])[i]; return x && { id, c: c === 'q' ? c : +c, i: c === 'q' ? i : +i, x, s }; }

/* ================= LE FIL D'UN SUJET ================= */
const NOMF = (s, c) => c === 'fin' ? 'Dans une discussion' : c === 'q' ? 'Mes questions' : s.chapitres[c].nom;
function ouvreSujet(id, but) {
  const s = suj(id); if (!s) return;
  const d = plein('lecteur', s.nom), o = but || M.reprise(S, C, id); let c = o.c, i = 0, obs = null, cartes = [];
  if (c === 'q' && !mesQ(id).length) { c = 0; o.i = 0; }
  d.innerHTML = `<header class="l-tete"><div class="segs"></div><div class="l-ligne"><button class="l-nom" aria-label="Chapitres"><span><b></b><small></small></span>${ic('bas', 17)}</button><button class="rond l-x" aria-label="Fermer le sujet">${ic('x', 20)}</button></div></header><div class="defile" tabindex="0"></div>`;
  const box = $('.defile', d), segs = $('.segs', d);
  $('.l-x', d).onclick = d.ferme; $('.l-nom', d).onclick = () => menu();
  const note = () => { if (c !== 'q') S.pos[id] = { c, i, t: Date.now() }; garde(); };
  const va = (nc, ni = 0, doux) => {
    c = nc; i = ni; if (obs) obs.disconnect(); box.innerHTML = ''; box.scrollTop = 0;
    cartes = c === 'fin' ? cartesFin(s, d) : c === 'q' ? mesQ(id).map(x => carte(s, 'q', x.id, x)) : [...s.chapitres[c].cartes.map((x, n) => carte(s, c, n, x)), finChapitre(s, c, d)];
    cartes.forEach((k, n) => { k._n = n; box.append(k); });
    if (c === 'q') { const p = el(`<section class="cf cf-fin"><div class="fin-in"><h2>Une autre question ?</h2></div></section>`); $('.fin-in', p).append(formQuestion(id, d)); const b = el('<button class="btn gris">Revenir aux chapitres</button>'); b.onclick = () => menu(); $('.fin-in', p).append(b); p._n = cartes.length; cartes.push(p); box.append(p); }
    $('.l-nom b', d).textContent = s.nom; $('.l-nom small', d).textContent = typeof c === 'number' ? `${c + 1}/${s.chapitres.length} · ${NOMF(s, c)}` : NOMF(s, c);
    segs.innerHTML = cartes.map(() => '<i></i>').join('');
    cartes.forEach(ajuste);
    i = Math.min(i, cartes.length - 1); box.scrollTop = cartes[i].offsetTop;
    obs = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) vue(x.target); }), { root: box, threshold: .6 });
    cartes.forEach(k => obs.observe(k)); vue(cartes[i]);
    if (doux && !calme()) box.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' });
  };
  const vue = k => {
    if (!k.isConnected) return; i = k._n; $$('.cf.la', box).forEach(x => x !== k && x.classList.remove('la')); k.classList.add('la');
    $$('i', segs).forEach((x, n) => x.className = n < i ? 'fait' : n === i ? 'ici' : '');
    segs.setAttribute('aria-label', `Carte ${i + 1} sur ${cartes.length}`);
    if (typeof c === 'number' && k._cle && !S.lu[k._cle]) { S.lu[k._cle] = Date.now(); const a = auj(); a.n++; a.t = Date.now(); }
    if (typeof c === 'number' && k.classList.contains('cf-fin') && !S.chap[`${id}.${c}`] && M.finChap(S, C, id, c)) Son('fin');
    if (c === 'fin' && i === cartes.length - 1) S.chap[id + '.f'] = S.chap[id + '.f'] || Date.now();
    note(); indice(k);
  };
  let pose = 0;
  const indice = k => { const n = +localStorage.getItem('enjeu.indice') || 0; $$('.indice', d).forEach(x => x.parentElement !== k && x.remove()); if (n >= 2 || c !== 0 || i !== 0 || pose) return; pose = 1; localStorage.setItem('enjeu.indice', n + 1); k.append(el(`<p class="indice">${ic('haut', 18)}<span>Glisse vers le haut</span></p>`)); };
  const menu = () => {
    const q = mesQ(id), l = el(`<div class="chaps">${s.chapitres.map((x, n) => { const v = M.nLu(S, id, n); return `<button class="ligne" data-c="${n}"><i class="rondel ${v >= 6 ? 'fait' : ''}">${v >= 6 ? ic('ok', 17) : n + 1}</i><span><b>${esc(x.nom)}</b><small>${v >= 6 ? 'Lu' : v ? pluriel(v, 'carte') + ' sur 6' : '6 cartes'}</small></span></button>`; }).join('')}<button class="ligne" data-c="fin"><i class="rondel ${S.chap[id + '.f'] ? 'fait' : ''}">${ic('moi', 17)}</i><span><b>Dans une discussion</b><small>Répliques, débat, à surveiller, sources</small></span></button>${q.length ? `<button class="ligne" data-c="q"><i class="rondel">${q.length}</i><span><b>Mes questions</b><small>Tes cartes à toi</small></span></button>` : ''}</div>`);
    const co = el('<div></div>'); co.append(l, formQuestion(id, d));
    feuille({ titre: s.nom, texte: `À jour au ${dateFr(s.maj)}`, corps: co, annuler: 'Fermer', ouvre: (f, ferme) => l.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; ferme(null); const x = b.dataset.c; va(isNaN(x) ? x : +x, 0, 1); box.focus({ preventScroll: true }); } });
  };
  d._va = va; d._etat = () => ({ id, c, i });
  box.addEventListener('click', e => {
    const m = e.target.closest('.mot'); if (m) return definit(s, +m.dataset.m);
    const cr = e.target.closest('.creuser'); if (cr) return creuse(cr.closest('.cf'), box);
    const h = e.target.closest('.cf-coeur'); if (h) { const on = coeur(h.dataset.cle); h.classList.toggle('on', on); h.setAttribute('aria-pressed', on); Son('tic'); if (on) toast('Gardé dans Moi'); }
  });
  d.addEventListener('keydown', e => {
    if (e.target.matches('input,textarea')) return;
    if (e.key === 'Enter' && e.target.matches('.mot')) return definit(s, +e.target.dataset.m);
    const n = { ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1 }[e.key]; if (!n || $('.fond-f')) return;
    e.preventDefault(); const k = cartes[i + n]; if (k) box.scrollTo({ top: k.offsetTop, behavior: calme() ? 'auto' : 'smooth' });
  });
  let larg = innerWidth, haut = innerHeight; const redim = () => { if (!d.isConnected) return removeEventListener('resize', redim); if (innerWidth === larg && innerHeight === haut) return; larg = innerWidth; haut = innerHeight; cartes.forEach(ajuste); box.scrollTop = cartes[i].offsetTop; }; addEventListener('resize', redim);
  va(c, o.i); box.focus({ preventScroll: true }); return d;
}
function carte(s, c, n, x) {
  const id = s.id, cle = `${id}.${c}.${n}`, ph = (x.v || {}).k === 'photo' || !x.v;
  const k = el(`<section class="cf ${ph ? 'cf-ph' : ''}" aria-label="${esc(x.q)}">${ph ? fondPhoto(id) + '<div class="voile"></div>' : ''}<div class="cf-in"><div class="vis">${ph ? '' : visuel(x.v, id)}</div><h2>${titre(x.q)}</h2><p class="rep">${avecMots(gras(x.r), s)}</p><div class="plus" hidden><div><p>${avecMots(gras(x.plus), s)}</p></div></div><div class="cf-act"><button class="creuser" aria-expanded="false"><span>Creuser</span>${ic('bas', 18)}</button><button class="cf-coeur ${garde1(cle) ? 'on' : ''}" data-cle="${cle}" aria-label="Garder cette carte" aria-pressed="${garde1(cle)}">${ic('coeur', 25)}</button></div></div></section>`);
  k._cle = cle; return k;
}
/* le texte n'est jamais coupé : on réduit le visuel, puis un peu le texte (16 px au moins), puis on retire le visuel */
function ajuste(k) {
  const z = $('.cf-in', k); if (!z || k.classList.contains('ouverte')) return;
  const v = $('.vis', k), f = v && v.firstElementChild;
  k.style.height = box0(k) + 'px';
  for (let n = 0; n <= 5; n++) {
    k.dataset.t = n; k.style.removeProperty('height');
    const trop = z.scrollHeight > z.clientHeight + 1, vis = f && !f.matches('.v-carte') && (f.scrollHeight > v.clientHeight + 1 || f.scrollWidth > v.clientWidth + 1);
    const petit = f && n < 5 && v.clientHeight < 92;
    if (!trop && !vis && !petit) break;
  }
}
const box0 = k => k.parentElement.clientHeight;
function creuse(k, box) {
  const p = $('.plus', k), on = p.hidden, b = $('.creuser', k), h = $('.cf-in', k).offsetHeight;
  p.hidden = !on; k.classList.toggle('ouverte', on); k.style.setProperty('--h', h + 'px'); b.setAttribute('aria-expanded', on); $('span', b).textContent = on ? 'Replier' : 'Creuser'; Son('tic');
  if (on) requestAnimationFrame(() => { const bas = k.offsetTop + k.offsetHeight - box.clientHeight; box.scrollTo({ top: Math.min(bas, k.offsetTop + p.offsetTop - 130) < k.offsetTop ? k.offsetTop : Math.min(bas, k.offsetTop + p.offsetTop - 130), behavior: calme() ? 'auto' : 'smooth' }); });
  else box.scrollTop = k.offsetTop;
}
function finChapitre(s, c, d) {
  const der = c === s.chapitres.length - 1, ch = s.chapitres[c];
  const k = el(`<section class="cf cf-fin" aria-label="Fin du chapitre"><div class="fin-in"><p class="sur">${esc(ch.nom)}</p><h2>Ce que tu peux dire maintenant</h2><ul class="dire">${ch.dire.map(x => `<li>${gras(x)}</li>`).join('')}</ul><div class="deux-b"><button class="btn gris" data-a="suite"><span>${der ? 'La fin' : 'Chapitre suivant'}</span><small>${esc(der ? 'Dans une discussion' : s.chapitres[c + 1].nom)}</small></button><button class="btn gris" data-a="stop"><span>C'est bon pour ce soir</span></button></div><button class="lien" data-a="rappel">Est-ce que j'ai retenu ?</button></div></section>`);
  $('.fin-in', k).append(formQuestion(s.id, d, c));
  $('[data-a=suite]', k).onclick = () => d._va(der ? 'fin' : c + 1, 0, 1);
  $('[data-a=stop]', k).onclick = () => calmeEcran(d);
  $('[data-a=rappel]', k).onclick = () => { if (!M.chapLu(S, C, s.id, c)) return toast('Lis d\'abord les six cartes'); M.finChap(S, C, s.id, c); seance(ch.rappel.map((_, j) => `${s.id}.${c}.${j}`), true); };
  return k;
}
function cartesFin(s, d) {
  const rep = el(`<section class="cf cf-fin"><div class="fin-in"><h2>Dans une discussion</h2><div class="bulles">${s.repliques.map(x => `<p class="eux">${gras(x.dit)}</p><p class="toi">${gras(x.reponds)}</p>`).join('')}</div></div></section>`);
  const D = s.debat, camp = (x, n) => `<div class="${n}"><h3>${esc(x.nom)}</h3><ul>${x.args.map(y => `<li>${gras(y)}</li>`).join('')}</ul></div>`;
  const deb = el(`<section class="cf cf-fin"><div class="fin-in"><p class="sur">Le débat</p><h2>${gras(D.q)}</h2><div class="camps">${camp(D.a, 'a')}${camp(D.b, 'b')}</div></div></section>`);
  const liens = s.liens.filter(x => suj(x) && x !== s.id), src = s.sources.filter(x => /^https?:/.test(x.u));
  const fin = el(`<section class="cf cf-fin"><div class="fin-in"><h2>À surveiller</h2><ul class="suivre">${s.suivre.map(x => `<li>${gras(x)}</li>`).join('')}</ul>${liens.length ? `<h3>Pour continuer</h3><div>${liens.map(x => `<button class="ligne" data-l="${x}">${vignette(x)}<span><b>${esc(suj(x).nom)}</b><small>${esc(suj(x).accroche)}</small></span></button>`).join('')}</div>` : ''}<div class="ici-q"></div><details class="srcs"><summary>Sources${ic('bas', 17)}</summary><ul>${src.map(x => `<li><a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.t)}</a></li>`).join('')}</ul></details><p class="note">À jour au ${dateFr(s.maj)}. Textes écrits et vérifiés par une intelligence artificielle à partir de ces sources : une erreur reste possible.${CREDITS[s.id] ? ` Photo : ${esc(CREDITS[s.id].auteur)}, ${esc(CREDITS[s.id].licence)}.` : ''}</p><button class="btn gris" data-a="stop">C'est bon pour ce soir</button></div></section>`);
  $('.ici-q', fin).append(formQuestion(s.id, d)); $('[data-a=stop]', fin).onclick = () => calmeEcran(d);
  $$('[data-l]', fin).forEach(b => b.onclick = () => { ouvreSujet(b.dataset.l); setTimeout(() => d.remove(), 350); });
  return [rep, deb, fin];
}
function calmeEcran(lect) {
  garde(); const s = M.serie(S.jours, M.jour()), d = plein('calme', 'À demain');
  d.append(el(`<div><h2>À demain</h2><p>${duree(auj().s)} pour comprendre le monde aujourd'hui${s.n > 1 ? `, ${s.n} jours de suite` : ''}.<br>Tu peux poser ton téléphone.</p></div>`), el('<button class="lien">Revenir aux sujets</button>'));
  if (lect) setTimeout(() => lect.ferme(), 300); $('.lien', d).onclick = () => { d.ferme(); vaOnglet('sujets'); };
}

/* ================= RAPPELS ================= */
/* file de clés « sujet.chapitre.n ». immediat : juste après la lecture, ne change rien à la date prévue (demain). */
function seance(cles, immediat) {
  const d = plein('seance', 'Rappels'); let n = 0, ok = 0;
  d.innerHTML = `<header class="l-tete"><div class="segs">${cles.map(() => '<i></i>').join('')}</div><div class="l-ligne"><div class="l-nom"><span><b></b><small></small></span></div><button class="rond l-x" aria-label="Fermer les rappels">${ic('x', 20)}</button></div></header><div class="s-corps"></div>`;
  $('.l-x', d).onclick = d.ferme; const z = $('.s-corps', d);
  const suite = () => {
    $$('.segs i', d).forEach((x, i) => x.className = i < n ? 'fait' : i === n ? 'ici' : '');
    if (n >= cles.length) { z.innerHTML = `<div class="s-fin"><h2>${ok === cles.length ? 'Tout est là' : ok ? 'C\'est en route' : 'Ça viendra'}</h2><p>${ok} sur ${cles.length}. ${immediat ? 'Ces questions reviendront demain dans Retenir.' : 'Ce que tu n\'avais pas encore revient demain.'}</p><button class="btn">Terminé</button></div>`; $('.btn', z).onclick = d.ferme; $('.btn', z).focus({ preventScroll: true }); Son('fin'); return; }
    const k = cles[n], r = M.rappel(C, k), [id, c] = k.split('.'), s = suj(id); $('.l-nom b', d).textContent = s.nom; $('.l-nom small', d).textContent = s.chapitres[c].nom;
    z.innerHTML = `<div class="s-q"><h2>${titre(r.q)}</h2><p class="note">Réponds dans ta tête.</p><button class="btn gris" data-v>Voir la réponse</button></div>`;
    $('[data-v]', z).onclick = function () {
      Son('tic'); this.remove(); $('.note', z).remove(); const p = el(`<div class="s-r"><p class="rep">${gras(r.r)}</p><div class="deux-b"><button class="btn gris" data-n="0">Pas encore</button><button class="btn gris" data-n="1">Je l'avais</button></div></div>`); $('.s-q', z).append(p);
      p.onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; const j = b.dataset.n === '1'; if (j) ok++; if (!immediat) S.ex[k] = M.note(S.ex[k], j); const a = auj(); a.n++; if (!immediat) a.r = (a.r || 0) + 1; a.t = Date.now(); garde(); Son(j ? 'juste' : 'tic'); n++; suite(); };
    };
  };
  suite(); return d;
}

/* ================= COPIE DE TEST : pas de question ni de sujet à la demande ================= */
var PERSO = { questions: {}, demandes: [] };
const mesQ = () => [], formQuestion = () => '', formSujet = () => '';
async function lisPerso() { }
