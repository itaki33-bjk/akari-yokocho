# Akari Yokocho — isim, kimlik ve reklam planı

## 1) Adı ne?

| Ne | Değer | Durum |
|---|---|---|
| Oyun adı | **灯り横丁 / Akari Yokocho** ("ışıklı ara sokak") | APK ile aynı, değişmedi |
| Bot görünen adı | `灯り横丁 · Akari Yokocho` | BotFather'da "Name" alanı |
| Bot kullanıcı adı | **@AkariYokochoBot** | Kontrol edildi: **boş** (10 Ar 2026) |
| Yedek kullanıcı adları | @YokochoMergeBot, @AkariTeaHouseBot | ikisi de boş |
| Avatar (512×512) | `assets/bot-avatar-512.png` | hazır |
| Paylaşım kartı (1200×630) | `assets/og.png` | hazır, siteye meta olarak eklendi |
| Oyun adresi | https://itaki33-bjk.github.io/akari-yokocho/ | yayında |

## 2) Botu 5 dakikada aç (BotFather)

1. Telegram'da **@BotFather** → `/newbot`
2. **Name:** `灯り横丁 · Akari Yokocho`
3. **Username:** `AkariYokochoBot`
4. `/setuserpic` → `assets/bot-avatar-512.png`
5. `/setdescription` → `灯り横丁 — a little tea-house merge game. 茶葉を育てて、横丁に灯りをともそう。Merge tea leaves, serve the neighbors.`
6. `/setabouttext` → `Merge puzzle in Telegram. JA / EN.`
7. Mini App'i bağla — iki yol:
   - **Hazır betik:** `BOT_TOKEN=... node tools/set-menu-button.mjs` (sohbet menüsüne "Oyun" butonu)
   - **BotFather:** `/newapp` → bot seç → başlık → **Web App URL** = `https://itaki33-bjk.github.io/akari-yokocho/`
8. Profil linki artık `t.me/AkariYokochoBot` — tüm reklamların hedefi bu olacak.

> Not: `tools/set-menu-button.mjs` geri alınabilir (`--reset`). Bot token'ı asla koda/yazıya yazma.

## 3) Dürüst pazar gerçeği (reklam stratejisini bu belirliyor)

Japonya'da mesajlaşma **LINE**: kullanım ~%93, aylık ~98 milyon kullanıcı.
**Telegram'ın Japonya payı %1–6,5** aralığında (kaynağa göre değişiyor) ve çoğu kripto/Web3
ve teknik kullanıcı. Yani "Japon temalı oyun"u Japon kullanıcıya **Telegram içinden** ulaştırmak
pahalı ve hacimsiz; Japonca reklam bütçesi erken aşamada israf olur.

Üç gerçekçi hat, ucuzdan pahalıya:

