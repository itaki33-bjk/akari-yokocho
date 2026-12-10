<?php
/**
 * Örnek yapılandırma — bu dosyayı sunucuda `config.php` olarak kopyalayıp değerleri değiştir.
 * config.php ASLA repoya girmez (.gitignore).
 */

/* Kullanıcı kimliklerini özetlemek için tuz: 40+ rastgele karakter. */
$SALT = 'BURAYA-40-KARAKTERLIK-RASTGELE-BIR-TUZ-YAZ';

/* Rapor PIN'i: report.php?pin=... ve stats.php?pin=... için. */
$PIN = 'BURAYA-6-10-HANELI-PIN';

/* Oyunun yayındaki adresi (CORS). */
$ALLOWED_ORIGIN = 'https://itaki33-bjk.github.io';

/* Aynı IP'den dakikada en fazla istek (kaza/spam koruması). */
$MAX_PER_MINUTE = 120;
