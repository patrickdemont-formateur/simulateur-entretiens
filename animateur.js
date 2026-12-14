let cle = sessionStorage.getItem('cle') || '', base = { sessions: [], cas: [] };
let vue = 'sessions', idSession = '', apercu = '', aImporter = null, message = '', occupe = false;
const zone = $('#zone');
const cas = code => base.cas.find(c => c.code === code);
const session = () => base.sessions.find(s => s.id === idSession);
const codes = s => String(s.cas || '').split(',').filter(c => c && cas(c));

async function appel(action, data = {}) {
  if (occupe) return;
  occupe = true; document.body.style.cursor = 'progress';
  zone.querySelectorAll('button').forEach(b => b.disabled = true);
  try {
    const r = await api(action, { cle, ...data });
    decalage = r.maintenant - Date.now();
    base = r; message = '';
    return r;
  } catch (e) {
    message = e.message;
    if (/Clé/.test(e.message)) { cle = ''; sessionStorage.removeItem('cle'); }
  } finally { occupe = false; document.body.style.cursor = ''; rendre(); }
}
const alerte = () => (cle && base.version !== undefined && base.version < 3 || cle && base.cas.length && !base.version ? '<p class="erreur">Le script Apps Script n\'est pas à jour : redéployez Code.gs (voir le guide).</p>' : '') +
  (message ? `<p class="erreur">${esc(message)}</p>` : '');

function rendre() {
  $('#nav').hidden = !cle;
  document.body.dataset.vue = cle ? vue : '';
  if (!cle) return connexion();
  if (vue === 'cas') return vueCas();
  if (vue === 'animer' && session()) return vueAnimer();
  vueSessions();
}

function connexion() {
  zone.innerHTML = `<form class="carte" style="max-width:420px;margin:40px auto"><h2>Clé formateur</h2>
    <p><input type="password" id="cle" autocomplete="current-password" required></p><button>Entrer</button>${alerte()}</form>`;
  $('form', zone).onsubmit = e => { e.preventDefault(); cle = $('#cle').value; appel('etat').then(r => { if (r) sessionStorage.setItem('cle', cle); }); };
}

const filtres = { type: '', metier: '' };
const metierDe = c => c.metier || 'Non classé';
const uniques = l => [...new Set(l)].sort((a, b) => a.localeCompare(b, 'fr'));
const typesConnus = () => [...new Set([...Object.keys(TYPES), ...base.cas.map(c => c.type).filter(Boolean)])];
const retenu = c => (!filtres.type || c.type === filtres.type) && (!filtres.metier || metierDe(c) === filtres.metier);
const badge = c => `<span class="badge t-${esc(TYPES[c.type] ? c.type : 'autre')}">${esc(c.type || '?')}</span>`;
function barreFiltres() {
  const opt = (v, t, choisi) => `<option value="${esc(v)}" ${v === choisi ? 'selected' : ''}>${esc(t)}</option>`;
  return `<div class="filtres"><label>Type d'entretien<select data-filtre="type">${opt('', 'Tous les types', filtres.type)}${uniques(base.cas.map(c => c.type)).map(t => opt(t, libelle(t), filtres.type)).join('')}</select></label>
    <label>Métier<select data-filtre="metier">${opt('', 'Tous les métiers', filtres.metier)}${uniques(base.cas.map(metierDe)).map(m => opt(m, m, filtres.metier)).join('')}</select></label></div>`;
}
// groupes par type d'entretien
const parType = (liste, rendu) => uniques(liste.map(c => c.type)).map(t =>
  `<div class="groupe"><h4>${esc(libelle(t))}</h4>${liste.filter(c => c.type === t).map(rendu).join('')}</div>`).join('');
const choixCas = sel => base.cas.length ? parType(base.cas, c => `<label class="coche" data-code="${esc(c.code)}"><input type="checkbox" value="${esc(c.code)}" ${sel.includes(c.code) ? 'checked' : ''}>
  <span><strong>${esc(c.code)}</strong> · ${esc(c.titre)} <span class="note">(${esc(metierDe(c))})</span></span></label>`)
  : '<p class="note">Importez d\'abord des situations (onglet « Base de situations »).</p>';
