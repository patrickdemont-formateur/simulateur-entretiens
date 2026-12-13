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
const alerte = () => message ? `<p class="erreur">${esc(message)}</p>` : '';

function rendre() {
  $('#nav').hidden = !cle;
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

const choixCas = sel => base.cas.map(c => `<label class="coche"><input type="checkbox" value="${esc(c.code)}" ${sel.includes(c.code) ? 'checked' : ''}>
  <span><strong>${esc(c.code)}</strong> · ${esc(c.type)} · ${esc(c.titre)}</span></label>`).join('') || '<p class="note">Importez d\'abord des situations (onglet « Base de situations »).</p>';
const coches = el => [...el.querySelectorAll('input[type=checkbox]:checked')].map(i => i.value);

function vueSessions() {
  zone.innerHTML = alerte() + `<div class="carte"><h2>Nouvelle session</h2>
    <p><input id="nom" placeholder="Nom de la session (ex. Jour 2 - décembre)" maxlength="80"></p>
    <div id="choix">${choixCas(base.cas.map(c => c.code))}</div><p><button id="creer">Créer la session</button></p></div>
    <div class="carte"><h2>Sessions</h2>${base.sessions.slice().reverse().map(s => `<div class="ligne" data-id="${esc(s.id)}">
      <div class="rang"><strong>${esc(s.nom)}</strong><span class="note">${s.statut === 'ouverte' ? 'ouverte' : 'clôturée'} · ${codes(s).length} situation(s)</span>
      <span class="pousse rang"><button data-a="animer" ${s.statut !== 'ouverte' ? 'disabled' : ''}>Animer</button>
      <button class="clair" data-a="modifier">Modifier</button><button class="clair" data-a="dupliquer">Dupliquer</button>
      <button class="clair" data-a="statut">${s.statut === 'ouverte' ? 'Clôturer' : 'Rouvrir'}</button><button class="danger" data-a="supprimer">Supprimer</button></span></div>
      <div class="edition" hidden></div></div>`).join('') || '<p class="note">Aucune session.</p>'}</div>`;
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
      $('.ok', e).onclick = () => appel('sessionModifier', { id, nom: $('.n', e).value, cas: coches(e) });
    }
  });
}

/* ---------- Animation ---------- */
function bandeau(lance, chronoActif) {
  const etapes = ['Fixer les rôles', 'Afficher les QR codes', 'Choisir la situation', 'Envoyer sur les téléphones', 'Lancer le chrono', 'Débriefer'];
  const ici = !lance ? [0, 1, 2, 3] : !chronoActif ? [4] : chronoActif === 'debrief' ? [5] : [4];
  return `<ol class="etapes" aria-label="Déroulement d'une situation">${etapes.map((e, i) => `<li class="${ici.includes(i) ? 'ici' : ''}">${e}</li>`).join('')}</ol>
    <p class="note rappel">Changement de rôle : retirez la situation, réaffichez les QR codes, puis envoyez la suivante.</p>`;
}
function blocs(c) {
  return `<div class="carte"><h3>Contexte commun</h3>${puces(c.socle)}</div>
    <div class="grille2">
    <div class="carte prive" style="--role:var(--manager)"><h3>Informations du manager</h3>${puces(c.info_manager)}</div>
    <div class="carte prive" style="--role:var(--collaborateur)"><h3>Informations du collaborateur</h3>${puces(c.info_collaborateur)}
      ${c.evolutions ? '<h3 style="margin-top:12px">Évolution de l\'attitude</h3>' + regles(c.evolutions) : ''}
      ${c.rebondissement ? '<h3 style="margin-top:12px">Rebondissement</h3>' + puces(c.rebondissement) : ''}</div>
    <div class="carte"><h3>Questions de débriefing</h3>${puces(c.questions_debrief)}</div>
    <div class="carte"><h3>Points d'observation</h3>${puces(c.points_observation)}</div></div>`;
}