1. **Global EN cozy-oyuncu kitlesi** (Telegram'ın asıl kitlesi): merge/satisfying içerik seven
   Hindistan, BDT, Brezilya, Endonezya, MENA. İçerik dili İngilizce, tema Japon — bu bir engel değil,
   tam tersi "Japon estetiği" görsel kanca.
2. **Türkiye**: Telegram Türkiye'de güçlü. Oyuna **TR dil desteği** eklemek ~1-2 saatlik iş;
   TR oyun/Telegram kanallarında ilk gerçek trafiği en ucuza buradan alırsın.
3. **Japonya**: Telegram yerine **X (Twitter)** üzerinden. Japon oyuncu X'te; mini app linkini
   oradan tıklayıp Telegram'ı açan kişi zaten Telegram kullanıcısıdır.

## 4) Reklam kanalları ve gerçek maliyetler

| Kanal | Ne yapar | Minimum | JP hedefleme |
|---|---|---|---|
| Kendi ağı | Arkadaş/grup/kanal, Telegram Story, "Ana ekrana ekle" | 0 | — |
| Telegram Ads (resmi) | Kanal gönderileri arasında sponsorlu mesaj | CPM ~0,1 TON (~0,5 $); resmi self-servis için yüksek eşik, reseller ile ~500 € başlangıç | Zayıf hacim |
| Reseller / ad ağları (Telega.io, AdGram, PropellerAds, MyBid, RichAds) | Mini app & kanal reklamı | Depozito ~50–200 $, günlük 20–50 $ önerilir | Var ama pahalı |
| Kanal sahiplerine doğrudan | Kanal postu / 24 saat pin | Post başına ~5–30 $ | Küçük kanallar uygun |
| Mini app katalogları | Ücretsiz listeleme (TON ekosistemi, mini-app dizinleri) | 0 | — |
| X (Twitter) | 15 sn gameplay GIF + link | 0 (organik) / reklamla 20 $+ | **En etkili JP kanalı** |
| TikTok / Shorts | "satisfying merge" dikey video | 0 | Orta |
| Cross-promo | Benzer mini app'lerle banner/reklam değişimi | 0 | — |

İlk ay için gerçekçi bütçe: **0 TL** (organik + katalog) → işe yararsa **~500–1.000 TL**
(2-3 kanal postu + küçük bir ad ağı testi). 2.000 $'lık resmi Telegram Ads eşiğine
ilk ayda girmenin anlamı yok.

## 5) İlk 7 gün — yapılacaklar sırası

| Gün | İş | Çıktı |
|---|---|---|
| 1 | BotFather: bot + avatar + açıklama + mini app; `t.me/AkariYokochoBot` linkini test et | Oynanabilir link |
| 2 | Paylaşım: kendi Telegram Story + 3-5 arkadaş/grup; "ilk 10 kişi" geri bildirimi topla | 10-30 açılış |
| 3 | Bot içine karşılama mesajı + "Oyun" butonu; `/start` cevabına oyun linki | Bot akışı |
| 4 | X'te 15 sn gameplay GIF (merge + sipariş teslimi), JA + EN açıklama, #マージゲーム #ミニゲーム | İlk organik trafik |
| 5 | Mini app kataloglarına kayıt (ücretsiz listeler) | Kalıcı trafik |
| 6 | 2-3 oyun/cozy kanalına ücretli post (toplam ~300-600 TL) | 100-500 açılış |
| 7 | Ölçüm: kaç kişi açtı, kaçı 2. gün döndü; en iyi kanalı ikiye katla | Karar |

## 6) Tutundurma (reklamdan daha önemli)

Reklamla gelen oyuncu 1 dakikada çıkar; bunlar olmadan para boşa gider:

- **Davet ödülü:** arkadaşını getirene +5 enerji (bot `/start=ref_<id>` parametresi ile).
- **Günlük seri:** her gün ilk açılışta +3 enerji ve 1 sipariş bonusu.
- **Skor paylaşımı:** "Sokağımı 3/5 onardım" kartı → tek dokunuşla paylaş (viral halka).
- **Liderlik tablosu:** haftalık en çok sipariş (CloudStorage + küçük bir backend ya da Telegram Stars).
- **İçerik ritmi:** haftada 2 kısa video (merge anları), 1 "sipariş tamamlama" hikâyesi.

## 7) Ölçüm

- Bot: `/start` sayısı (Telegram bot istatistikleri).
- Mini app: açılış sayısı — `initData` geldiğinde bir kez sayaç (ileride küçük bir uç nokta).
- Kanallara ayrı link: `t.me/AkariYokochoBot?start=kanal_adi` → hangi kanal oyuncu getirdi.
- 2. gün dönüş oranı: kayıt (`CloudStorage`) zaman damgası farkından.

## 8) Yasal/Platform notları

- Mini App yalnız **HTTPS** adreslerde açılır.
- Ödeme altyapısı gerekirse Telegram **Stars** kullanılır (kart bilgisi istemek mini app kurallarına aykırı).
- Japonya için yaş sınıflandırması/eticaret yok; oyun ücretsiz, reklam yok, veri toplamıyor (yalnız oyun kaydı).