const coches = el => [...el.querySelectorAll('input[type=checkbox]:checked')].map(i => i.value);
// filtre sans redessiner la page, pour ne pas perdre les cases cochées
function filtrerChoix() {
  zone.querySelectorAll('label.coche').forEach(l => l.hidden = !retenu(cas(l.dataset.code)));
  zone.querySelectorAll('.groupe').forEach(g => g.hidden = !g.querySelector('label.coche:not([hidden])'));
}
function brancherFiltres(apres) {
  zone.querySelectorAll('[data-filtre]').forEach(x => x.onchange = () => { filtres[x.dataset.filtre] = x.value; apres(); });
}

function vueSessions() {
  zone.innerHTML = alerte() + `<div class="carte"><h2>Nouvelle session</h2>
    <p><input id="nom" placeholder="Nom de la session (ex. Jour 2 - décembre)" maxlength="80"></p>
    ${barreFiltres()}
    <p class="rang"><button class="clair" id="tout">Cocher les situations affichées</button><button class="clair" id="rien">Tout décocher</button></p>
    <div id="choix">${choixCas([])}</div><p><button id="creer">Créer la session</button></p></div>
    <div class="carte"><h2>Sessions</h2>${base.sessions.slice().reverse().map(s => `<div class="ligne" data-id="${esc(s.id)}">
      <div class="rang"><strong>${esc(s.nom)}</strong><span class="note">${s.statut === 'ouverte' ? 'ouverte' : 'clôturée'} · ${codes(s).length} situation(s)</span>
      <span class="pousse rang"><button data-a="animer" ${s.statut !== 'ouverte' ? 'disabled' : ''}>Animer</button>
      <button class="clair" data-a="modifier">Modifier</button><button class="clair" data-a="dupliquer">Dupliquer</button>
      <button class="clair" data-a="statut">${s.statut === 'ouverte' ? 'Clôturer' : 'Rouvrir'}</button><button class="danger" data-a="supprimer">Supprimer</button></span></div>
      <div class="edition" hidden></div></div>`).join('') || '<p class="note">Aucune session.</p>'}</div>`;
  brancherFiltres(() => { zone.querySelectorAll('[data-filtre]').forEach(x => x.value = filtres[x.dataset.filtre]); filtrerChoix(); });
  filtrerChoix();
  $('#tout').onclick = () => $('#choix').querySelectorAll('label.coche:not([hidden]) input').forEach(i => i.checked = true);
  $('#rien').onclick = () => $('#choix').querySelectorAll('input').forEach(i => i.checked = false);
  $('#creer').onclick = () => {
    const nom = $('#nom').value.trim(), liste = coches($('#choix'));
    if (!nom || !liste.length) { alert('Donnez un nom et cochez au moins une situation.'); return; }
    appel('sessionCreer', { nom, cas: liste });
  };
  zone.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const l = b.closest('[data-id]'), s = base.sessions.find(x => x.id === l.dataset.id), id = s.id;
    if (b.dataset.a === 'animer') { idSession = id; apercu = s.cas_actif || codes(s)[0] || ''; vue = 'animer'; rendre(); scrollTo(0, 0); }
    if (b.dataset.a === 'dupliquer') appel('sessionDupliquer', { id });
    if (b.dataset.a === 'statut') appel('sessionModifier', { id, statut: s.statut === 'ouverte' ? 'fermee' : 'ouverte' });
    if (b.dataset.a === 'supprimer' && confirm(`Supprimer la session « ${s.nom} » ? Ses QR codes ne fonctionneront plus.`)) appel('sessionSupprimer', { id });
    if (b.dataset.a === 'modifier') {
      const e = $('.edition', l); e.hidden = !e.hidden;
      e.innerHTML = `<p><input class="n" value="${esc(s.nom)}" maxlength="80"></p>${choixCas(codes(s))}<button class="ok">Enregistrer</button>`;
      filtrerChoix();
      $('.ok', e).onclick = () => appel('sessionModifier', { id, nom: $('.n', e).value, cas: coches(e) });
    }
  });
}

