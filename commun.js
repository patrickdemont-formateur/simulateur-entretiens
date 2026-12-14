const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lignes = v => String(v || '').split(/\r?\n/).map(x => x.replace(/^\s*[-•]\s*/, '').trim()).filter(Boolean);
const puces = v => '<ul>' + lignes(v).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
const regles = v => '<div class="regles">' + lignes(v).map(l => {
  const p = l.split(/\s*(?:->|→|=>)\s*/);
  return p.length > 1 ? `<div class="regle"><p class="si">${esc(p[0])}</p><p class="alors">${esc(p.slice(1).join(' '))}</p></div>`
                      : `<div class="regle"><p class="alors">${esc(l)}</p></div>`;
}).join('') + '</div>';
const ROLES = { manager: 'Manager', collaborateur: 'Collaborateur', observateur: 'Observateur' };
const TYPES = { EAO: "Entretien annuel d'objectifs", EPP: 'Entretien de parcours professionnel', Recadrage: 'Entretien de recadrage' };
const libelle = t => TYPES[t] || t || 'Type non précisé';
const PHASES = { prep: 'Préparation', entretien: 'Entretien', debrief: 'Débriefing' };
const GRILLE = [['Cadre posé','Objet, durée, déroulé et traces écrites annoncés'],['Faits','Appréciations appuyées sur des faits datés (EAO, recadrage)'],
  ['Écoute','Le collaborateur parle plus que le manager ; reformulations'],['Désaccord ou hésitation','Accueilli et exploré avant toute réponse'],
  ['Assertivité','Position claire, sans agressivité ni recul'],['Conclusion','Engagements des deux parties, avec date']];

async function api(action, data = {}) {
  if (!/\/exec\/?$/.test(API_URL)) throw new Error("config.js : collez l'adresse du script (elle finit par /exec), pas celle du site.");
  let r;
  try {
    r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...data }) });
    r = await r.json();
  } catch (e) { throw new Error('Connexion impossible. Vérifiez le réseau et le déploiement du script.'); }
  if (!r.ok) throw new Error(r.erreur);
  return r;
}
let decalage = 0;   // écart entre l'horloge du serveur et celle de l'appareil
function chronoTexte(phase, fin) {
  if (!phase || !fin) return '';
  const s = Math.max(0, Math.round((fin - (Date.now() + decalage)) / 1000));
  return `${PHASES[phase] || phase} · ${String(Math.floor(s / 60)).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`;
}
