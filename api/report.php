<?php
/** Akari Yokocho — okunur rapor: GET /api/report.php?pin=XXXX */
declare(strict_types=1);

$configFile = __DIR__ . '/config.php';
if (!is_file($configFile)) {
    http_response_code(500);
    exit('config.php yok');
}
require $configFile;
require __DIR__ . '/lib.php';

yoko_require_pin($PIN);
$stats = yoko_compute_stats(__DIR__ . '/data');

function h($v): string { return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8'); }
$t = $stats['totals'];
?>
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Akari Yokocho — ölçüm</title>
<style>
  body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background:#fff6e8; color:#3b2a26; margin:0; padding:24px; }
  h1 { font-size:20px; margin:0 0 4px; }
  p.sub { margin:0 0 20px; color:#7a5a44; font-size:13px; }
  .cards { display:flex; gap:12px; flex-wrap:wrap; margin-bottom:22px; }
  .card { background:#fff; border:1px solid #eedcc4; border-radius:12px; padding:12px 16px; min-width:120px; }
  .card b { display:block; font-size:22px; }
  .card span { font-size:11px; color:#7a5a44; text-transform:uppercase; letter-spacing:.06em; }
  table { border-collapse:collapse; width:100%; background:#fff; border:1px solid #eedcc4; border-radius:12px; overflow:hidden; margin-bottom:26px; }
  th, td { padding:8px 10px; font-size:12px; text-align:right; border-bottom:1px solid #f4e8d6; }
  th:first-child, td:first-child { text-align:left; }
  th { background:#fdf1e0; font-size:10px; text-transform:uppercase; letter-spacing:.06em; color:#7a5a44; }
  tr:last-child td { border-bottom:0; }
  .muted { color:#9a8069; font-size:11px; }
  .ok { color:#2f7d4f; font-weight:700; }
</style>
</head>
<body>
<h1>灯り横丁 — Akari Yokocho · ölçüm</h1>
<p class="sub">Oluşturma: <?= h($stats['generated_at']) ?> · kişisel veri yok (kullanıcı kimlikleri tuzlu SHA-256, IP saklanmaz)</p>

<div class="cards">
  <div class="card"><span>Toplam oyuncu</span><b><?= h($t['users']) ?></b></div>
  <div class="card"><span>Oturum</span><b><?= h($t['sessions']) ?></b></div>
  <div class="card"><span>Olay</span><b><?= h($t['events']) ?></b></div>
  <div class="card"><span>Gün</span><b><?= h($t['days']) ?></b></div>
</div>

<h2 style="font-size:14px;margin:0 0 8px;">Günlük</h2>
<table>
  <tr><th>Gün (UTC)</th><th>Oyuncu</th><th>Yeni</th><th>Oturum</th><th>Birleşme</th><th>Sipariş</th><th>Görev</th><th>Kart</th><th>Onarım</th><th>Paylaşım</th></tr>
  <?php foreach ($stats['days'] as $d): ?>
  <tr>
    <td><?= h($d['date']) ?></td>
    <td><?= h($d['users']) ?></td>
    <td><?= h($d['newUsers']) ?></td>
    <td><?= h($d['sessions']) ?></td>
    <td><?= h($d['merges']) ?></td>
    <td><?= h($d['orders']) ?></td>
    <td><?= h($d['quests']) ?></td>
    <td><?= h($d['cards']) ?></td>
    <td><?= h($d['streets']) ?></td>
    <td><?= h($d['shares']) ?></td>
  </tr>
  <?php endforeach; ?>
  <?php if (!$stats['days']): ?>
  <tr><td colspan="10" class="muted">Henüz olay yok.</td></tr>
  <?php endif; ?>
</table>

<h2 style="font-size:14px;margin:0 0 8px;">Tutundurma (kohort)</h2>
<table>
  <tr><th>Kohort</th><th>Oyuncu</th><th>D1</th><th>D1 %</th><th>D7</th><th>D7 %</th></tr>
  <?php foreach ($stats['retention'] as $r): ?>
  <tr>
    <td><?= h($r['cohort']) ?></td>
    <td><?= h($r['size']) ?></td>
    <td><?= h($r['d1']) ?><?= $r['d1final'] ? ' <span class="ok">✓</span>' : ' <span class="muted">(sürüyor)</span>' ?></td>
    <td><?= h($r['d1pct']) ?></td>
    <td><?= h($r['d7']) ?><?= $r['d7final'] ? ' <span class="ok">✓</span>' : ' <span class="muted">(sürüyor)</span>' ?></td>
    <td><?= h($r['d7pct']) ?></td>
  </tr>
  <?php endforeach; ?>
  <?php if (!$stats['retention']): ?>
  <tr><td colspan="6" class="muted">Henüz kohort yok.</td></tr>
  <?php endif; ?>
</table>

<p class="muted">Ölçüt: D1 ≥ %30 ve D7 ≥ %10 ise içerik/pazarlama bütçesini büyüt (bkz. GLOBAL-EN-PLAN.md).</p>
</body>
</html>
