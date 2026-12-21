#!/usr/bin/env node
// ──────────────────────────────────────────────────────────────────────────
// botw-sync — le serveur de l'Armurerie d'Hyrule sur le PC.
//
//   node botw-sync.mjs
//
// Il fait deux choses, et rien d'autre :
//   • il sert l'application (le dossier www/), pour que le hub l'affiche et
//     que le téléphone l'installe depuis le PC ;
//   • il garde un seul botw-donnees.json que tous les appareils fusionnent
//     (pièces trouvées, améliorations, pièces suivies, sets cachés,
//     matériaux, sanctuaires cochés, réglages partagés).
//
// Aucune dépendance : Node 18+ suffit. Rien ne sort du réseau de la maison.
// ──────────────────────────────────────────────────────────────────────────

import http from 'node:http';
import https from 'node:https';
import { createHash } from 'node:crypto';
import { readFile, writeFile, rename, mkdir, readdir, unlink, stat } from 'node:fs/promises';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { networkInterfaces, hostname } from 'node:os';
import { dirname, join, resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE       = dirname(fileURLToPath(import.meta.url));
const WWW        = join(HERE, 'www');
const PORT       = Number(process.env.PORT || 8798);
const HTTPS_PORT = PORT + 1;
const DATA       = resolve(process.env.BOTW_DATA || join(HERE, 'botw-donnees.json'));
const BACKUPS    = join(dirname(DATA), 'botw-copies');
const KEEP       = 30;
const MAX_BODY   = 4 * 1024 * 1024;
const APPNAME    = 'botw';
const QUIET      = process.env.BOTW_QUIET === '1';
const log  = (...a) => { if(!QUIET) console.log(...a); };
const warn = (...a) => { if(!QUIET) console.warn(...a); };
const heure = () => new Date().toLocaleTimeString('fr-FR');

// ── écriture sûre ────────────────────────────────────────────────────────
// À côté puis renommé : une coupure ne laisse jamais un fichier à moitié écrit.
async function writeAtomic(file, text){
  const tmp = file + '.tmp-' + process.pid;
  await writeFile(tmp, text, 'utf8');
  await rename(tmp, file);
}

// Une copie horodatée avant chaque écrasement, trente en tout. Les appareils
// n'écrivent QUE s'ils ont du neuf : sinon la synchro des 45 secondes ferait
// tourner tout l'historique en vingt minutes.
async function keepBackup(){
  if(!existsSync(DATA)) return;
  try{
    await mkdir(BACKUPS, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    await writeFile(join(BACKUPS, `donnees-${stamp}.json`), await readFile(DATA, 'utf8'), 'utf8');
    const files = (await readdir(BACKUPS)).filter(f => f.endsWith('.json')).sort();
    for(const old of files.slice(0, Math.max(0, files.length - KEEP)))
      await unlink(join(BACKUPS, old)).catch(() => {});
  }catch(err){ warn('  ! copie impossible :', err.message); }
}

// ── le certificat : celui de noter ───────────────────────────────────────
// Une application ne s'installe que sur une adresse sûre, donc en https.
// Celle de noter est déjà acceptée sur le téléphone, et son certificat couvre
// les adresses du PC (pas ses ports). On le relit, sans rien y écrire.
function dossierCert(){
  const essais = [];
  if(process.env.BOTW_CERT) essais.push(resolve(process.env.BOTW_CERT));
  essais.push(join(HERE, 'noter-cert'), join(HERE, '..', 'noter-cert'),
              join(HERE, '..', 'noter', 'noter-cert'));
  for(const d of essais){
    try{ if(statSync(join(d, 'server.crt')).size && statSync(join(d, 'server.key')).size) return d; }catch{}
  }
  return null;
}
function litCert(d){
  return { cert: readFileSync(join(d, 'server.crt'), 'utf8'),
           key:  readFileSync(join(d, 'server.key'), 'utf8'),
           quand: statSync(join(d, 'server.crt')).mtimeMs };
}

// ── les fichiers de l'application ────────────────────────────────────────
// Seulement le dossier www/, et seulement des types connus : le serveur, ses
// données, ses copies, les outils et le .git ne sont jamais servis.
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};
function fichierPermis(chemin){
  let rel;
  try{ rel = decodeURIComponent(chemin).replace(/^\/+/, ''); }catch{ return null; }
  if(rel === '') rel = 'index.html';
  if(rel.includes('\0') || rel.includes('\\')) return null;
  if(rel.split('/').some(p => p === '..' || p === '' || p.startsWith('.'))) return null;
  if(!TYPES[extname(rel).toLowerCase()]) return null;
  const abs = resolve(WWW, rel);
  if(!abs.startsWith(WWW + sep)) return null;
  return abs;
}

// La version de l'appli : la date du plus récent de index.html et de
// sw-manifest.js (que l'outil de build refait à chaque changement de fichier).
// L'appli la compare à la sienne et propose « Recharger » quand le PC a plus neuf.
async function appBuild(){
  try{
    let m = 0;
    for(const f of ['index.html', 'sw-manifest.js']){ try{ m = Math.max(m, (await stat(join(WWW, f))).mtimeMs); }catch{} }
    if(!m) return 'inconnue';
    const d = new Date(m);
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }catch{ return 'inconnue'; }
}

const ENTETES = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, If-Match, If-None-Match',
  'Access-Control-Expose-Headers': 'ETag',
  'Access-Control-Max-Age': '600',
  'Access-Control-Allow-Private-Network': 'true',
};
function send(res, code, body, type = 'application/json; charset=utf-8', extra = {}){
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', ...ENTETES, ...extra });
  res.end(body);
}
const json = (res, code, o, extra) => send(res, code, JSON.stringify(o), undefined, extra);

