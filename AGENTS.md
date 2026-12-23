# CLK Yapı Group — AI Oturumları İçin Kural Özeti

> Claude dışındaki AI araçlarının (Codex, Cursor, Gemini…) giriş dosyası; kurallar `CLAUDE.md` ile aynıdır, biri değişince diğeri de güncellenir.
> Bu dosya her oturumda okunur. Ayrıntı için `docs/` altına bakın; buradaki kurallar bağlayıcıdır.

## Proje

Çelik konstrüksiyon firması için çift dilli (TR/EN) kurumsal site + yönetim paneli.
Next.js 15 · TypeScript · Tailwind v4 · MariaDB · cPanel (Passenger, Node 22) · next-intl.
**Supabase ve Vercel artık kullanılmıyor** (K-116). Bazı eski belgelerde ve `supabase/` klasöründe adları geçer; çelişkide bu dosya, K-116 ve kod geçerlidir.

**Durum:** `docs/ROADMAP.md` — hangi fazdayız oradan bakın.
**Kararlar:** `docs/02-DECISIONS.md` — bir şeyin neden öyle olduğunu oradan öğrenin, tahmin etmeyin.
**Tasarım kuralları:** `docs/design/04-DESIGN-RULES.md` — yeni bölüm/bileşen yazmadan önce okuyun; referans görselden renk, köşe ve başlık hizası alınmaz.

## Bağlanma: depo, veritabanı, cPanel

Canlı site gerçek müşterilere açıktır. Dağıtım ve canlı veritabanı yazması yalnız kullanıcı o iş için açıkça isterse yapılır.

| İş | Gereken erişim | Nasıl |
|---|---|---|
| İçerik (yazı, ürün, proje, görsel, SEO) | Site paneli hesabı | `https://clkyapigroup.com/admin`; cPanel ve veritabanı gerekmez |
| Kod | GitHub deposu | Güncel dal `feat/faz-02-database`; `main` geridedir |
| Veritabanı | `MYSQL_URL` + Remote MySQL izni | Aşağıda |
| Canlıya yükleme | `CPANEL_*` + `LIVE_URL` | `bash scripts/cpanel-deploy.sh` |

**Anahtarlar** yalnız kökteki `.env.local` dosyasında durur (git dışı). Kullanıcı doldurur; ajan değerleri ekrana, sohbete, commit'e ya da URL'ye yazmaz. Değişken listesi: `README.md` → Ortam değişkenleri.

**Veritabanı**
- `.env.local` içindeki `MYSQL_URL` hangi veritabanını gösteriyorsa `npm run dev`, betikler ve E2E testleri **oraya yazar**. Geliştirme ve test için `MYSQL_TEST_URL` değerini kullanın:
  `set -a; . ./.env.local; set +a; MYSQL_URL="$MYSQL_TEST_URL" npx playwright test`
- "Bağlanamıyor" hatası çoğunlukla IP iznidir: kullanıcı cPanel → Remote MySQL'e o bilgisayarın IP'sini ekler.
- Her değişiklik `db/migrations/` altında yeni numaralı `.sql` dosyasıdır; önce test, sonra canlı:
  `MYSQL_URL="$MYSQL_TEST_URL" node scripts/mysql/migrate.mjs` → `node --env-file=.env.local scripts/mysql/migrate.mjs`
- Uygulanmış göç dosyası değiştirilmez. `--reset` (tüm tabloları siler) ve `import-backup.mjs --replace` çalıştırılmaz.
- `npm run db:push`, `db:status`, `db:types` eski Supabase komutlarıdır, kullanılmaz.
- İçerik doğrudan SQL ile değişirse site önbelleği yüzünden en çok 1 saat eski görünür; panelden kaydetmek önbelleği hemen yeniler.

**Dağıtım**
- Betik, canlı kodun **tamamını** bu bilgisayardaki kodla değiştirir. Önce `git pull`; çalışma alanı temiz ve testler geçmiş olmalı, yoksa başkasının düzeltmesi canlıdan silinir.
- Aynı anda tek dağıtım; dağıtım sürerken kod değiştirilmez.
- Göçleri dağıtım uygulamaz: kod yeni sütun istiyorsa önce göç, sonra dağıtım.
- cPanel anahtarı hosting hesabının tamamına erişir. `~/clk-site/secrets.env`, `~/public_html/media` ve `~/storage` elle değiştirilmez ya da silinmez.
- Geri dönüş ve ayrıntı: `docs/processes/06-DEPLOY-CPANEL.md`.

## Bağlayıcı Kurallar

### 1. Sıfır statik veri
Ön yüzde görünen hiçbir içerik koda gömülmez. Hizmet listesi, telefon, footer metni, hata sayfası yazısı — hepsi veritabanından gelir ve admin panelden düzenlenebilir.
❌ `const services = [...]` ❌ Lorem ipsum ❌ Sabit telefon/adres
✅ Örnek veri gerekiyorsa seed script'iyle veritabanına yazılır.
**Tek istisna:** arayüz mikro-metinleri (`next-intl` mesaj dosyaları), `ui_translations` tablosundan override edilebilir.

