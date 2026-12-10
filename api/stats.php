<?php
/** Akari Yokocho — JSON istatistik: GET /api/stats.php?pin=XXXX */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$configFile = __DIR__ . '/config.php';
if (!is_file($configFile)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'config.php yok'], JSON_UNESCAPED_UNICODE);
    exit;
}
require $configFile;
require __DIR__ . '/lib.php';

yoko_require_pin($PIN);

$stats = yoko_compute_stats(__DIR__ . '/data');
echo json_encode(['ok' => true] + $stats, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