function vueAnimer() {
  const s = session(), liste = codes(s), c = cas(apercu) || cas(liste[0]);
  const lance = c && s.cas_actif === c.code;
  const dur = c ? { prep: +c.duree_prep || 5, entretien: +c.duree_entretien || 15, debrief: +c.duree_debrief || 10 } : {};
  zone.innerHTML = alerte() + `<div class="carte"><div class="rang"><button class="clair" id="retour">← Sessions</button><strong>${esc(s.nom)}</strong>
      <span class="pousse rang"><button id="qr">QR codes en plein écran</button><button class="clair" id="imprimer">Imprimer les fiches</button></span></div></div>
    ${bandeau(s.cas_actif, s.phase)}
    <div class="carte"><h2>Situations</h2><div class="rang">${liste.map(k => `<button data-voir="${esc(k)}" class="${c && c.code === k ? '' : 'clair'}">${esc(k)}${s.cas_actif === k ? ' ● en cours' : ''}</button>`).join('')}</div></div>` +
    (c ? `<div class="carte"><h2>${esc(c.type)} · ${esc(c.titre)}</h2><div class="rang">
        ${lance ? '<button class="clair" id="attente">Retirer des téléphones</button>' : '<button class="actif" id="lancer">Envoyer sur les téléphones</button>'}
        ${lance ? Object.keys(PHASES).map(p => `<button data-phase="${p}" class="${s.phase === p ? '' : 'clair'}">${PHASES[p]} (${dur[p]} min)</button>`).join('') + '<button class="clair" id="stop">Arrêter le chrono</button>' : ''}
        ${lance && c.rebondissement ? `<button class="${s.rebond === '1' ? 'clair' : 'actif'}" id="rebond">${s.rebond === '1' ? 'Retirer le rebondissement' : 'Révéler le rebondissement'}</button>` : ''}
      </div></div>${blocs(c)}` : '<div class="carte">Aucune situation dans cette session.</div>');
  const id = s.id;
  $('#retour').onclick = () => { vue = 'sessions'; rendre(); };
  $('#qr').onclick = async () => {
    // un participant qui change de rôle ne doit pas lire la fiche de la situation encore en cours
    if (s.cas_actif && confirm('Une situation est encore sur les téléphones.\n\nOK : la retirer, puis afficher les QR codes (changement de rôle).\nAnnuler : la laisser (un participant arrive en retard).')) {
      if (!await appel('piloter', { id, casActif: '' })) return;
    }
    projeter(session());
  };
  $('#imprimer').onclick = () => imprimer(liste);
  zone.querySelectorAll('[data-voir]').forEach(b => b.onclick = () => { apercu = b.dataset.voir; rendre(); });
  zone.querySelectorAll('[data-phase]').forEach(b => b.onclick = () => appel('piloter', { id, phase: b.dataset.phase, minutes: dur[b.dataset.phase] }));
  if ($('#lancer')) $('#lancer').onclick = () => appel('piloter', { id, casActif: c.code });
  if ($('#attente')) $('#attente').onclick = () => appel('piloter', { id, casActif: '' });
  if ($('#stop')) $('#stop').onclick = () => appel('piloter', { id, phase: '' });
  if ($('#rebond')) $('#rebond').onclick = () => appel('piloter', { id, rebond: s.rebond !== '1' });
}

function lien(jeton) { return new URL('fiche.html?t=' + jeton, location.href).href; }
function projeter(s) {
  const d = document.createElement('div'); d.className = 'projection';
  d.innerHTML = '<h2>Choisissez votre rôle et scannez son QR code</h2><div class="qrs">' +
    [['Manager','manager'],['Collaborateur','collaborateur'],['Observateur','observateur']].map(([n, r]) => {
      const q = qrcode(0, 'M'); q.addData(lien(s['jeton_' + r])); q.make();
      return `<div class="qr" style="--role:var(--${r})"><h3>${n}</h3><img alt="QR code ${n}" src="${q.createDataURL(8, 16)}"><button class="clair" data-l="${esc(lien(s['jeton_' + r]))}">Copier le lien</button></div>`;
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
      (a.cas.length ? `<table><tr><th>Code</th><th>Titre</th><th>Action</th></tr>${a.cas.map(c => `<tr><td>${esc(c.code)}</td><td>${esc(c.titre)}</td><td>${cas(c.code) ? 'mise à jour' : 'ajout'}</td></tr>`).join('')}</table>
      <p><button class="actif" id="importer">Importer ${a.cas.length} situation(s)</button> <button class="clair" id="annuler">Annuler</button></p>` : '') : ''}</div>
    <div class="carte"><h2>Générer de nouvelles situations avec une IA</h2>
      <p class="note">1. Copiez le prompt et complétez « Ma demande ». 2. Envoyez-le à votre assistant IA. 3. Copiez le bloc obtenu, collez-le ci-dessus, puis « Analyser le collage ». 4. Relisez avant d'animer.</p>
      <div class="rang"><button id="copier-prompt">Copier le prompt</button><button class="clair" id="voir-prompt">Voir le prompt</button></div>
      <textarea id="prompt" rows="18" readonly hidden></textarea></div>
    <div class="carte"><div class="rang"><h2>Situations en base (${base.cas.length})</h2><button class="clair pousse" id="exporter">Exporter en CSV</button></div>
      ${base.cas.map(c => `<details class="ligne"><summary><strong>${esc(c.code)}</strong> · ${esc(c.type)} · ${esc(c.titre)}</summary>${blocs(c)}<p><button class="danger" data-suppr="${esc(c.code)}">Supprimer cette situation</button></p></details>`).join('')}</div>`;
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
  const s = vue === 'animer' && cle ? session() : null, t = s ? chronoTexte(s.phase, +s.fin_phase) : '';
  $('#chrono').hidden = !t; $('#chrono').textContent = t;
}, 500);
if (cle) appel('etat'); else rendre();