### 2. Modül sınırları
```
app → modules → core        ✅
core → modules              ❌
modules/a → modules/b/data  ❌ derin import yasak
modules/a → modules/b       ✅ yalnız index.ts (public API)
```
Panel bileşenleri modülün `admin.ts`'inden (K-117), tek rotaya özgü gövde ve formlar `pages.ts`'inden (K-118) dışa aktarılır; `index.ts`'te dururlarsa her ziyaretçi sayfasının paketine sızarlar.
Route dosyaları ince: 20–30 satır, iş mantığı modülde. Veritabanı istemcisi yalnız `core/db` ve `modules/*/data` içinde.

### 3. Hata izolasyonu
Beklenen hatalar **fırlatılmaz, döndürülür**: `Result<T, E>`.
Her bölüm `<ModuleBoundary>` içinde. Verisi gelmeyen bölüm **sessizce render edilmez**, hata kutusu göstermez, sayfayı çökertmez.

### 4. Yetkilendirme üç katman
Middleware (yalnız deneyim) → sunucu bileşeni/eylemi rol kontrolü (kapı) → **`core/db` erişim kuralları (gerçek sınır)**.
MariaDB'de RLS yoktur (K-116): tablo kuralları uygulamadadır (`src/core/db/mysql/access.generated.ts`), arkasında veritabanı düzeyinde ikinci hat yok. Servis katmanında yetki kontrolü **açık ve eksiksiz** yazılır.
Yetki kurallarını atlayan servis istemcisi (`createServiceClient`) kullanıcı girdisiyle doğrudan sürülmez.
**Kötüye kullanım (K-104):** anonim çağrılabilen her RPC kapı + eşik + boyut denetiminden geçer (`docs/processes/07-ABUSE-RESISTANCE.md` §5 kontrol listesi); IP yalnız `clientIp()` ile; kullanıcı girdisiyle anahtarlanan `unstable_cache` yasak.

### 5. Adlandırma
```
KOD VE YAPI → İngilizce · ASCII · Türkçe karakter YOK
İÇERİK      → Türkçe (veritabanında ve doküman gövdelerinde)
GENEL URL   → Türkçe (next-intl pathnames ile; klasör adı İngilizce kalır)
ADMIN URL   → İngilizce (/admin/products → "Ürünler" başlıklı sayfa)
```
Bileşen `PascalCase.tsx` · yardımcı `camelCase.ts` · klasör `kebab-case` · doküman `UPPER-KEBAB.md`

### 6. Türkçe slug tuzağı
`toLowerCase()` **asla** kullanılmaz — `'I'→'ı'`, `'İ'→i+birleşen nokta`.
Açık harf çevrim tablosu (ç→c ğ→g ı→i İ→i ö→o ş→s ü→u) → ASCII süzme → `CHECK` kısıtı.

### 7. Çeviri
İçerik JSONB: `{"tr": "...", "en": "..."}`. Çeviri **makine taslağı + zorunlu insan onayı**.
`published_locales`'e `en` eklenmeden İngilizce sitede görünmez (404 verir).
Slug otomatik çevrilmez. Yasal metinlerde otomatik çeviri kapalı.

### 8. Her faz dikey dilim
Bir özelliğin ön yüzü ve admin karşılığı **aynı fazda** biter. `main` her zaman dağıtılabilir.

## Bitti Tanımı (her faz sonunda)

```
□ build · lint · typecheck temiz
□ Ön yüz ↔ admin karşılık matrisi işaretlendi
□ Statik veri taraması temiz
□ 3 kırılımda gözle kontrol + ekran görüntüsü paylaşıldı
□ Klavyeyle tam gezilebiliyor, odak halkası görünür
□ axe hatası yok
□ Yetki kuralları yetkisiz rolle test edildi
□ Kritik akış için E2E testi yazıldı
□ Yeni sayfaya en az bir iç bağlantı veriliyor (öksüz sayfa yok)
□ Lighthouse eşik üstünde
□ docs/ROADMAP.md + docs/CHANGELOG.md güncellendi
□ Commit + push + Project board kartı taşındı
```

## Asla Yapılmayacaklar

- Uydurma fiyat, sahte müşteri yorumu, olmayan sertifika, hayalî proje bilgisi yazmak
- `.env.local` veya gerçek anahtarları commit etmek
- Üretim veritabanına elle SQL çalıştırmak (her değişiklik migration dosyası)
- Mobilde ScrollTrigger `pin` kullanmak (adres çubuğu yüksekliği değişir)
- `100vh` kullanmak (`100dvh` kullanılır)
- Three.js'i ilk yüke dahil etmek (~600 KB): yalnız konfigüratörde ve ürün sayfasının "3B" düğmesinde, tıklanınca dinamik import (K-24, K-90)
