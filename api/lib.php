<?php
/**
 * Akari Yokocho — analitik yardımcıları (track.php / stats.php / report.php ortak).
 */

declare(strict_types=1);

/** Veri klasöründeki tüm günlük dosyaları tarih sırasıyla döndürür. */
function yoko_data_files(string $dir): array
{
    $files = glob($dir . '/[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9].ndjson') ?: [];
    sort($files, SORT_STRING);
    return $files;
}

/** Olayları okur: [['day'=>..,'e'=>..,'u'=>..,'l'=>..], ...] */
function yoko_read_events(string $dir): array
{
    $events = [];
    foreach (yoko_data_files($dir) as $file) {
        $day = basename($file, '.ndjson');
        $fh = @fopen($file, 'r');
        if (!$fh) {
            continue;
        }
        while (($line = fgets($fh)) !== false) {
            $line = trim($line);
            if ($line === '') {
                continue;
            }
            $row = json_decode($line, true);
            if (!is_array($row) || !isset($row['e'])) {
                continue;
            }
            $events[] = [
                'day' => $day,
                'e' => (string) $row['e'],
                'u' => isset($row['u']) ? (string) $row['u'] : '',
                'l' => isset($row['l']) ? (string) $row['l'] : '',
            ];
        }
        fclose($fh);
    }
    return $events;
}

/**
 * Özet istatistik: günlük kullanıcı/olay sayıları, kohort bazlı D1/D7 tutundurma.
 */
function yoko_compute_stats(string $dir): array
{
    $events = yoko_read_events($dir);

    $days = [];
    $firstSeen = [];
    $seenOn = [];   // uid => [day => true]
    $totalEvents = 0;
    $totalUsers = [];
    $totalSessions = 0;

    foreach ($events as $ev) {
        $day = $ev['day'];
        $totalEvents++;
        if (!isset($days[$day])) {
            $days[$day] = [
                'date' => $day, 'users' => [], 'newUsers' => 0, 'sessions' => 0,
                'merges' => 0, 'orders' => 0, 'quests' => 0, 'cards' => 0,
                'streets' => 0, 'shares' => 0,
            ];
        }
        $u = $ev['u'];
        if ($u !== '') {
            $days[$day]['users'][$u] = true;
            $totalUsers[$u] = true;
            if (!isset($firstSeen[$u]) || $day < $firstSeen[$u]) {
                $firstSeen[$u] = $day;
            }
            $seenOn[$u][$day] = true;
        }
        switch ($ev['e']) {
            case 'session':
                $days[$day]['sessions']++;
                $totalSessions++;
                break;
            case 'merge':
                $days[$day]['merges']++;
                break;
            case 'order':
                $days[$day]['orders']++;
                break;
            case 'quest':
                $days[$day]['quests']++;
                break;
            case 'card':
                $days[$day]['cards']++;
                break;
            case 'street':
                $days[$day]['streets']++;
                break;
            case 'share':
                $days[$day]['shares']++;
                break;
        }
    }

    $cohortSizes = [];
    foreach ($firstSeen as $u => $day) {
        $cohortSizes[$day] = ($cohortSizes[$day] ?? 0) + 1;
    }

    ksort($days);
    $out = [];
    foreach ($days as $date => $row) {
        $newUsers = 0;
        foreach ($cohortSizes as $cDay => $size) {
            if ($cDay === $date) {
                $newUsers = $size;
                break;
            }
        }
        $out[] = [
            'date' => $date,
            'users' => count($row['users']),
            'newUsers' => $newUsers,
            'sessions' => $row['sessions'],
            'merges' => $row['merges'],
            'orders' => $row['orders'],
            'quests' => $row['quests'],
            'cards' => $row['cards'],
            'streets' => $row['streets'],
            'shares' => $row['shares'],
        ];
    }

    /* D1 / D7 — kohort: ilk görülme günü, dönüş: tam N gün sonra */
    $retention = [];
    foreach ($cohortSizes as $cohortDay => $size) {
        if ($size <= 0) {
            continue;
        }
        $t1 = strtotime($cohortDay . ' 00:00:00 UTC');
        $d1Day = gmdate('Y-m-d', $t1 + 86400);
        $d7Day = gmdate('Y-m-d', $t1 + 7 * 86400);
        $d1 = 0;
        $d7 = 0;
        foreach ($seenOn as $u => $map) {
            if (($firstSeen[$u] ?? '') !== $cohortDay) {
                continue;
            }
            if (isset($map[$d1Day])) {
                $d1++;
            }
            if (isset($map[$d7Day])) {
                $d7++;
            }
        }
        $lastDay = gmdate('Y-m-d');
        $retention[] = [
            'cohort' => $cohortDay,
            'size' => $size,
            'd1' => $d1,
            'd1pct' => round($d1 / $size * 100, 1),
            'd7' => $d7,
            'd7pct' => round($d7 / $size * 100, 1),
            'd1final' => $d1Day <= $lastDay,
            'd7final' => $d7Day <= $lastDay,
        ];
    }

    return [
        'generated_at' => gmdate('c'),
        'totals' => [
            'users' => count($totalUsers),
            'sessions' => $totalSessions,
            'events' => $totalEvents,
            'days' => count($out),
        ],
        'days' => $out,
        'retention' => $retention,
    ];
}

/** PIN kontrolü — yanlışsa 403 döndürüp çıkar. */
function yoko_require_pin(string $pin): void
{
    $given = isset($_GET['pin']) ? (string) $_GET['pin'] : '';
    if ($pin === '' || !hash_equals($pin, $given)) {
        http_response_code(403);
        header('Content-Type: text/plain; charset=utf-8');
        echo "403 — pin gerekli (?pin=...)";
        exit;
    }
}
