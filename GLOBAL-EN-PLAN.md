# Akari Yokocho — global EN değerlendirmesi ve yol haritası

## Soru
"Global EN için uygun bir oyun mu yapsak?"

## Kısa cevap
**Yeni oyun yapmaya gerek yok.** Sorun tema değil, **döngü ve içerik derinliği**.
Akari Yokocho zaten İngilizce; Japon estetiği global pazarda **engel değil, kanca**.
Telegram'da merge + koleksiyon karışımı en iyi tutan formatlardan biri (Catizen: merge +
koleksiyon, ~34 M kullanıcı). Bizde eksik olan: **günlük geri dönüş sebebi** ve **içerik hacmi**.

## Veriler (2026 sektör aralıkları)

| Format | D1 | D7 | D30 | Not |
|---|---|---|---|---|
| Merge (casual) | %20–30 | %3–7 | düşük | Segment büyüyor (2022'den beri ciro 4×), yeni girene açık |
| Hyper-casual | %30–50 | %6–15 | **%2–5** | Uzun vade iş modeli değil |
| Idle / tycoon (TMA) | orta | orta | **%15–25** | Telegram'a çok uygun: 30 sn gir-çık |
| Bulmaca (TMA) | yüksek | yüksek | **%20–30** | İpucu/hamle satışı kolay |
| Koleksiyon kart (TMA) | yüksek | yüksek | **%25–35** | Merge + koleksiyon tam buraya düşer |
| Async multiplayer (TMA) | yüksek | — | **%30+** | En yüksek tavan, en çok iş |

Bugünkü hâli: 5 sokak aşaması + tek sipariş döngüsü → **~20-30 dakikada tükenen içerik**.
Bu hâliyle D1 ~%20, D7 ~%3 beklenir; reklam parası boşa gider.

## Yol haritası (etki/efor sırasına göre)

| # | Özellik | Neden | Efor |
|---|---|---|---|
| 1 | **Günlük seri + 3 günlük görev** ("3 sipariş", "2 kez hasat", "1 onarım") | D1→D7 arasındaki tek en büyük kaldıraç | 1-2 saat |
| 2 | **Koleksiyon albümü** (wagashi, fener, noren, çay takımı kartları; merge ile açılır) | Koleksiyon formatı TMA'da %25-35 D30; "hepsini topla" hedefi | 3-4 saat |
| 3 | **Davet ödülü + skor paylaşımı** (`?start=ref_<id>`, "sokağımı 3/5 onardım" kartı) | Viral halka; davet, en ucuz kanal | 2 saat |
| 4 | **İçerik: 5 → 12 sahne, 3 bölüm** (yeni sipariş tipleri: tier 4/5) | D7-D30 için yakıt | 4-6 saat |
| 5 | **TR dil desteği** | Telegram TR'de güçlü; ilk organik trafiğin en ucuz yolu | 1-2 saat |
| 6 | **Haftalık liderlik** (en çok sipariş) | Rekabet + geri dönüş | 4-6 saat (backend) |
| 7 | **Async düello** ("aynı siparişi kim önce teslim eder", arkadaşa meydan okuma kartı) | %30+ D30 tavanı | 1-2 hafta |

## Durum (uygulandı)

1-5 numaralı maddeler uygulandı: günlük seri + 3 görev, koleksiyon albümü (12 kart), davet ödülü + skor paylaşımı,
12 aşamalı sokak (3 bölüm), TR dil. Kalan 6-7 (liderlik tablosu, async düello) sunucu tarafı gerektirir.

## Önerilen sıra
1. **1 → 2 → 3** (tek paket, ~1 gün): oyun "bir kez oyna"dan "yarın da gel"e döner.
2. 7 gün ölçüm: açılış, ilk oturum süresi, paylaşım/davet sayısı, 2. gün dönüş.
3. D1 ≥ %30 ve D7 ≥ %10 ise **4 + 5** ile büyüt; değilse döngüyü düzelt (yeni özellik ekleme).

## Ölçüm için gereken (tek eksik altyapı)
Gerçek D1/D7 için küçük bir sayaç ucu gerekir: `POST /track {userId, event, ts}`.
Seçenekler: Supabase (ücretsiz), Cloudflare Worker, ya da kendi cPanel'inde 20 satırlık PHP.
Bu olmadan yalnız "oturum içi" davranışı görebiliriz, geri dönüş oranını göremeyiz.

## Yapılmaması gerekenler
- Tema değiştirmek (Japon estetiği zaten farklılaştırıcı; emoji sanat ilk sürüm için yeterli).
- Reklam bütçesini döngü düzelmeden açmak (gelen oyuncu 1 dakikada çıkar).
- Token/airdrop eklemek: bu kullanıcı kitlesinde güven sorunu yaratır, oyun eğlenceli değilse taşımaz.
