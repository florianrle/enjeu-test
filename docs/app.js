/* Enjeu · app.js : données, onglets (Sujets, Retenir, Moi), synchronisation. */
'use strict';
var S, C = { blocs: [], sujets: {} }, CREDITS = {};
const M = MOTEUR;
const suj = id => C.sujets[id], photo = id => `photos/${id}.webp`, aPhoto = id => !!CREDITS[id];
const pluriel = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
const duree = s => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
const MOIS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(' ');
const dateFr = j => { const [a, m, d] = String(j || '').split('-').map(Number); return d ? `${d === 1 ? '1er' : d} ${MOIS[m - 1]} ${a}` : 'date inconnue'; };
const fondPhoto = (id, cl = 'ph') => aPhoto(id) ? `<div class="${cl}"><img src="${photo(id)}" alt="" loading="lazy" decoding="async" style="object-position:${CREDITS[id].pos || '50% 30%'}"></div>` : `<div class="${cl} sans"></div>`;
const vignette = id => aPhoto(id) ? `<i class="vg"><img src="photos/v/${id}.webp" alt="" loading="lazy" decoding="async" style="object-position:${CREDITS[id].pos || '50% 30%'}"></i>` : '<i class="vg sans"></i>';

/* ================= PROGRESSION ================= */
const CLE = 'enjeu.v1';
try { S = { ...M.vide(), ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch (e) { S = M.vide(); }
let envoi, enCours = false;
function garde() { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) { } clearTimeout(envoi); envoi = setTimeout(synchro, 3000); }
async function synchro() { }   // copie de test : la progression reste sur le téléphone, rien n'est envoyé

const auj = () => { const j = M.jour(); return S.jours[j] = S.jours[j] || { s: 0, n: 0, t: Date.now() }; };
let geste = Date.now();
['pointerdown', 'touchmove', 'wheel', 'keydown'].forEach(e => addEventListener(e, () => geste = Date.now(), { passive: true }));
setInterval(() => { if (document.hidden || Date.now() - geste > 45000 || $('.calme') || $('.accueil')) return; const a = auj(); a.s += 5; a.t = Date.now(); if (a.s % 30 === 0) garde(); else try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) { } }, 5000);
addEventListener('visibilitychange', () => { if (document.hidden) garde(); else synchro(); });


addEventListener('visibilitychange', () => { if (!document.hidden) lisPerso(); });