function readBody(req, max){
  return new Promise((ok, ko) => {
    let size = 0; const parts = [];
    req.on('data', c => {
      size += c.length;
      if(size > max){ ko(Object.assign(new Error('trop volumineux'), { code: 413 })); req.destroy(); return; }
      parts.push(c);
    });
    req.on('end', () => ok(Buffer.concat(parts)));
    req.on('error', ko);
  });
}

// ── les données ──────────────────────────────────────────────────────────
// Le serveur ne fusionne rien : chaque appareil fusionne le distant avec ce
// qu'il a, puis renvoie le tout. Le serveur vérifie la forme (un JSON valide
// mais étranger écraserait tout) et refuse une écriture faite sur une version
// périmée (If-Match) : le second appareil refusionne et réessaie.
let etag = null;
let docCourant = null;
const empreinte = text => '"' + createHash('sha1').update(text).digest('hex').slice(0, 20) + '"';

async function chargeDonnees(){
  try{
    const text = await readFile(DATA, 'utf8');
    etag = empreinte(text);
    try{ docCourant = JSON.parse(text); }catch{ docCourant = null; }
  }catch{ etag = null; docCourant = null; }
}

const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
function ressembleAArmurerie(o){
  if(!isObj(o)) return 'ce n\'est pas un objet';
  if(o._app !== APPNAME) return o._app ? `ces données viennent de « ${o._app} »` : 'il manque la marque de l\'Armurerie';
  if(!isObj(o.rec)) return 'il manque les enregistrements';
  if(!isObj(o.t)) return 'il manque les dates';
  if(o.gone != null && !isObj(o.gone)) return 'les suppressions sont mal formées';
  const n = Object.keys(o.rec).length + Object.keys(o.gone || {}).length;
  if(n > 50000) return `trop d'enregistrements (${n})`;
  for(const k of Object.keys(o.rec)) if(k.length > 200 || !k.includes('/')) return `clé invalide : ${k.slice(0, 40)}`;
  return null;
}
// Les clés : « profil/p2 » pour un utilisateur, « p2/found/<pièce> » pour ce
// qu'il a (et « found/<pièce> », sans utilisateur, dans le format d'avant).
function compte(o){
  let pieces = 0, faits = 0, profils = 0;
  for(const k of Object.keys(o.rec || {})){
    const p = k.split('/');
    if(p[0] === 'profil'){ profils++; continue; }
    const coll = /^p\d$/.test(p[0]) ? p[1] : p[0];
    if(coll === 'found') pieces++;
    else if(coll === 'done') faits++;
  }
  return { pieces, faits, profils };
}
const unOuPlus = (n, un, plus) => `${n} ${n === 1 ? un : plus}`;

