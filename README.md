# Tea Lane (灯り横丁) · Telegram Mini App

Tea Lane — eskiden Akari Yokocho. Japon temalı merge-puzzle oyununun (Kotlin/Compose sürümü: `../app`) **Telegram içinde
çalışan web sürümü**. Derleme adımı yok; statik dosyalar herhangi bir HTTPS sunucusunda çalışır.

## Dosyalar

```
telegram/
├── index.html              tek ekran
├── css/app.css             tasarım (Compose paletiyle aynı renkler + gece modu)
├── js/engine.js            saf merge kuralları (Kotlin MergeEngine portu)
├── js/state.js             oyun durumu, enerji yenilenmesi, kayıt
├── js/telegram.js          Telegram WebApp köprüsü (haptik, CloudStorage, paylaşım)
├── js/app.js               arayüz (render + etkileşim), JA/EN metinler
├── vendor/telegram-web-app.js   Telegram SDK (yerel kopya, CDN yok)
├── audio/*.wav             oyun müziği + birleşme/puan sesleri (APK ile aynı)
└── test/engine.test.mjs    kural + durum testleri (18 test)
```

Testler: `node test/engine.test.mjs`

## Sürüm 2 — retention katmanı (web sürümü)

| Özellik | Ne yapar |
|---|---|
| **Günlük seri** | Her gün ilk açılışta +3 enerji; seri gün sayısı gösterilir (ertesi gün devam, boşlukta sıfırlanır) |
| **Günlük 3 görev** | 6 birleştirme (+40 para) · 2 sipariş (+60 para) · 5 yaprak (+6 enerji) — her gün sıfırlanır, ödül elle alınır |
| **Koleksiyon albümü** | 12 kart: ilk birleşme, tier 3/4/5, 5 ve 15 sipariş, sokak 3/8/12, seri 3/7, 3 görev |
| **Davet ödülü** | `?startapp=ref_<id>` ile gelen oyuncu +5 enerji ile başlar; paylaş butonu kendi davet linkini üretir |
| **İçerik derinliği** | Sokak 5 → **12 aşama / 3 bölüm**; sipariş istekleri 2 → 3 → 3/4 büyür |
| **Diller** | 日本語 / English / **Türkçe** — Telegram diline göre otomatik seçim, butonla döngü |

## Oynanış (APK ile birebir)

- 5×5 tahtada aynı seviyedeki iki öğeye dokun → bir üst seviyeye birleşir (🍃→🫙→🫖→🍵→🍡→🎎).
- **Hasat**: 1 enerji harcayıp tahtaya yaprak ekler. Enerji 30'da durur, **2 dakikada 1** yenilenir;
  oyun kapalıyken geçen süre de sayılır.
- **Sipariş**: sırayla "茶筒 / 抹茶椀" (tier 2 ve 3) istenir; teslim = `25 + tier×10` kuruş ve +4 enerji.
- **Sokak onarımı**: 100 / 150 / 200 / 250 / 300 kuruş ile 5 aşama (提灯 → 看板 → 縁台 → 暖簾 → 開店).
- **Karıştır**: tahta dolduğunda öğeleri yeniden dizer (dolu tahtada birleşme varsa kapalıdır — orijinal davranış).
- **Dil**: 日本語 ⇄ English. Dil, ilk açılışta Telegram kullanıcı diline göre seçilir.
- **Kayıt**: Telegram `CloudStorage` (hesaba bağlı, cihazlar arası) → yoksa `localStorage`.

## Telegram'a bağlama (tek seferlik, ~2 dakika)

1. **Yayına al** — oyun bir HTTPS adresinde olmalı (aşağıdaki "Yayın" bölümü).
2. **Hazır betikle bağla** (bot token'ı ile):

```bash
BOT_TOKEN=123456:ABC... node tools/set-menu-button.mjs https://itaki33-bjk.github.io/akari-yokocho/
```

   Botun sohbet menüsüne **Oyun** butonu eklenir; geri almak için aynı komuta `--reset` ekle.
3. **Elle alternatif** — BotFather → `/newapp` veya `/setmenubutton` → bot seç → **Web App URL**.
   Mini App yalnız **HTTPS** adreslerde açılır; `http://` veya IP çalışmaz.

## Yayın

Statik dosya: `index.html`, `css/`, `js/`, `vendor/`, `audio/` klasörlerini olduğu gibi yükle.
GitHub Pages / Netlify / Cloudflare Pages / cPanel fark etmez.

GitHub Pages ile (bu depo):

```bash
git push origin main      # Pages "main / (root)" olarak ayarlı
```

Adres: `https://itaki33-bjk.github.io/akari-yokocho/`

## Telegram içinde çalışan ekstralar

- `Telegram.WebApp.ready/expand`, üst bar rengi, dikey kaydırma kilidi.
- Haptik geri bildirim (birleşme, teslim, hata durumları).
- `CloudStorage` ile ilerleme kaydı; `initDataUnsafe.user.first_name` ile karşılama.
- Paylaşım butonu: `t.me/share/url` ile oyunu arkadaşa gönderme.
- Gece modu: Telegram koyu temada palet otomatik koyulaşır.

## Ölçüm (cPanel / PHP)

`api/` klasöründe küçük bir uç var: `track.php` (olay kaydı), `stats.php` (JSON), `report.php`
(PIN'li okunur rapor, D1/D7 kohort tablosu). Kurulum ve FTP ile otomatik yükleme: **`API-SETUP.md`**.
Kişisel veri saklanmaz: kullanıcı kimliği tuzlu SHA-256, IP yok, çerez yok.

## Test edilenler

| Kontrol | Sonuç |
|---|---|
| Kural/durum testleri (`node test/engine.test.mjs`) | 25/25 geçti |
| 360 dp ve 320 dp genişlik | yatay taşma yok (`scrollWidth == innerWidth`) |
| Birleşme → seviye +1, puan `tier×12` | doğrulandı |
| Teslim → +45 kuruş (tier 2), +4 enerji, sipariş sayacı | doğrulandı |
| Onarım → 100 kuruş düşer, seviye 1/5 | doğrulandı |
| Hasat → enerji −1, ilk boş slota yaprak | doğrulandı |
| Kayıt → yenilemede kuruş/enerji/sokak korunuyor | doğrulandı |
| JA ⇄ EN ⇄ TR geçişinde tüm metinler (yer tutucu artığı yok) | doğrulandı |
| Günlük görev ilerlemesi + ödülün bir kez alınması | doğrulandı |
| Seri: 1 → 2 gün, boşlukta sıfırlama, +3 enerji | doğrulandı |
| Koleksiyon: koşul sağlanınca kart açılır, 12 kart | doğrulandı |
| Davet linki (ref_) +5 enerji, bir kez | doğrulandı |