/* ---------- Animation ---------- */
const ROLES_ORDRE = ['manager', 'collaborateur', 'observateur'];
const rolesDe = s => { const r = String(s.roles || '').split(','); return r.length === 3 ? r : [...ROLES_ORDRE]; };
const nomsDe = s => { const n = String(s.noms || '').split('|'); return [0, 1, 2].map(i => n[i] || 'Personne ' + (i + 1)); };
const dureesDe = c => ({ prep: +c.duree_prep || 5, entretien: +c.duree_entretien || 15, debrief: +c.duree_debrief || 10 });

function bandeau(s) {
  const etapes = ['Fixer les rôles', 'QR codes (une fois)', 'Choisir la situation', 'Envoyer', 'Lancer le chrono', 'Débriefer', 'Permuter'];
  const ici = !s.cas_actif ? [0, 1, 2, 3] : !s.phase ? [4] : s.phase === 'debrief' ? [5, 6] : [4];
  return `<ol class="etapes" aria-label="Déroulement d'une situation">${etapes.map((e, i) => `<li class="${ici.includes(i) ? 'ici' : ''}">${e}</li>`).join('')}</ol>`;
}
const volet = (role, titre, corps) => `<div class="carte prive" style="--role:var(--${role})"><h3>${titre}</h3>${corps}</div>`;
function blocs(c) {
  return `<div class="carte"><h3>Contexte commun</h3>${puces(c.socle)}</div>
    <div class="volets">
    ${volet('manager', 'Informations du manager', puces(c.info_manager))}
    ${volet('collaborateur', 'Informations du collaborateur', puces(c.info_collaborateur) +
      (c.rebondissement ? '<h3 class="inter">Rebondissement</h3><div class="alerte encadre">' + puces(c.rebondissement) + '</div>' : '') +
      (c.evolutions ? '<h3 class="inter">Évolution de l\'attitude</h3>' + regles(c.evolutions) : ''))}
    ${volet('formateur', 'Questions de débriefing', puces(c.questions_debrief) +
      (c.points_observation ? '<h3 class="inter">Points d\'observation</h3>' + puces(c.points_observation) : ''))}
    </div>`;
}