// Une écriture à la fois : la vérification de version et l'écriture ne
// doivent pas se croiser entre deux requêtes.
let file = Promise.resolve();
const enFile = f => (file = file.then(f, f));

// ── le serveur ───────────────────────────────────────────────────────────
async function poigne(req, res){
  let url;
  try{ url = new URL(req.url, 'http://localhost'); }catch{ return send(res, 400, '{"error":"adresse invalide"}'); }
  const path = url.pathname;

  if(req.method === 'OPTIONS'){
    const want = req.headers['access-control-request-headers'];
    return send(res, 204, '', 'text/plain', want ? { 'Access-Control-Allow-Headers': want } : {});
  }

  if(path === '/health'){
    const secure = !!req.socket.encrypted;
    return json(res, 200, {
      ok: true, app: APPNAME, name: hostname(), secure, build: await appBuild(),
      donnees: !!etag, addresses: adresses(secure), https: adresses(true),
    });
  }

  if(path === '/donnees'){
    if(req.method === 'GET'){
      if(!etag) return json(res, 404, { error: 'aucune donnée encore' });
      if(req.headers['if-none-match'] === etag) return send(res, 304, '', 'text/plain', { ETag: etag });
      try{ return send(res, 200, await readFile(DATA, 'utf8'), undefined, { ETag: etag }); }
      catch(err){ return json(res, 500, { error: err.message }); }
    }
    if(req.method === 'PUT'){
      let text;
      try{ text = (await readBody(req, MAX_BODY)).toString('utf8'); }
      catch(err){ return json(res, err.code === 413 ? 413 : 400, { error: err.message }); }
      let o;
      try{ o = JSON.parse(text); }catch{ return json(res, 400, { error: 'JSON invalide' }); }
      const why = ressembleAArmurerie(o);
      if(why) return json(res, 400, { error: why });
      return enFile(async () => {
        const veut = req.headers['if-match'];
        // « * » : seulement si le fichier n'existe pas encore.
        if(veut && (veut === '*' ? !!etag : veut !== etag))
          return json(res, 412, { error: 'les données ont changé entre-temps', etag });
        try{
          const out = JSON.stringify(o);
          await keepBackup();
          await writeAtomic(DATA, out);
          etag = empreinte(out); docCourant = o;
          const n = compte(o);
          log(`  ← ${heure()}  ${unOuPlus(n.pieces, 'pièce trouvée', 'pièces trouvées')}, ${unOuPlus(n.faits, 'lieu coché', 'lieux cochés')}, ${unOuPlus(n.profils, 'utilisateur', 'utilisateurs')}${o.by ? '  (' + String(o.by).slice(0, 24) + ')' : ''}`);
          return json(res, 200, { ok: true, etag, ...n }, { ETag: etag });
        }catch(err){ return json(res, 500, { error: err.message }); }
      });
    }
    return json(res, 405, { error: 'méthode non permise' });
  }

  // ── l'application ──
  if(req.method === 'GET' || req.method === 'HEAD'){
    const f = fichierPermis(path);
    if(f){
      try{
        let body = await readFile(f);
        const type = TYPES[extname(f).toLowerCase()] || 'application/octet-stream';
        // La page dit à l'appli qu'elle vient du PC : la synchro s'allume.
        if(f === join(WWW, 'index.html'))
          body = body.toString('utf8').replace('content="__BUILD__"', 'content="' + await appBuild() + '"');
        // Les tuiles de la carte et les polices ne changent pas : le navigateur
        // peut les garder. Le reste passe toujours par le disque — le service
        // worker s'occupe du hors réseau.
        const fixe = f.startsWith(join(WWW, 'tiles') + sep) || f.startsWith(join(WWW, 'fonts') + sep);
        return send(res, 200, req.method === 'HEAD' ? '' : body, type, { 'Cache-Control': fixe ? 'public, max-age=604800' : 'no-cache' });
      }catch{ return json(res, 404, { error: 'fichier introuvable' }); }
    }
  }
  return json(res, 404, { error: 'introuvable' });
}

