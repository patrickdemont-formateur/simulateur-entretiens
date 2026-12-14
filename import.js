// Lecture des fichiers d'import (.xlsx, .csv, ou collage depuis Excel)
const COLONNES = ['code','titre','type','collaborateur','socle','info_manager','info_collaborateur','evolutions',
  'rebondissement','questions_debrief','points_observation','duree_prep','duree_entretien','duree_debrief','metier'];
const OBLIGATOIRES = ['code','titre','socle','info_manager','info_collaborateur'];
const normer = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase().replace(/[\s-]+/g, '_');

function lireTexte(t) {
  t = t.replace(/^﻿/, '');
  const entete = t.split(/\r?\n/)[0];
  const sep = ['\t', ';', ','].sort((a, b) => entete.split(b).length - entete.split(a).length)[0];
  const rows = [[]]; let cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i+1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"' && cell === '') q = true;
    else if (ch === sep) { rows[rows.length-1].push(cell); cell = ''; }
    else if (ch === '\n') { rows[rows.length-1].push(cell); cell = ''; rows.push([]); }
    else if (ch !== '\r') cell += ch;
  }
  rows[rows.length-1].push(cell);
  return rows;
}

async function lireFichier(f) {
  if (/\.xlsx$/i.test(f.name)) {
    const r = await readXlsxFile(f);
    return r.length && r[0] && r[0].data ? r[0].data : r;     // première feuille
  }
  const buf = await f.arrayBuffer();
  let t;
  try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch (e) { t = new TextDecoder('windows-1252').decode(buf); }   // CSV enregistré par Excel
  return lireTexte(t);
}

function analyser(rows) {
  if (!rows.length) return { cas: [], erreurs: ['Aucune donnée.'] };
  const cols = rows[0].map(normer).map(k => k === 'categorie' ? 'metier' : k);
  const manquantes = OBLIGATOIRES.filter(k => !cols.includes(k));
  if (manquantes.length) return { cas: [], erreurs: ['Colonnes manquantes : ' + manquantes.join(', ')] };
  const cas = [], erreurs = [], vus = new Set();
  rows.slice(1).forEach((r, n) => {
    if (r.every(v => v === null || v === undefined || String(v).trim() === '')) return;
    const c = {};
    COLONNES.forEach(k => { const i = cols.indexOf(k); c[k] = i < 0 || r[i] === null || r[i] === undefined ? '' : String(r[i]).trim(); });
    c.code = c.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '-').slice(0, 30);
    const vide = OBLIGATOIRES.filter(k => !c[k]);
    if (vide.length) erreurs.push(`Ligne ${n + 2} : ${vide.join(', ')} vide.`);
    else if (vus.has(c.code)) erreurs.push(`Ligne ${n + 2} : code ${c.code} en double.`);
    else { vus.add(c.code); cas.push(c); }
  });
  return { cas, erreurs };
}

function versCSV(liste) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  return '﻿' + [COLONNES.join(';'), ...liste.map(c => COLONNES.map(k => q(c[k])).join(';'))].join('\r\n');
}
