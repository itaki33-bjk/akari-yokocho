# Ölçüm ucu — cPanel (PHP) kurulumu

Amaç: kim kaç kez açtı, **D1/D7 tutundurma**, hangi kanal oyuncu getirdi. Kişisel veri yok:
Telegram kullanıcı kimliği **tuzlu SHA-256** olarak saklanır, IP saklanmaz, çerez yok.

## 1) Sunucuya yükle

cPanel → File Manager → örn. `public_html/akari/api/` klasörü:

```
api/
├── track.php          olay kaydı (POST)
├── stats.php          JSON istatistik  (?pin=...)
├── report.php         okunur rapor     (?pin=...)
├── lib.php            ortak hesaplama
├── config.sample.php  örnek yapılandırma
├── config.php         ← SEN oluşturacaksın (repoda yok)
├── .htaccess          ndjson + config koruması
└── data/              olay dosyaları (yazılabilir olmalı)
    └── .htaccess
```

`api/data` izni **755** (bazı cPanel'lerde 775). Yazma testi: `track.php` ilk olayda dosyayı kendisi oluşturur.

## 2) config.php

`config.sample.php`'yi `config.php` olarak kopyala, değerleri değiştir:

```php
$SALT = 'en-az-40-karakterlik-rastgele-tuz';
$PIN  = 'istedigin-pin';
$ALLOWED_ORIGIN = 'https://itaki33-bjk.github.io';
$MAX_PER_MINUTE = 120;
```

## 3) Oyunu uca bağla

`js/analytics.js` içindeki `ENDPOINT` değerini doldur:

```js
var ENDPOINT = 'https://alan-adin.com/akari/api/track.php';
```

Commit + push → GitHub Pages ~1 dk içinde yayına alır.

## 4) Doğrula

```bash
# olay gönder
curl -s -X POST https://alan-adin.com/akari/api/track.php \
  -H 'Content-Type: application/json' \
  -d '{"uid":"test-1","event":"session","lang":"tr","v":2}'
# → {"ok":true}

# rapor
https://alan-adin.com/akari/api/report.php?pin=ISTEDIGIN_PIN
```

`report.php` sayfasında günlük tablo + kohort D1/D7 yüzdeleri görünür. D1 satırı ancak kohort gününden
24 saat sonra kesinleşir (yanında "sürüyor" yazar).

## 5) Ne ölçülüyor

| Olay | Nerede | Ne için |
|---|---|---|
| `session` | günde 1 | DAU, D1, D7 (asıl metrik) |
| `merge` | her 10 birleşmede 1 | oynanış yoğunluğu |
| `order` | sipariş teslimi | döngü tamamlanması |
| `quest` | günlük ödül alındı | retention kancası çalışıyor mu |
| `card` | koleksiyon kartı açıldı | koleksiyon ilerlemesi |
| `street` | sokak onarımı | uzun vadeli hedef |
| `share` | paylaş butonu | viral katsayı |

Karar eşiği (GLOBAL-EN-PLAN.md): **D1 ≥ %30 ve D7 ≥ %10** → içerik + reklam bütçesini büyüt.
Altındaysa yeni özellik değil, ilk oturumu düzelt.

## Otomatik kurulum (ajan ile)

FTP bilgilerini `D:\YokochoMerge\telegram\.cpanel-ftp` dosyasına yaz (gitignore'da):

```
host=ftp.alan-adin.com
user=cpanel_kullanici
pass=sifre
dir=/public_html/akari
```

Sonra yükleme betiği:

```bash
node tools/deploy-cpanel.mjs
```

## Notlar

- cPanel'de PHP 8.x seçili olmalı (7.4'te `str_contains` gibi fonksiyonlar yok; bu kod 8.0+ yazar).
- Rapor sayfası PIN'lidir ama brute-force'a karşı koruma yok; uzun bir PIN kullan ya da klasörü
  cPanel "Directory Privacy" ile ayrıca kilitle.
- Veri dosyaları günlük `YYYY-MM-DD.ndjson`; yedeklemek için `data/` klasörünü indir.