function lanAddresses(){
  const out = [];
  for(const list of Object.values(networkInterfaces() || {}))
    for(const ni of list || [])
      if(ni.family === 'IPv4' && !ni.internal) out.push(ni.address);
  return out;
}
function adresses(secure){
  return lanAddresses().map(h => secure ? `https://${h}:${HTTPS_PORT}` : `http://${h}:${PORT}`);
}

const handler = (req, res) => poigne(req, res).catch(err => {
  try{ json(res, 500, { error: err.message }); }catch{}
});
const server = http.createServer(handler);

server.on('error', err => {
  if(err.code === 'EADDRINUSE') console.error(`\n  Le port ${PORT} est déjà pris : l'Armurerie tourne sans doute déjà.\n`);
  else console.error('\n  ', err.message, '\n');
  process.exit(1);
});

if(!existsSync(join(WWW, 'index.html'))){
  console.error(`\n  Le dossier de l'appli est introuvable : ${WWW}\n`);
  process.exit(1);
}

await chargeDonnees();
server.listen(PORT, '0.0.0.0', () => {
  const n = docCourant ? compte(docCourant) : null;
  log('\n  botw-sync — l\'Armurerie d\'Hyrule sur le PC');
  log('  ' + '─'.repeat(52));
  log(`  données    ${DATA}${n ? `  (${unOuPlus(n.pieces, 'pièce trouvée', 'pièces trouvées')}, ${unOuPlus(n.faits, 'lieu coché', 'lieux cochés')}, ${unOuPlus(n.profils, 'utilisateur', 'utilisateurs')})` : '  (nouveau)'}`);
  log(`  copies     ${BACKUPS}  (${KEEP} dernières)`);

  const d = dossierCert();
  let sur = false;
  if(d){
    try{
      const c = litCert(d);
      const secure = https.createServer({ key: c.key, cert: c.cert }, handler);
      secure.on('error', e => warn(`  ! https (${HTTPS_PORT}) indisponible :`, e.message));
      secure.listen(HTTPS_PORT, '0.0.0.0');
      sur = true;
      // noter refait son certificat quand les adresses du PC changent ou
      // qu'il approche de sa fin : on le recharge sans redémarrer.
      const veille = setInterval(() => {
        try{
          const nv = litCert(d);
          if(nv.quand !== c.quand){ secure.setSecureContext({ key: nv.key, cert: nv.cert }); c.quand = nv.quand; log('  certificat rechargé'); }
        }catch{}
      }, 3600 * 1000);
      veille.unref();
      log(`  certificat ${d}  (celui de noter, en lecture seule)`);
    }catch(err){ warn('  ! certificat de noter illisible :', err.message); }
  }else warn('  ! certificat de noter introuvable : pas de https, donc pas d\'installation sur le téléphone');

  log('');
  log('  SUR CE PC');
  log(`      http://localhost:${PORT}`);
  if(sur){
    log('  TÉLÉPHONE ET HUB  (application installable)');
    adresses(true).forEach(u => log(`      ${u}`));
  }
  log('');
  log('  Laisse cette fenêtre ouverte. Ctrl+C pour arrêter.\n');
});

for(const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(0));