function vueAnimer() {
  const s = session(), liste = codes(s).map(cas), c = cas(apercu) || liste[0];
  const actif = s.cas_actif ? cas(s.cas_actif) : null, lance = !!actif && c === actif;
  const roles = rolesDe(s), noms = nomsDe(s), dur = c ? dureesDe(c) : {};
  const visibles = liste.filter(retenu);
  zone.innerHTML = alerte() + `
    <div class="rang entete"><button class="clair" id="retour">← Sessions</button><h2>${esc(s.nom)}</h2>
      <span class="pousse rang"><button class="clair" id="qr">QR codes en plein écran</button><button class="clair" id="imprimer">Imprimer les fiches</button></span></div>
    <div class="barre ${actif ? 'en-cours' : ''}">
      <div><span class="note">Sur les téléphones</span><strong>${actif ? esc(actif.code + ' · ' + actif.titre) : 'Aucune situation'}</strong></div>
      <div id="temps" class="temps"></div>
      ${actif ? '<button class="terminer" id="terminer">■ Terminer la situation</button>' : ''}
    </div>
    ${bandeau(s)}
    <div class="poste">
    <aside class="carte"><h2>Situations</h2>${barreFiltres()}
      ${visibles.length ? parType(visibles, k => `<button class="choix-cas ${k === c ? 'choisi' : ''}" data-voir="${esc(k.code)}">
        <span class="rang">${badge(k)}<strong>${esc(k.code)}</strong>${k === actif ? '<span class="direct">en cours</span>' : ''}</span>
        <span>${esc(k.titre)}</span><span class="note">${esc(metierDe(k))}</span></button>`) : '<p class="note">Aucune situation avec ces filtres.</p>'}
    </aside>
    <section>
      <div class="carte"><div class="rang"><h2>Rôles</h2><button class="permuter pousse" id="permuter">⇄ Permuter les rôles</button></div>
        <div class="places">${noms.map((n, i) => `<div class="place" style="--role:var(--${roles[i]})"><strong>${esc(n)}</strong>
          <select data-place="${i}" aria-label="Rôle de ${esc(n)}">${ROLES_ORDRE.map(r => `<option value="${r}" ${r === roles[i] ? 'selected' : ''}>${ROLES[r]}</option>`).join('')}</select></div>`).join('')}</div>
        <details><summary>Nommer les personnes (facultatif)</summary><div class="places">${noms.map((n, i) =>
          `<input data-nom="${i}" value="${esc(String(s.noms || '').split('|')[i] || '')}" placeholder="Personne ${i + 1}" maxlength="30">`).join('')}</div>
          <p><button class="clair" id="nommer">Enregistrer les noms</button> <span class="note">Un prénom suffit ; il est enregistré dans le Google Sheet.</span></p></details>
      </div>
      ${c ? `<div class="carte commandes"><h2>${badge(c)} ${esc(c.code)} · ${esc(c.titre)}</h2>
        ${lance ? `<div class="rang chronos"><span class="note">Chrono</span>${Object.keys(PHASES).map(p => `<button data-phase="${p}" class="${s.phase === p ? 'actif' : 'clair'}">▶ ${PHASES[p]} · ${dur[p]} min</button>`).join('')}
            <button class="clair" id="stop" ${s.phase ? '' : 'disabled'}>Arrêter</button>
            ${c.rebondissement ? `<button class="pousse ${s.rebond === '1' ? 'clair' : 'rebond'}" id="rebond">${s.rebond === '1' ? 'Masquer le rebondissement' : '⚡ Révéler le rebondissement'}</button>` : ''}</div>`
          : `<button class="envoyer" id="lancer">▶ Envoyer sur les téléphones</button>${actif ? `<p class="note">Elle remplacera la situation ${esc(actif.code)}.</p>` : ''}`}
      </div>${blocs(c)}` : '<div class="carte">Aucune situation dans cette session.</div>'}
    </section></div>`;
  const id = s.id;
  const permuter = nouveaux => {
    if (s.cas_actif && !confirm('La situation en cours sera retirée des téléphones avant la permutation. Continuer ?')) { rendre(); return; }
    appel('permuter', { id, roles: nouveaux });
  };
  $('#retour').onclick = () => { vue = 'sessions'; rendre(); };
  $('#qr').onclick = () => projeter(s);
  $('#imprimer').onclick = () => imprimer(codes(s));
  brancherFiltres(rendre);
  zone.querySelectorAll('[data-voir]').forEach(b => b.onclick = () => { apercu = b.dataset.voir; rendre(); });
  // rotation : manager -> collaborateur -> observateur -> manager
  $('#permuter').onclick = () => permuter(roles.map(r => ROLES_ORDRE[(ROLES_ORDRE.indexOf(r) + 1) % 3]));
  // choix direct : la personne qui avait ce rôle reçoit l'ancien
  zone.querySelectorAll('[data-place]').forEach(x => x.onchange = () => {
    const i = +x.dataset.place, n = [...roles]; n[n.indexOf(x.value)] = n[i]; n[i] = x.value; permuter(n);
  });
  $('#nommer').onclick = () => appel('nommer', { id, noms: [...zone.querySelectorAll('[data-nom]')].map(i => i.value) });
  zone.querySelectorAll('[data-phase]').forEach(b => b.onclick = () => appel('piloter', { id, phase: b.dataset.phase, minutes: dur[b.dataset.phase] }));
  if ($('#lancer')) $('#lancer').onclick = () => appel('piloter', { id, casActif: c.code });
  if ($('#terminer')) $('#terminer').onclick = () => appel('piloter', { id, casActif: '' });
  if ($('#stop')) $('#stop').onclick = () => appel('piloter', { id, phase: '' });
  if ($('#rebond')) $('#rebond').onclick = () => appel('piloter', { id, rebond: s.rebond !== '1' });
}

