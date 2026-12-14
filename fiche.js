const jeton = new URLSearchParams(location.search).get('t') || '';
let donnees = null, signature = '', casOuvert = '', rebondVu = false, masque = false, roleConnu = '', permute = false;
const notes = {};

function afficher() {
  const d = donnees, z = $('#zone'), c = d.cas;
  document.documentElement.style.setProperty('--role', `var(--${d.role})`);
  $('#titre').textContent = 'Fiche ' + ROLES[d.role];
  $('#sous').textContent = [d.personne, d.session].filter(Boolean).join(' · ');
  $('#masque').hidden = d.etat !== 'actif' || c.code !== casOuvert;
  $('#masque').textContent = masque ? 'Afficher' : 'Masquer';
  if (d.etat === 'fermee') { z.innerHTML = '<p class="centre">La session est terminée. Merci.</p>'; return; }
  if (d.etat === 'attente') {
    z.innerHTML = `<div class="centre">${permute ? '<p><strong>Les rôles ont changé.</strong></p>' : ''}<p>Votre rôle</p><p class="grand-role">${ROLES[d.role]}</p>
      <p class="note">En attente du formateur. La fiche s'affichera ici automatiquement.</p></div>`;
    return;
  }
  if (c.code !== casOuvert) {
    z.innerHTML = `<div class="centre"><h2>Nouvelle situation</h2><p>Placez votre écran à l'abri des regards.</p><button id="ouvrir">Afficher ma fiche</button></div>`;
    $('#ouvrir').onclick = () => { casOuvert = c.code; masque = false; permute = false; afficher(); };
    return;
  }
  if (masque) { z.innerHTML = '<p class="centre">Fiche masquée.</p>'; return; }
  let h = `<p><strong>${esc(libelle(c.type))}</strong> · ${d.role === 'collaborateur' ? 'Vous jouez' : 'Collaborateur :'} <strong>${esc(c.collaborateur)}</strong></p>`;
  if (c.rebondissement) h += `<div class="carte alerte"><h2>Élément nouveau</h2>${puces(c.rebondissement)}</div>`;
  h += `<div class="carte"><h2>Contexte commun</h2>${puces(c.socle)}</div>`;
  if (d.role === 'manager') h += `<div class="carte prive"><h2>Vos informations (manager)</h2>${puces(c.info)}</div>`;
  if (d.role === 'collaborateur') {
    h += `<div class="carte prive"><h2>Vos informations (à ne pas montrer)</h2>${puces(c.info)}</div>`;
    if (c.evolutions) h += `<div class="carte prive"><h2>Comment votre attitude évolue</h2>${regles(c.evolutions)}</div>`;
  }
  if (d.role === 'observateur') {
    if (c.points) h += `<div class="carte prive"><h2>À observer dans cette situation</h2>${puces(c.points)}</div>`;
    h += '<div class="carte"><h2>Grille d\'observation (1 à 4)</h2><p class="note">Vos notes restent sur ce téléphone. Retenez une phrase entendue comme preuve.</p>' +
      GRILLE.map(([n, r], i) => `<div class="ligne"><strong>${n}</strong><br><span class="note">${r}</span><div class="rang notes">` +
        [1,2,3,4].map(v => `<button data-i="${i}" data-v="${v}" class="${notes[c.code+i] === v ? '' : 'clair'}">${v}</button>`).join('') + '</div></div>').join('') + '</div>';
  }
  z.innerHTML = h;
  z.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { notes[c.code + b.dataset.i] = +b.dataset.v; const y = scrollY; afficher(); scrollTo(0, y); });
}

function chrono() {
  const t = donnees && donnees.etat === 'actif' ? chronoTexte(donnees.phase, donnees.fin) : '';
  $('#chrono').hidden = !t; $('#chrono').textContent = t;
}

async function actualiser() {
  try {
    const d = await api('fiche', { jeton });
    decalage = d.maintenant - Date.now();
    const s = JSON.stringify([d.etat, d.role, d.personne, d.session, d.cas]);
    donnees = d;
    if (roleConnu && d.role !== roleConnu) { casOuvert = ''; permute = true; if (navigator.vibrate) navigator.vibrate(200); }
    roleConnu = d.role;
    if (d.etat !== 'actif') casOuvert = '';
    if (s !== signature) {
      signature = s;
      const rebond = !!(d.cas && d.cas.rebondissement);
      if (rebond && !rebondVu && navigator.vibrate) navigator.vibrate(200);
      rebondVu = rebond;
      afficher();
      if (rebond) scrollTo(0, 0);
    }
    chrono();
  } catch (e) {
    if (!donnees) $('#zone').innerHTML = `<p class="centre erreur">${esc(e.message)}</p>`;
  }
}
$('#masque').onclick = () => { masque = !masque; afficher(); };
async function boucle() { if (!document.hidden) await actualiser(); setTimeout(boucle, 5000); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) actualiser(); });
setInterval(chrono, 1000);
boucle();
