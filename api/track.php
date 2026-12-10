<?php
/**
 * Akari Yokocho — olay kaydı (cPanel / PHP 8+)
 *
 * POST /api/track.php
 * Body (JSON, en fazla 4 KB):
 *   { "uid": "telegram-12345" | "", "event": "session|merge|order|quest|card|street|share",
 *     "lang": "ja|en|tr", "v": 2 }
 *
 * Kişisel veri saklanmaz: uid SHA-256 + tuz ile özetlenir, IP saklanmaz.
 * Kayıt: api/data/YYYY-MM-DD.ndjson (günlük dosya, flock ile yazılır).
 */

declare(strict_types=1);

$config = __DIR__ . '/config.php';
if (!is_file($config)) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'config.php yok']);
    exit;
}
require $config; // $SALT, $ALLOWED_ORIGIN, $MAX_PER_MINUTE

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: ' . $ALLOWED_ORIGIN);
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Cache-Control: no-store');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'POST gerekli']);
    exit;
}

$raw = file_get_contents('php://input', false, null, 0, 4096);
if ($raw === false || $raw === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'boş gövde']);
    exit;
}

$data = json_decode($raw, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'geçersiz json']);
    exit;
}

$allowedEvents = ['session', 'merge', 'order', 'quest', 'card', 'street', 'share'];
$event = isset($data['event']) ? (string) $data['event'] : '';
if (!in_array($event, $allowedEvents, true)) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'bilinmeyen olay']);
    exit;
}

$lang = isset($data['lang']) ? (string) $data['lang'] : 'en';
if (!in_array($lang, ['ja', 'en', 'tr'], true)) {
    $lang = 'en';
}

$uidRaw = isset($data['uid']) ? substr((string) $data['uid'], 0, 64) : '';
$uid = $uidRaw === '' ? '' : substr(hash('sha256', $SALT . $uidRaw), 0, 16);
$ipHash = substr(hash('sha256', $SALT . ($_SERVER['REMOTE_ADDR'] ?? '')), 0, 12);

$dataDir = __DIR__ . '/data';
if (!is_dir($dataDir) && !mkdir($dataDir, 0755, true) && !is_dir($dataDir)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'data klasörü açılamadı']);
    exit;
}

/* Dakikada en fazla N istek (IP özeti başına) — spam/kaza koruması. */
$guardFile = $dataDir . '/.guard-' . $ipHash;
$now = time();
$fp = @fopen($guardFile, 'c+');
if ($fp !== false) {
    if (flock($fp, LOCK_EX)) {
        $content = stream_get_contents($fp);
        $state = json_decode($content ?: '', true);
        if (!is_array($state)) {
            $state = ['window' => $now, 'count' => 0];
        }
        if ($now - (int) $state['window'] >= 60) {
            $state = ['window' => $now, 'count' => 0];
        }
        $state['count'] = (int) $state['count'] + 1;
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($state));
        fflush($fp);
        flock($fp, LOCK_UN);
        $over = $state['count'] > $MAX_PER_MINUTE;
    } else {
        $over = false;
    }
    fclose($fp);
} else {
    $over = false;
}

if ($over) {
    http_response_code(429);
    echo json_encode(['ok' => false, 'error' => 'çok sık']);
    exit;
}

$record = [
    'ts' => $now,
    'e' => $event,
    'u' => $uid,
    'ip' => $ipHash,
    'l' => $lang,
    'v' => isset($data['v']) ? (int) $data['v'] : 2,
];

$file = $dataDir . '/' . gmdate('Y-m-d') . '.ndjson';
$ok = @file_put_contents($file, json_encode($record, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
if ($ok === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'yazılamadı']);
    exit;
}

echo json_encode(['ok' => true]);