/* ================= PETITS MORCEAUX ================= */
function toast(t) { const d = el(`<div class="toast" role="status">${ic('ok', 16)}<span>${esc(t)}</span></div>`); document.body.append(d); setTimeout(() => d.classList.add('part'), 2200); setTimeout(() => d.remove(), 2600); }
function feuille({ titre, texte, corps, actions = [], annuler = 'Annuler', ouvre }) {
  return new Promise(res => {
    const f = el(`<div class="fond-f"><div class="feuille" role="dialog" aria-modal="true" aria-label="${esc(titre)}"><i class="poignee"></i><h3>${esc(titre)}</h3>${texte ? `<p>${esc(texte)}</p>` : ''}<div class="f-corps"></div><div class="f-act">${actions.map((a, i) => `<button class="btn ${a.cl || ''}" data-i="${i}">${esc(a.nom)}</button>`).join('')}${annuler ? `<button class="btn gris" data-i="-1">${esc(annuler)}</button>` : ''}</div></div></div>`);
    const b = $('.feuille', f); if (corps) $('.f-corps', f).append(corps); document.body.append(f);
    const ferme = v => { f.classList.add('part'); document.removeEventListener('keydown', k); setTimeout(() => f.remove(), 260); res(v); };
    const k = e => { if (e.key === 'Escape') { e.stopPropagation(); ferme(null); } }; document.addEventListener('keydown', k);
    f.onclick = e => { if (e.target === f) ferme(null); const x = e.target.closest('.f-act button'); if (x) { const a = actions[+x.dataset.i]; ferme(a ? a.v : null); } };
    let y0 = null; b.addEventListener('touchstart', e => { y0 = b.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    b.addEventListener('touchmove', e => { if (y0 === null) return; const dy = e.touches[0].clientY - y0; if (dy > 0) b.style.transform = `translateY(${dy}px)`; }, { passive: true });
    b.addEventListener('touchend', e => { if (y0 === null) return; if (e.changedTouches[0].clientY - y0 > 90) ferme(null); else b.style.transform = ''; });
    if (ouvre) ouvre(f, ferme); const p = $('.f-act button', f); if (p) p.focus({ preventScroll: true });
  });
}
const surcouche = () => $('.plein');
function plein(cl, titre, fermable = true) {
  const d = el(`<div class="plein ${cl}" role="dialog" aria-modal="true" aria-label="${esc(titre)}"></div>`); document.body.append(d); document.body.classList.add('couvert');
  d._retour = document.activeElement;
  d.ferme = () => { d.classList.add('part'); setTimeout(() => { d.remove(); if (!$('.plein:not(.part)')) { document.body.classList.remove('couvert'); rendu(); peutMettreAJour(); } }, calme() ? 0 : 260); if (d._retour && d._retour.focus) d._retour.focus({ preventScroll: true }); };
  if (fermable) d.croix = d.ferme;
  const mini = el(`<div class="f-mini"><b>${esc(titre)}</b></div>`); d.addEventListener('scroll', e => { if (!e.target.classList.contains('f-scroll')) return; if (!mini.isConnected) d.append(mini); mini.classList.toggle('on', e.target.scrollTop > 60); }, true);
  return d;
}
addEventListener('keydown', e => { if (e.key !== 'Escape' || $('.fond-f')) return; const p = $$('.plein:not(.part)').pop(); if (p && p.croix) p.croix(); });
const suit = (box, sel) => { const i = $('.ind', box), a = $(sel, box); if (!i || !a || !a.offsetWidth) return; i.style.width = a.offsetWidth + 'px'; i.style.transform = `translateX(${a.offsetLeft}px)`; };

/* ================= ONGLETS ================= */
const VUES = ['sujets', 'retenir', 'moi']; let vue = 'sujets';
function vaOnglet(v) {
  if (v === vue) $('#' + v).scrollTo({ top: 0, behavior: calme() ? 'auto' : 'smooth' });
  vue = v; VUES.forEach(x => { $('#' + x).hidden = x !== v; const b = $(`#dock [data-v=${x}]`); b.classList.toggle('on', x === v); b.setAttribute('aria-current', x === v ? 'page' : 'false'); });
  suit($('#dock'), '.on'); rendu();
}
function rendu() { if (!S || !C.blocs.length) return; if (vue === 'sujets') sujets(); else if (vue === 'retenir') retenir(); else moi(); const n = M.dus(S, C).length, p = $('#dock [data-v=retenir]'); p.classList.toggle('a-faire', n > 0); }

/* ================= SUJETS ================= */
const CHAUDS = ['ormuz', 'dette-france', 'bulle-ia', 'ukraine', 'douanes'];
const sansAccent = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/’/g, "'").toLowerCase();
const segsDe = id => `<i class="seg4" aria-hidden="true">${[0, 1, 2, 3].map(c => `<i style="--w:${M.nLu(S, id, c) / 6}"></i>`).join('')}</i>`;
const ligneSujet = (id, nom) => { const s = suj(id); return s ? `<button class="ligne sujet" data-s="${id}">${vignette(id)}<span><b>${esc(s.nom)}</b><small>${gras(s.accroche)}</small>${segsDe(id)}</span></button>` : `<div class="ligne sujet bientot">${vignette(id)}<span><b>${esc(nom)}</b><small>Bientôt</small></span></div>`; };
const enCoursId = () => Object.keys(S.pos).filter(id => suj(id) && !(S.chap[id + '.f'] && M.fini(S, C, id))).sort((a, b) => S.pos[b].t - S.pos[a].t)[0];
let rech = '';
function sujets() {
  const r = $('#sujets');
  if (!$('.rech', r)) {
    r.innerHTML = `<div class="marque"><img src="logo.svg" alt="" width="26" height="28"><b>Enjeu</b></div><h1>Qu'est-ce que tu veux comprendre ?</h1><label class="rech">${ic('loupe', 19)}<input type="search" placeholder="Un pays, une crise, une question" aria-label="Chercher un sujet" autocomplete="off" enterkeyhint="search"></label><div class="s-liste"></div><div class="s-autre"></div>`;
    $('input', r).oninput = e => { rech = e.target.value; listeSujets(); };
    r.addEventListener('click', e => { const q = e.target.closest('[data-k]'), s = e.target.closest('[data-s]'); if (q) { const [id, c, i] = q.dataset.k.split('.'); ouvreSujet(id, { c: +c, i: +i }); } else if (s) ouvreSujet(s.dataset.s); });
  }
  listeSujets();
}
function listeSujets() {
  const b = $('.s-liste'), q = sansAccent(rech.trim()), z = $('.s-autre'); let html;
  if (q) {
    const ids = C.blocs.flatMap(x => x.sujets), l = ids.filter(([id, n]) => sansAccent(n + ' ' + ((suj(id) || {}).accroche || '')).includes(q)), qs = [];
    for (const [id] of ids) if (suj(id)) suj(id).chapitres.forEach((ch, c) => ch.cartes.forEach((x, i) => { if (qs.length < 12 && sansAccent(x.q + ' ' + x.r).includes(q)) qs.push([id, c, i, x.q]); }));
    html = (l.length ? `<section><h2>Sujets</h2>${l.map(x => ligneSujet(...x)).join('')}</section>` : '') + (qs.length ? `<section><h2>Questions</h2>${qs.map(([id, c, i, t]) => `<button class="ligne" data-k="${id}.${c}.${i}"><span><b>${gras(t)}</b><small>${esc(suj(id).nom)}</small></span>${ic('droite', 18)}</button>`).join('')}</section>` : '') || '<p class="rien">Rien là-dessus pour l\'instant.</p>';
  } else {
    const id = enCoursId(), p = id && M.reprise(S, C, id), ch = CHAUDS.filter(suj);
    html = (id ? `<button class="reprendre" data-s="${id}">${fondPhoto(id)}<span><small>Reprendre</small><b>${esc(suj(id).nom)}</b><small>${typeof p.c === 'number' ? `${esc(suj(id).chapitres[p.c].nom)} · carte ${p.i + 1} sur 6` : esc(NOMF(suj(id), p.c))}</small>${segsDe(id)}</span></button>` : '')
      + (ch.length ? `<section class="chauds"><h2>En ce moment</h2><div class="rangee">${ch.map(x => `<button class="chaud" data-s="${x}">${fondPhoto(x).replace('photos/', 'photos/v/')}<span><b>${esc(suj(x).nom)}</b><small>${gras(suj(x).accroche)}</small>${segsDe(x)}</span></button>`).join('')}</div></section>` : '')
      + C.blocs.map(x => x.sujets.length ? `<section><h2>${esc(x.nom)}</h2>${[...x.sujets].sort((a, c) => !!suj(c[0]) - !!suj(a[0])).map(y => ligneSujet(...y)).join('')}</section>` : '').join('');
  }
  if (b._h !== html) { b.innerHTML = html; b._h = html; }
  const e = JSON.stringify(PERSO.demandes.filter(x => x.type === 's')); if (z._e !== e && !(document.activeElement && z.contains(document.activeElement))) { const t = $('textarea', z); z.innerHTML = ''; z.append(formSujet(t && t.value)); z._e = e; }
}

/* ================= RETENIR ================= */
function retenir() {
  const r = $('#retenir'), l = M.dus(S, C), ids = [...new Set(l.map(k => k.split('.')[0]))], lus = Object.keys(C.sujets).filter(id => [0, 1, 2, 3].some(c => S.chap[`${id}.${c}`])).sort((a, b) => (S.pos[b] || { t: 0 }).t - (S.pos[a] || { t: 0 }).t);
  const prevus = Object.keys(S.ex).filter(k => M.rappel(C, k) && S.chap[k.split('.').slice(0, 2).join('.')]).map(k => S.ex[k].d).sort(), proch = prevus.find(d => d > M.jour());
  const html = `<h1>Retenir</h1>${l.length ? `<p class="chapo">${pluriel(l.length, 'rappel')} aujourd'hui, uniquement sur ce que tu as lu.</p><div class="dus">${ids.map(id => `<div class="ligne">${vignette(id)}<span><b>${esc(suj(id).nom)}</b><small>${pluriel(l.filter(k => k.startsWith(id + '.')).length, 'question')}</small></span></div>`).join('')}</div><button class="btn" data-a="go">Commencer</button>` : `<p class="chapo">${lus.length ? `Rien à revoir aujourd'hui.${proch ? ` Prochain rappel ${proch === M.plus(M.jour(), 1) ? 'demain' : 'le ' + dateFr(proch)}.` : ''}` : 'Quand tu finis un chapitre, ses idées reviennent ici : demain, puis 3, 7, 16 et 35 jours plus tard. Jamais de question sur ce que tu n\'as pas lu.'}</p>`}
   <section><h2>Mes phrases</h2>${lus.length ? '<p class="note">À relire avant un dîner ou un oral.</p>' + lus.map((id, n) => `<details class="phr" ${n === 0 ? 'open' : ''}><summary>${vignette(id)}<b>${esc(suj(id).nom)}</b>${ic('bas', 18)}</summary><ul class="dire">${[0, 1, 2, 3].filter(c => S.chap[`${id}.${c}`]).flatMap(c => suj(id).chapitres[c].dire).map(x => `<li>${gras(x)}</li>`).join('')}</ul></details>`).join('') : '<p class="note">Les phrases prêtes à dire de chaque chapitre lu se rangent ici.</p>'}</section>`;
  if (r._h !== html) { r.innerHTML = html; r._h = html; }
  const b = $('[data-a=go]', r); if (b) b.onclick = () => seance(M.dus(S, C));
}

/* ================= MOI ================= */
function moi() {
  const r = $('#moi'), j = M.jour(), s = M.serie(S.jours, j), tot = Object.values(S.jours).reduce((t, x) => t + (x.s || 0), 0), obj = S.reg.obj || 10, finis = Object.keys(C.sujets).filter(id => M.fini(S, C, id)), total = Object.keys(C.sujets).length;
  const lus = Object.keys(S.jours).filter(x => S.jours[x].n > 0).sort();   // copie de test : jours avec au moins une carte lue
  const jours = Array.from({ length: 7 }, (_, i) => M.plus(j, i - 6)), max = Math.max(obj * 60, ...jours.map(x => (S.jours[x] || {}).s || 0));
  const nom = x => { const [a, m, d] = x.split('-').map(Number); return ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'][new Date(a, m - 1, d, 12).getDay()]; };
  const g = {}; for (const [k, x] of Object.entries(S.coeurs).sort((a, b) => b[1].t - a[1].t)) { const c = !x.off && carteDe(k); if (c) (g[c.id] = g[c.id] || []).push([k, c]); }
  const html = `<div class="marque"><img src="logo.svg" alt="" width="26" height="28"><b>Enjeu</b></div><div class="m-tete"><h1>${tot >= 60 ? `${duree(tot)} <span>reprises au défilement</span>` : 'Ta progression <span>commence ici</span>'}</h1></div>
   <dl class="m-chif"><div><dt>Jours de suite</dt><dd>${s.n}</dd></div><div><dt>Sujets terminés</dt><dd>${finis.length} <small>/ ${total}</small></dd></div></dl>
   <p class="note essai"><b>Version d'essai.</b> Jours avec au moins une carte lue : <b>${lus.length}</b>${lus.length ? ` (depuis le ${dateFr(lus[0])})` : ''}. Ta progression reste sur ce téléphone, rien n'est envoyé. Les textes sont écrits et vérifiés par une intelligence artificielle, pas relus par un journaliste : une erreur reste possible.</p>
   <p class="note">${s.pauses.length && s.pauses[0] >= M.lundi(j) ? 'Un jour manqué cette semaine : il compte comme ton jour de pause, ta série continue.' : 'Un jour de pause par semaine est offert, sans rien faire.'}</p>
   <section><h2>Cette semaine</h2><div class="sem" style="--obj:${obj * 60 / max}">${jours.map(x => { const v = (S.jours[x] || {}).s || 0; return `<div class="${v >= obj * 60 ? 'plein-j' : ''}"><i style="--h:${v / max}"></i><b>${Math.round(v / 60) || ''}</b><span>${x === j ? 'auj.' : nom(x)}</span></div>`; }).join('')}</div><p class="note">Minutes par jour. Le trait marque ton objectif : ${obj} min.</p></section>
   <section><h2>Objectif par jour</h2><div class="seg o-seg"><i class="ind"></i>${[5, 10, 15].map(n => `<button data-o="${n}" class="${n === obj ? 'on' : ''}" aria-pressed="${n === obj}">${n} min</button>`).join('')}</div></section>
   
   <section><h2>Cartes gardées</h2>${Object.keys(g).length ? Object.entries(g).map(([id, l]) => `<h3 class="g-nom">${esc(suj(id).nom)}</h3>${l.map(([k, c]) => `<div class="ligne gard"><button data-k="${esc(k)}"><span><b>${gras(c.x.q)}</b></span></button><button class="rond" data-ote="${esc(k)}" aria-label="Ne plus garder">${ic('x', 16)}</button></div>`).join('')}`).join('') : '<p class="note">Touche le cœur sur une carte pour la retrouver ici.</p>'}</section>
   <section><h2>Réglages</h2><div class="ligne"><span><b>Sons</b></span><button class="sw" role="switch" aria-label="Sons" aria-checked="${S.reg.son !== false}"></button></div><button class="ligne" data-a="tiktok"><span><b>Brancher sur TikTok</b><small>Ouvrir TikTok t'amène ici</small></span>${ic('droite', 18)}</button><button class="ligne" data-a="credits"><span><b>Crédits des photos et des cartes</b></span>${ic('droite', 18)}</button><button class="ligne" data-a="zero"><span><b>Tout remettre à zéro</b></span>${ic('droite', 18)}</button></section>`;
  if (r._h !== html) { r.innerHTML = html; r._h = html; } suit($('.o-seg', r), '.on');
  if (r._on) return; r._on = 1;
  r.addEventListener('click', e => {
    const q = s => e.target.closest(s); let x;
    if (x = q('[data-o]')) { S.reg = { ...S.reg, obj: +x.dataset.o, t: Date.now() }; garde(); $$('.o-seg button').forEach(b => b.classList.toggle('on', b === x)); suit($('.o-seg'), '.on'); setTimeout(moi, 420); }
    else if (q('.sw')) { const on = S.reg.son === false; S.reg = { ...S.reg, son: on, t: Date.now() }; q('.sw').setAttribute('aria-checked', on); r._h = null; garde(); if (on) Son('juste'); }
    else if (x = q('[data-ote]')) { S.coeurs[x.dataset.ote] = { t: Date.now(), off: 1 }; garde(); moi(); }
    else if (x = q('[data-k]')) { const c = carteDe(x.dataset.k); ouvreSujet(c.id, { c: c.c, i: c.c === 'q' ? Math.max(0, mesQ(c.id).findIndex(y => y.id === c.i)) : c.i }); }
    else if (x = q('[data-a]')) ({ tiktok: brancher, credits, zero })[x.dataset.a]();
  });
}
async function zero() {
  if (!await feuille({ titre: 'Tout remettre à zéro ?', texte: 'Lecture, rappels, série, minutes et cartes gardées seront effacés. On ne peut pas revenir en arrière.', actions: [{ nom: 'Tout effacer', v: 1, cl: 'danger' }] })) return;
  S = M.vide(); S.reset = Date.now(); S.reg.t = S.reset + 1; S.accueil = S.reset + 1; garde(); rendu(); toast('Remis à zéro');
}
function credits() {
  const n = id => { for (const b of C.blocs) for (const [k, x] of b.sujets) if (k === id) return x; return id; }, d = plein('texte', 'Crédits');
  d.innerHTML = `<button class="rond ferme" aria-label="Fermer">${ic('x')}</button><div class="f-scroll"><div class="f-in"><h1>Crédits</h1><p>${typo('Cartes : Natural Earth, domaine public. Photos : Wikimedia Commons, recadrées et teintées à l’écran. Version d’essai non commerciale, hébergée par GitHub Pages (GitHub, Inc., San Francisco, États-Unis).')}</p><ul class="cred">${Object.entries(CREDITS).map(([id, c]) => `<li><b>${esc(n(id))}</b><a href="${esc(c.lien)}" target="_blank" rel="noopener noreferrer">${esc(c.titre)}</a><small>${esc(c.auteur)} · ${esc(c.licence)}</small></li>`).join('')}</ul></div></div>`; $('.ferme', d).onclick = d.ferme;
}
function brancher() {
  const tel = t => `<svg viewBox="0 0 220 120" class="dessin" aria-hidden="true">${t}</svg>`, cadre = '<rect class="c" x="62" y="4" width="96" height="140" rx="14"/>', l = (y, t, on) => `<rect class="${on ? 'on' : 'lg'}" x="72" y="${y}" width="76" height="20" rx="6"/><text x="80" y="${y + 13.5}" class="${on ? 't-on' : ''}">${t}</text>`;
  const D = [
    ['Ouvre l\'app Raccourcis', 'Elle est déjà sur ton iPhone (deux carrés colorés qui se croisent). Touche « Automatisation » en bas, puis le +.', tel(cadre + '<rect class="lg" x="72" y="18" width="34" height="34" rx="9"/><rect class="on" x="114" y="18" width="34" height="34" rx="9"/>' + l(62, 'Raccourcis') + l(88, 'Automatisation', 1))],
    ['Choisis « App »', 'Descends dans la liste jusqu\'à « App », puis « Choisir » : coche TikTok (et Instagram si tu veux).', tel(cadre + l(14, 'Heure') + l(40, 'App', 1) + l(66, 'TikTok', 1) + l(92, 'Instagram', 1))],
    ['Coche « Est ouverte »', 'Et choisis « Exécuter immédiatement », pour qu\'il ne demande rien à chaque fois. Puis « Suivant ».', tel(cadre + l(18, 'Est ouverte', 1) + l(44, 'Est fermée') + l(80, 'Immédiatement', 1))],
    ['Ajoute « Ouvrir les URL »', 'Cherche cette action, puis colle l\'adresse de Enjeu (bouton ci-dessous).', tel(cadre + l(18, 'Ouvrir les URL', 1) + '<rect class="lg" x="72" y="48" width="76" height="34" rx="6"/><path class="on-t" d="M80 60h52M80 70h38"/>')],
    ['Touche « Terminé »', 'Ouvre TikTok pour essayer : Enjeu s\'ouvre à la place. Pour arrêter, coupe l\'automatisation au même endroit.', tel(cadre + '<circle class="on" cx="110" cy="56" r="24"/><path class="coche" d="m99 56 8 8 14-16"/>')]
  ];
  const d = plein('texte', 'Brancher sur TikTok'), u = location.href.split(/[?#]/)[0];
  d.innerHTML = `<button class="rond ferme" aria-label="Fermer">${ic('x')}</button><div class="f-scroll"><div class="f-in"><h1>Brancher sur TikTok</h1><p>Quand tu ouvres TikTok par réflexe, ton iPhone ouvre Enjeu. À faire une fois, sur l'iPhone. Les mots peuvent changer un peu selon ta version d'iOS.</p><ol class="pas">${D.map(([t, p, s]) => `<li>${s}<h2>${typo(t)}</h2><p>${typo(p)}</p></li>`).join('')}</ol><div class="adr"><code>${esc(u)}</code><button class="btn gris">Copier l'adresse</button></div></div></div>`;
  $('.ferme', d).onclick = d.ferme; $('.adr button', d).onclick = async () => { try { await navigator.clipboard.writeText(u); toast('Adresse copiée'); } catch (e) { const r = document.createRange(); r.selectNodeContents($('code', d)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Adresse sélectionnée, copie-la'); } };
}


/* ================= ACCUEIL ================= */
function accueil() {
  const d = plein('accueil', 'Bienvenue', false);
  d.innerHTML = `<img class="a-logo" src="logo.svg" alt="" width="150" height="162"><div class="a-txt"><h1>Comprends de quoi tout le monde parle</h1><p>Choisis un sujet et fais défiler : une question, sa réponse juste en dessous. Tu pars de zéro, une histoire à la fois.</p><p class="note">Version d'essai. Textes écrits et vérifiés par une intelligence artificielle, pas relus par un journaliste : une erreur reste possible.</p></div><button class="btn">Choisir un sujet</button>`;
  $('.btn', d).onclick = () => { S.accueil = Date.now(); garde(); d.ferme(); };
}

/* ================= DÉMARRAGE ================= */
let majDispo = null;
function peutMettreAJour() { if (majDispo && !surcouche() && document.hidden) majDispo.postMessage('prends'); }
addEventListener('visibilitychange', peutMettreAJour);
const prepare = c => { C = c; for (const id in C.sujets) C.sujets[id].id = id; };
async function charge() {
  const j = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.json(); };
  const [c, k, cr] = await Promise.allSettled([j('contenu.json'), j('cartes.json'), j('photos/credits.json')]);
  if (c.status === 'fulfilled') prepare(c.value); if (k.status === 'fulfilled') CARTES = k.value; if (cr.status === 'fulfilled') CREDITS = cr.value;
  document.body.classList.add('pret'); vaOnglet(vue);
  if (!S.accueil) { await Promise.race([synchro(), new Promise(r => setTimeout(r, 1500))]); if (!S.accueil) accueil(); } else synchro();
  lisPerso(); setTimeout(rafraichit, 2500);
}
/* contenu plus récent ? on le prend en arrière-plan, sans toucher à une lecture en cours */
let brut = '';
async function rafraichit() {
  try {
    const r = await fetch('contenu.json?frais=1', { cache: 'no-cache' }); if (!r.ok) return; const t = await r.text(); if (t === brut) return; const n = JSON.parse(t);
    const cr = await fetch('photos/credits.json?frais=1', { cache: 'no-cache' }); if (cr.ok) CREDITS = await cr.json();
    const pose = () => { if (surcouche()) return setTimeout(pose, 4000); prepare(n); rendu(); }; brut = t;
    if (Object.keys(n.sujets || {}).length) pose();
    if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ photos: Object.keys(CREDITS) });
  } catch (e) { }
}
setInterval(() => { if (!document.hidden) rafraichit(); }, 15 * 60000);
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.style.display = 'none'; }, true);   // photo pas encore gardée, sans réseau : fond de nuit
document.addEventListener('gesturestart', e => e.preventDefault());
$('#dock').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) vaOnglet(b.dataset.v); });
addEventListener('resize', () => { suit($('#dock'), '.on'); $$('.seg').forEach(s => suit(s, '.on')); });
addEventListener('online', synchro);
$$('#dock [data-v]').forEach(b => b.prepend(el(ic(b.dataset.v, 23))));
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(r => {
    const w = () => { if (r.waiting && navigator.serviceWorker.controller) { majDispo = r.waiting; peutMettreAJour(); } };
    w(); r.addEventListener('updatefound', () => { const n = r.installing; if (n) n.addEventListener('statechange', () => { if (n.state === 'installed') w(); }); });
  }).catch(() => { });
  const avait = !!navigator.serviceWorker.controller; let une = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (avait && !une) { une = true; location.reload(); } });
}
charge();