function lien(jeton) { return new URL('fiche.html?t=' + jeton, location.href).href; }
function projeter(s) {
  const d = document.createElement('div'); d.className = 'projection';
  const roles = rolesDe(s), noms = nomsDe(s);
  d.innerHTML = '<h2>Scannez une seule fois : votre rôle pourra changer</h2><div class="qrs">' + [0, 1, 2].map(i => {
      // les trois colonnes jeton_* correspondent aux personnes 1, 2 et 3
      const u = lien(s['jeton_' + ROLES_ORDRE[i]]), q = qrcode(0, 'M'); q.addData(u); q.make();
      return `<div class="qr" style="--role:var(--${roles[i]})"><h3>${esc(noms[i])}</h3><p>${ROLES[roles[i]]}</p><img alt="QR code ${esc(noms[i])}" src="${q.createDataURL(8, 16)}"><button class="clair" data-l="${esc(u)}">Copier le lien</button></div>`;
    }).join('') + '</div><button id="fermer">Fermer</button>';
  document.body.appendChild(d);
  d.querySelectorAll('[data-l]').forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.l).then(() => b.textContent = 'Lien copié', () => prompt('Lien :', b.dataset.l)));
  $('#fermer', d).onclick = () => d.remove();
}

function imprimer(liste) {
  const page = (c, titre, corps) => `<section class="page"><h2>${esc(titre)} · ${esc(c.code)} · ${esc(c.type)} · ${esc(c.collaborateur)}</h2>
    <div class="carte"><h3>Contexte commun</h3>${puces(c.socle)}</div>${corps}</section>`;
  $('#impression').innerHTML = liste.map(k => { const c = cas(k); return (
    page(c, 'Fiche manager', `<div class="carte"><h3>Vos informations</h3>${puces(c.info_manager)}</div>`) +
    page(c, 'Fiche collaborateur', `<div class="carte"><h3>Vos informations</h3>${puces(c.info_collaborateur)}</div><div class="carte"><h3>Votre attitude</h3>${regles(c.evolutions)}</div>`) +
    `<section class="page"><h2>Fiche formateur · ${esc(c.code)} · ${esc(c.titre)}</h2>${blocs(c)}</section>`); }).join('');
  window.print();
}

