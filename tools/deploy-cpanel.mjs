#!/usr/bin/env node
/* cPanel'e analitik ucunu yükler (curl ile FTP, ek paket gerekmez).
   Kullanım: node tools/deploy-cpanel.mjs [--dry]
   Kimlik dosyası: .cpanel-ftp  (gitignore'da)
     host=ftp.alan-adin.com
     user=cpanel_kullanici
     pass=sifre
     dir=/public_html/akari
     url=https://alan-adin.com/akari        (opsiyonel: yükleme sonrası test) */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const credFile = path.join(root, '.cpanel-ftp');
const dry = process.argv.includes('--dry');

if (!fs.existsSync(credFile)) {
  console.error(`Kimlik dosyası yok: ${credFile}`);
  console.error('İçine şunları yaz: host=..., user=..., pass=..., dir=/public_html/akari');
  process.exit(1);
}

const cfg = Object.fromEntries(
  fs.readFileSync(credFile, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);

for (const key of ['host', 'user', 'pass', 'dir']) {
  if (!cfg[key]) { console.error(`Eksik alan: ${key}`); process.exit(1); }
}

const apiDir = path.join(root, 'api');
const files = [];
function walk(dir, prefix = '') {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (entry.name === 'data') { files.push('data/.htaccess'); continue; }
      walk(path.join(dir, entry.name), rel);
    } else if (entry.name.endsWith('.php') || entry.name === '.htaccess') {
      if (entry.name === 'config.php' && !fs.existsSync(path.join(dir, entry.name))) continue;
      files.push(rel);
    }
  }
}
walk(apiDir);

const remoteDir = cfg.dir.replace(/\/+$/, '');
const base = `ftp://${cfg.host}${remoteDir}`;

console.log(`→ ${cfg.host}${remoteDir}  (${files.length} dosya${dry ? ', dry-run' : ''})`);

let failed = 0;
for (const rel of files) {
  const local = path.join(apiDir, rel);
  if (!fs.existsSync(local)) { console.log(`  ! yok, atlandı: ${rel}`); continue; }
  const target = `${base}/${rel}`;
  if (dry) { console.log(`  · ${rel} → ${target}`); continue; }
  try {
    execFileSync('curl', [
      '-sS', '--fail', '--ftp-create-dirs', '--max-time', '60',
      '--user', `${cfg.user}:${cfg.pass}`,
      '-T', local, target
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    console.log(`  ✓ ${rel}`);
  } catch (err) {
    failed++;
    console.log(`  ✗ ${rel} — ${String(err.stderr || err.message).trim().slice(0, 160)}`);
  }
}

if (dry) process.exit(0);
if (failed) { console.error(`\n${failed} dosya yüklenemedi.`); process.exit(1); }

console.log('\nYükleme tamam. Sırada:');
console.log(`  1) ${remoteDir.replace(/^\/public_html/, '')}/api/config.php oluştur (config.sample.php'den)`);
console.log('  2) api/data klasörüne yazma izni (755/775)');
if (cfg.url) {
  const track = `${cfg.url.replace(/\/+$/, '')}/api/track.php`;
  try {
    const out = execFileSync('curl', [
      '-sS', '--max-time', '20', '-X', 'POST', track,
      '-H', 'Content-Type: application/json',
      '-d', JSON.stringify({ uid: 'deploy-test', event: 'session', lang: 'tr', v: 2 })
    ], { encoding: 'utf8' });
    console.log(`  3) track.php testi → ${out.trim()}`);
  } catch (err) {
    console.log(`  3) track.php testi başarısız: ${String(err.message).slice(0, 120)}`);
  }
}
