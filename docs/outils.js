/* Enjeu · outils.js : petits outils d'écran, sons, cartes (repris de Lueur). */
'use strict';
const I = {
  sujets: '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="14" width="16" height="6" rx="2"/>', retenir: '<path d="M6 4.5h12v16l-6-4.5-6 4.5z"/>', envoie: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  fil: '<rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M9 15.5h6M9 12h4"/>', chemin: '<circle cx="6" cy="5" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="7" cy="19" r="2"/><path d="M8 5.6l7.2 5M15.2 13.2 8.8 18"/>',
  fiches: '<path d="M5 4.5h5a2 2 0 0 1 2 2V20a2 2 0 0 0-2-1.5H5zM19 4.5h-5a2 2 0 0 0-2 2V20a2 2 0 0 1 2-1.5h5z"/>', moi: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.6-4 3.4-6 7-6s6.400 2 7 6"/>',
  coeur: '<path d="M12 20s-7.500-4.600-7.500-10.200A4.200 4.200 0 0 1 12 7.300a4.200 4.200 0 0 1 7.500 2.500C19.500 15.400 12 20 12 20z"/>', creuser: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>', lecon: '<path d="M7 5l11 7-11 7z"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>', ok: '<path d="M20 6.500 9.500 17.500 4.500 12.500"/>', droite: '<path d="m9 6 6 6-6 6"/>', bas: '<path d="m6 9 6 6 6-6"/>', haut: '<path d="m6 15 6-6 6 6"/>', loupe: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  lune: '<path d="M20.500 13.500A8.500 8.500 0 1 1 10.500 3.500a7 7 0 0 0 10 10z"/>', balance: '<path d="M12 4v16M7 20h10M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z"/>', retour: '<path d="M9 6 4 11l5 5M4 11h10a5 5 0 0 1 0 10h-2"/>', voix: '<rect x="9" y="3.500" width="6" height="10" rx="3"/><path d="M6 11.500a6 6 0 0 0 12 0M12 17.500V21"/>'
};
const ic = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;
/* espaces insécables à la française : rien ne se coupe avant ? ! : ; % » */
const typo = t => String(t == null ? '' : t).replace(/ ([?!:;%»€])/g, ' $1').replace(/« /g, '« ').replace(/(\d) (?=\d{3}(?!\d))/g, '$1 ');
const esc = t => typo(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const gras = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const nb = (v, d = 1) => (+v).toLocaleString('fr-FR', { maximumFractionDigits: Math.abs(v) >= 1000 ? 0 : Math.max(d, 1), useGrouping: true });
const dec = p => { const s = String(p); return s.includes('.') ? s.split('.')[1].length : 0; };
/* une année ne prend pas d'espace : 1971, pas 1 971 */
const affiche = (v, e) => /^(ann|en$|$)/i.test(e.u || '') || (e.min >= 1000 && e.max <= 2100 && !(e.u || '').trim()) ? String(v) : nb(v, Math.max(1, dec(e.pas || 1)));

/* ---------- sons doux ---------- */
const Son = (() => {
  let ctx; const actif = () => !window.S || S.reg.son !== false;
  const note = (f, d, dur, vol = .05, type = 'sine') => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + d; o.type = type; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.start(t); o.stop(t + dur + .05);
  };
  return n => {
    if (!actif()) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
      if (n === 'juste') { note(523, 0, .25); note(784, .09, .4); } else if (n === 'faux') { note(220, 0, .3, .04); note(196, .1, .35, .03); }
      else if (n === 'fin') [392, 494, 587, 784, 988].forEach((f, i) => note(f, i * .13, .9, .04)); else note(660, 0, .08, .02);
    } catch (e) { }
  };
})();

/* ---------- cartes ---------- */
let CARTES = null;
const RAD = Math.PI / 180;
function mondeXY(lon, lat) {
  const p = lat * RAD, p2 = p * p, p4 = p2 * p2, k = 1000 / (2 * Math.PI * .8707);
  return [500 + lon * RAD * (.8707 - .131979 * p2 + p4 * (-.013791 + p4 * (.003971 * p2 - .001529 * p4))) * k, 245 - p * (1.007226 + p2 * (.015085 + p4 * (-.044475 + .028874 * p2 - .005916 * p4))) * k];
}
function laea(lon, lat, c) {
  const lo = (lon - c[0]) * RAD, la = lat * RAD, f = c[1] * RAD, s = 1000 / (c[2] * RAD), k = Math.sqrt(2 / Math.max(1e-9, 1 + Math.sin(f) * Math.sin(la) + Math.cos(f) * Math.cos(la) * Math.cos(lo)));
  return [500 + s * k * Math.cos(la) * Math.sin(lo), 400 - s * k * (Math.cos(f) * Math.sin(la) - Math.sin(f) * Math.cos(la) * Math.cos(lo))];
}
const VUE_MONDE = [95, 0, 850, 435];
const proj = (cadre, lon, lat) => cadre === 'monde' ? mondeXY(lon, lat) : laea(lon, lat, CARTES.cadres[cadre].c);
/* le plus petit cadre qui contient tous les points (celui du pays d'abord) */
function cadrePour(points, iso) {
  const tient = k => points.every(p => { const [x, y] = laea(p.lon, p.lat, CARTES.cadres[k].c); return x > 40 && x < 960 && y > 50 && y < 750; });
  if (iso && CARTES.cadres[iso] && tient(iso)) return iso;
  return Object.keys(CARTES.cadres).filter(tient).sort((a, b) => CARTES.cadres[a].c[2] - CARTES.cadres[b].c[2])[0] || 'monde';
}
const ISOS = iso => iso === 'KOR' ? ['KOR', 'PRK'] : iso === 'ISR' ? ['ISR', 'PSX'] : iso ? [iso] : [];
function carteSvg(cadre, o = {}) {
  const P = cadre === 'monde' ? CARTES.monde : CARTES.cadres[cadre].p, vb = o.vb || (cadre === 'monde' ? VUE_MONDE : [0, 0, 1000, 800]);
  return `<svg class="carte ${cadre === 'monde' ? 'c-monde' : ''}" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Carte">` +
    Object.keys(P).map(a => `<path data-iso="${a}" d="${P[a]}"${o.cl && o.cl(a) ? ` class="${o.cl(a)}"` : ''}/>`).join('') + (o.plus || '') + '</svg>';
}