/* ---------- Base de situations ---------- */
function prochainCode() {
  const pris = new Set(base.cas.map(c => c.code));
  for (let i = 0; i < 26; i++) { const k = 'CAS-' + String.fromCharCode(65 + i); if (!pris.has(k)) return k; }
  return 'CAS-' + (base.cas.length + 1);
}
function vueCas() {
  const a = aImporter;
  zone.innerHTML = alerte() + `<div class="carte"><h2>Importer des situations</h2>
    <p class="note">Fichier .xlsx (première feuille) ou .csv, suivant le modèle. Ou copiez les cellules dans Excel, ligne de titres comprise, puis collez-les ci-dessous. Un code existant est mis à jour.</p>
    <p><input type="file" id="fichier" accept=".xlsx,.csv,.txt"></p>
    <p><textarea id="colle" rows="3" placeholder="Ou collez ici"></textarea></p><button class="clair" id="analyser">Analyser le collage</button>
    ${a ? (a.erreurs.length ? `<div class="erreur">${a.erreurs.map(esc).join('<br>')}</div>` : '') +
      (a.cas.length ? `<table><tr><th>Code</th><th>Titre</th><th>Type</th><th>Métier</th><th>Action</th></tr>${a.cas.map(c => `<tr><td>${esc(c.code)}</td><td>${esc(c.titre)}</td><td>${esc(c.type)}</td><td>${esc(c.metier)}</td><td>${cas(c.code) ? 'mise à jour' : 'ajout'}</td></tr>`).join('')}</table>
      <p><button class="actif" id="importer">Importer ${a.cas.length} situation(s)</button> <button class="clair" id="annuler">Annuler</button></p>` : '') : ''}</div>
    <div class="carte"><h2>Générer de nouvelles situations avec une IA</h2>
      <p class="note">1. Copiez le prompt et complétez « Ma demande ». 2. Envoyez-le à votre assistant IA. 3. Copiez le bloc obtenu, collez-le ci-dessus, puis « Analyser le collage ». 4. Relisez avant d'animer.</p>
      <div class="rang"><button id="copier-prompt">Copier le prompt</button><button class="clair" id="voir-prompt">Voir le prompt</button></div>
      <textarea id="prompt" rows="18" readonly hidden></textarea></div>
    <div class="carte"><div class="rang"><h2>Situations en base (${base.cas.length})</h2><button class="clair pousse" id="exporter">Exporter en CSV</button></div>
      ${barreFiltres()}
      <datalist id="metiers">${uniques(base.cas.map(c => c.metier).filter(Boolean)).map(m => `<option value="${esc(m)}">`).join('')}</datalist>
      ${parType(base.cas.filter(retenu), c => `<details class="ligne" data-fiche="${esc(c.code)}"><summary>${badge(c)} <strong>${esc(c.code)}</strong> · ${esc(c.titre)} <span class="note">(${esc(metierDe(c))})</span></summary>
        <div class="classement"><label>Type d'entretien<select class="c-type">${typesConnus().map(t => `<option value="${esc(t)}" ${t === c.type ? 'selected' : ''}>${esc(libelle(t))}</option>`).join('')}</select></label>
          <label>Métier<input class="c-metier" list="metiers" value="${esc(c.metier)}" maxlength="60" placeholder="ex. Informatique"></label>
          <button data-classer="${esc(c.code)}">Enregistrer le classement</button></div>
        ${blocs(c)}<p><button class="danger" data-suppr="${esc(c.code)}">Supprimer cette situation</button></p></details>`)}</div>`;
  brancherFiltres(rendre);
  zone.querySelectorAll('[data-classer]').forEach(b => b.onclick = () => {
    const d = b.closest('[data-fiche]');
    appel('casClasser', { code: b.dataset.classer, type: $('.c-type', d).value, metier: $('.c-metier', d).value });
  });
  const traiter = rows => { aImporter = analyser(rows); message = ''; rendre(); };
  $('#fichier').onchange = e => { const f = e.target.files[0]; if (f) lireFichier(f).then(traiter, () => { message = 'Fichier illisible. Enregistrez-le au format .xlsx ou .csv.'; rendre(); }); };
  $('#analyser').onclick = () => traiter(lireTexte($('#colle').value));
  if ($('#annuler')) $('#annuler').onclick = () => { aImporter = null; rendre(); };
  if ($('#importer')) $('#importer').onclick = () => appel('casImporter', { lignes: a.cas }).then(r => {
    if (r) { aImporter = null; rendre(); alert(`${r.ajoutes} ajout(s), ${r.misAJour} mise(s) à jour.`); } });
  const zp = $('#prompt');
  zp.value = PROMPT_CAS.replace('{{CODE}}', prochainCode());
  $('#voir-prompt').onclick = () => { zp.hidden = !zp.hidden; $('#voir-prompt').textContent = zp.hidden ? 'Voir le prompt' : 'Masquer le prompt'; };
  $('#copier-prompt').onclick = e => navigator.clipboard.writeText(zp.value).then(() => e.target.textContent = 'Prompt copié',
    () => { zp.hidden = false; zp.select(); alert('Copie automatique impossible : utilisez Ctrl+C.'); });
  $('#exporter').onclick = () => {
    const l = document.createElement('a');
    l.href = URL.createObjectURL(new Blob([versCSV(base.cas)], { type: 'text/csv' })); l.download = 'situations.csv'; l.click();
  };
  zone.querySelectorAll('[data-suppr]').forEach(b => b.onclick = () => { if (confirm('Supprimer ' + b.dataset.suppr + ' de la base ?')) appel('casSupprimer', { code: b.dataset.suppr }); });
}

document.querySelectorAll('[data-vue]').forEach(b => b.onclick = () => { vue = b.dataset.vue; message = ''; rendre(); });
$('#sortir').onclick = () => { cle = ''; sessionStorage.removeItem('cle'); rendre(); };
setInterval(() => {
  const s = vue === 'animer' && cle ? session() : null;
  if ($('#temps')) $('#temps').textContent = s ? chronoTexte(s.phase, +s.fin_phase) : '';
}, 500);
if (cle) appel('etat'); else rendre();
