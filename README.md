<div align="center">

# CLK Yapı Group — Kurumsal Site & Yönetim Sistemi

**Çelik konstrüksiyon firması için çift dilli (TR/EN) kurumsal web sitesi, 3B konfigüratörler, teklif sistemi, üye alanı ve tam kapsamlı yönetim paneli (CRM · satış · fatura · raporlama · analitik).**

[![CI](https://github.com/davutakbulut/DVT-clk-yapi-group/actions/workflows/ci.yml/badge.svg)](https://github.com/davutakbulut/DVT-clk-yapi-group/actions/workflows/ci.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=fff)
![MariaDB](https://img.shields.io/badge/MariaDB-11.8-003545?logo=mariadb&logoColor=fff)
![Tailwind v4](https://img.shields.io/badge/Tailwind-v4-06b6d4?logo=tailwindcss&logoColor=fff)
![Lisans](https://img.shields.io/badge/lisans-özel%20(proprietary)-lightgrey)

**Canlı:** [clkyapigroup.com](https://clkyapigroup.com) · **Dokümantasyon:** [docs/00-START-HERE.md](docs/00-START-HERE.md) · **Durum:** [docs/ROADMAP.md](docs/ROADMAP.md) · **Kararlar:** [docs/02-DECISIONS.md](docs/02-DECISIONS.md)

</div>

---

## İçindekiler

- [Ne yapar](#ne-yapar)
- [Ekran görüntüleri](#ekran-görüntüleri)
- [Teknoloji](#teknoloji)
- [Mimari](#mimari)
- [Hızlı başlangıç](#hızlı-başlangıç)
- [Ortam değişkenleri](#ortam-değişkenleri)
- [Yapay zeka araçları için erişim](#yapay-zeka-araçları-için-erişim)
- [Komutlar](#komutlar)
- [Test ve kalite](#test-ve-kalite)
- [Veritabanı](#veritabanı)
- [Dağıtım](#dağıtım)
- [Dokümantasyon](#dokümantasyon)
- [Temel kurallar](#temel-kurallar)
- [Yol haritası](#yol-haritası)
- [Lisans ve imza](#lisans-ve-imza)
- [English summary](#english-summary)

## Ne yapar

### Ön yüz (ziyaretçi)
| Alan | İçerik |
|---|---|
| **Ana sayfa** | Scroll ile oynayan saha videosu hero, hakkımızda, öne çıkan hizmet/ürün/proje, müşteri yorumları (Google Places senkronu) |
| **Ürün kataloğu** | 15+ çelik ürün ailesi (HEA/HEB/IPE/UNP, kutu ve boru profil, köşebent, trapez sac, sandviç panel…), her ölçünün kg/m ve kesit değerleri, kalite/boy/yüzey seçici, 2B kesit çizimi ve **tıklayınca yüklenen 3B görünüm**, teklif sepetine ekleme |
| **Konfigüratörler** | Endüstriyel hol · çok katlı çelik · çatı & cephe kaplama · ara kat platformu · çit & korkuluk · alçıpan bölme duvar — React Three Fiber 3B sahne, metraj motoru, URL ile paylaşım, kaydet/yazdır (PDF), üyeye fiyat tahmini |
| **Teklif sistemi** | Teklif sepeti (kalite, boy, kg hesabı), teklif formu, WhatsApp hızlı iletişim, mail kuyruğu ile bildirim |
| **Hesabım (üye alanı)** | Tekliflerim (durum, kalemler, yazışma, **revizyon / iptal isteği**), konfigürasyonlarım, cihazlar arası sepet senkronu, profil + firma bilgileri, şifre/e-posta değiştirme, hesap silme, bildirimler, KVKK veri indirme |
| **İçerik** | Hizmetler, çözüm sayfaları, projeler, blog (iç bağlantı zenginleştirme), fiyat rehberi + hesaplayıcı, kurumsal (ekip, referanslar, belgeler, kariyer, SSS), yasal sayfalar |
| **Site içi arama** | Header büyüteci: sayfalar, ürünler, ürün içerikleri, blog, SSS — hangi sayfanın hangi alanında eşleştiği gösterilir, tek RPC + önbellek + hız sınırı |
| **SEO & AI görünürlük** | Çift dilli `hreflang`, JSON-LD (Organization, Product, Article, FAQ, BreadcrumbList), site haritaları, RSS, IndexNow, `llms.txt`, `humans.txt`, AI botlarına açık `robots.txt` |

### Yönetim paneli (`/admin`)
| Alan | İçerik |
|---|---|
| **İçerik** | Tüm ön yüz içeriğinin CRUD'u (sıfır statik veri), medya kütüphanesi (WebP dönüşüm), çeviri onay akışı (makine taslağı + insan onayı), menü ve site ayarları |
| **Talep & müşteri** | Talep kutusu (cevap, not, dosya), müşteri kayıtları (CRM), müşteriden gelen mesaj/revizyon rozetleri |
| **Satış & finans** | Satış ve maliyet takibi, tevkifatlı faturalama, hakediş planı, tahsilat, kârlılık raporları (9 rapor) |
| **Konfigüratör** | Gönderimler, sürümler, tonaj/fiyat, JSON kural düzenleme, satışa dönüştürme |
| **Analitik & sistem** | Davranış analitiği, huni ve form analizi, sıcaklık haritası, hata takip, performans, kullanıcı/rol yönetimi, denetim izi, yedek/geri yükleme |

## Ekran görüntüleri

| Ana sayfa (masaüstü) | Ürün sayfası | Konfigüratör |
|---|---|---|
| ![Ana sayfa](docs/assets/screenshots/home-desktop.jpg) | ![Ürün](docs/assets/screenshots/product-desktop.jpg) | ![Konfigüratör](docs/assets/screenshots/configurator-desktop.jpg) |

| Ana sayfa (mobil) | Arama (mobil) | Hesabım (mobil) |
|---|---|---|
| ![Mobil](docs/assets/screenshots/home-mobile.jpg) | ![Arama](docs/assets/screenshots/search-mobile.jpg) | ![Hesabım](docs/assets/screenshots/account-mobile.jpg) |

## Teknoloji

| Katman | Seçim |
|---|---|
| Çatı | **Next.js 15** (App Router, RSC, Server Actions) · **TypeScript** (strict) |
| Stil | **Tailwind CSS v4** (cascade layers) · tasarım token'ları · ön yüz / admin stil izolasyonu |
| Veritabanı | **MariaDB 11.8** (cPanel, 91 tablo) — `mysql2`, PostgREST uyumlu sorgu katmanı (`core/db`) |
| Giriş ve dosyalar | Kendi oturum sistemimiz (scrypt, httpOnly çerez) · dosyalar hosting diskinde |
| Çok dillilik | **next-intl** — Türkçe birincil, İngilizce; çevrili URL'ler (`/tr/urunler` ↔ `/en/products`) |
| 3B | **React Three Fiber** + drei (yalnız konfigüratör ve ürün sayfası "3B" düğmesinde, tıklanınca yüklenir) |
| Animasyon | GSAP + ScrollTrigger · Lenis · Motion |
| Admin UI | shadcn/ui · TanStack Table · Recharts · Tiptap |
| Mail | cPanel SMTP ya da Resend, kuyruklu ve yeniden denemeli |
| Test | Vitest · MariaDB bütünleşik testleri (ayrı test veritabanı) · Playwright + axe (3 kırılım) |
| Hosting | cPanel / Passenger (Node 22) |

## Mimari

```
src/
├── app/            Route dosyaları — ince (20–30 satır), iş mantığı modülde
│   ├── [locale]/   Ön yüz: (marketing) · (configurator)
│   ├── admin/      Yönetim paneli (İngilizce URL, Türkçe başlık)
│   └── api/        Route handler'lar (arama, hesap dışa aktarım, cron, feed'ler…)
├── modules/        36 alan modülü — account · products · configurator · leads · search · sales · finance …
│   └── <modül>/    domain/ (saf kurallar) · data/ (veri erişimi) · components/{site,admin} · index.ts · server.ts · actions.ts · admin.ts · pages.ts
├── core/           auth · db · errors (Result<T,E>, ModuleBoundary) · observability · jobs
├── i18n/           routing (çevrili pathnames), navigation
├── ui/             Ön yüz atomik bileşenler
└── styles/         Token'lar, tema, globals (cascade layers)
db/migrations/      MariaDB göçleri (geçerli olan)
supabase/           Eski PostgreSQL göçleri ve testleri (arşiv, K-116)
e2e/                Playwright (45 spec)
docs/               Kararlar (K-1…K-118), mimari, veritabanı, tasarım, modül spec'leri, süreçler
```

**Modül sınırları ESLint ile zorlanır:** `app → modules → core`; modüller birbirine yalnız `index.ts` / `server.ts` / `actions.ts` / `admin.ts` / `pages.ts` üzerinden erişir, derin import derlemede hata verir.
**Hata izolasyonu:** beklenen hatalar `Result<T, E>` ile döner; her bölüm `<ModuleBoundary>` içindedir — verisi gelmeyen bölüm sessizce render edilmez, sayfa çökmez.
**Yetkilendirme üç katman:** middleware (deneyim) → sunucu bileşeni rol kontrolü (kapı) → **`core/db` tablo erişim kuralları (gerçek sınır)**. MariaDB'de RLS yoktur; kurallar uygulama katmanındadır (K-116).

## Hızlı başlangıç

```bash
git clone -b feat/faz-02-database https://github.com/davutakbulut/DVT-clk-yapi-group.git
cd DVT-clk-yapi-group
npm install
# kökte .env.local oluşturun (aşağıdaki tablo)
npm run dev
```

Güncel geliştirme dalı `feat/faz-02-database`; `main` geridedir.

Ön yüz: `http://localhost:3000/tr` · Panel: `http://localhost:3000/admin`

Yerel Docker **yok** (K-47): uzak MariaDB'ye bağlanılır. `MYSQL_URL` hangi veritabanını gösteriyorsa geliştirme sunucusu ve testler **oraya yazar**; geliştirmede test veritabanını kullanın.

## Ortam değişkenleri

`.env.local` commit edilmez. (`.env.example` henüz eski Supabase değişkenlerini içerir; geçerli liste budur.)

| Değişken | Ne için |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yerelde `http://localhost:3000` |
| `MYSQL_URL` | Uygulama ve betiklerin veritabanı: `mysql://KULLANICI:SIFRE@SUNUCU:3306/VERITABANI` |
| `MYSQL_TEST_URL` | Test veritabanı (aynı biçim) |
| `NEXT_PUBLIC_MEDIA_URL`, `FILES_ORIGIN` | Medya ve dosya adresi: `https://clkyapigroup.com/media`, `https://clkyapigroup.com` |
| `STORAGE_DRIVER` | Yerelde `cpanel`: panelden yüklenen dosya cPanel API ile **canlı sunucuya** yazılır |
| `CPANEL_HOST`, `CPANEL_USER`, `CPANEL_TOKEN`, `LIVE_URL` | Dağıtım ve yerelden dosya yükleme |
| `FILE_URL_SECRET`, `RPC_GATE_SECRET` | Dosya bağlantısı imzası ve yazma kapısı; sunucudakiyle aynı değer |
| `TRUSTED_PROXY_HOPS` | `1` |
| `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD` | Panel E2E testleri |

Canlı sunucunun sırları (`CRON_SECRET`, `SMTP_*`…) sunucudaki `~/clk-site/secrets.env` dosyasındadır.

## Yapay zeka araçları için erişim

Ajan önce [AGENTS.md](AGENTS.md) dosyasını okur (Claude için [CLAUDE.md](CLAUDE.md)). Site sahibi şunları hazırlar:

1. **Yalnız içerik işi:** panel hesabı yeterlidir, aşağıdakiler gerekmez.
2. **Kod:** depoya yazma erişimi (GitHub → Settings → Collaborators).
3. **Veritabanı:** cPanel → *MySQL Databases* → araç başına ayrı kullanıcı. Yalnız okuyacaksa sadece `SELECT` yetkisi. cPanel → *Remote MySQL* → aracın çalıştığı bilgisayarın IP adresi.
4. **Dağıtım:** cPanel → *Manage API Tokens* → araç başına ayrı, bitiş tarihli anahtar. Bu anahtar hosting hesabının **tamamına** erişir.
5. Değerler yalnız o bilgisayardaki `.env.local` dosyasına yazılır; sohbete, depoya yazılmaz. İş bitince anahtar, kullanıcı ve IP izni silinir.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run check` | **PR öncesi hepsi:** lint · typecheck · test · circular · statik veri taraması · build |
| `npm run test` | Vitest birim testleri (`src/**/__tests__/`) |
| `npm run test:db` | Arşivdeki PostgreSQL göçlerinin PGlite testleri (canlı şemayı sınamaz) |
| `npm run test:e2e` | Playwright + axe — üretim derlemesine karşı, mobil / tablet / masaüstü |
| `npm run scan:static` | "Sıfır statik veri" kuralı taraması |
| `npm run circular` | Döngüsel bağımlılık denetimi (madge) |
| `node --env-file=.env.local scripts/mysql/migrate.mjs` | Bekleyen MariaDB göçlerini `MYSQL_URL` veritabanına uygular |
| `bash scripts/cpanel-deploy.sh` | Paketle + cPanel'e yükle + Passenger yeniden başlat (önceki derlemenin statik parçaları korunur) |

> `db:push`, `db:status`, `db:types` Supabase döneminden kalmadır; kullanmayın.

## Test ve kalite

- **CI** (`.github/workflows/ci.yml`): lint · typecheck · Vitest · circular · statik veri taraması · build · `npm audit` (üretim bağımlılıkları) · Playwright + axe (3 kırılım).
- **Veritabanı testleri** (`src/core/db/mysql/__tests__/*.int.test.ts`) yalnız `MYSQL_URL` ile `MYSQL_TEST_URL` aynıyken çalışır; canlı veritabanında kendini atlar.
- **E2E `MYSQL_URL` veritabanına yazar.** Test veritabanıyla: `set -a; . ./.env.local; set +a; MYSQL_URL="$MYSQL_TEST_URL" npm run test:e2e`
- **E2E** kritik akışlar: teklif → admin cevap, sepet, konfigüratör kaydet/paylaş/yazdır, ürün seçici, arama, hesabım (talep → revizyon isteği → admin rozeti), mobil yatay taşma denetimi, erişilebilirlik.
- **Bitti tanımı** her fazda: build/lint/typecheck temiz · ön yüz ↔ admin karşılık matrisi · 3 kırılımda gözle kontrol · klavye gezinme · axe · yetkisiz rol testi · Lighthouse eşik üstü.

## Veritabanı

- 91 tablo; şema `db/migrations/0001_schema.sql`, uygulananlar `schema_migrations` tablosunda. Her değişiklik yeni numaralı dosyadır; önce test, sonra canlı veritabanı.
- Tablo başına okuma/yazma kuralları `src/core/db/mysql/access.generated.ts` içinde; servis katmanı ayrıca açık yetki kontrolü yapar.
- İçerik JSONB çok dilli: `{"tr": "...", "en": "..."}`; `published_locales` içinde `en` yoksa İngilizce sitede 404.
- Türkçe slug tuzağı: `toLowerCase()` yasak, açık harf çevrim tablosu + `CHECK` kısıtı.
- Kritik iş mantığı RPC'lerde (`submit_lead`, `search_site`, `customer_lead_message`, `delete_my_account` …) — `src/core/db/mysql/rpc/` altında TypeScript, açık yetki kontrolü.
- [docs/database/](docs/database/) çoğunlukla PostgreSQL dönemini anlatır; geçiş kararı K-116.

## Dağıtım

Canlı site cPanel (CloudLinux Node.js / Passenger) üzerinde çalışır; veritabanı (MariaDB) ve dosyalar aynı hosting'dedir. `bash scripts/cpanel-deploy.sh` canlı kodun tamamını yerel kodla değiştirir (önce `git pull`), göçleri uygulamaz. Paket bilgisayarda derlenir, zip olarak yüklenir, sırlar sunucuda `secrets.env` içinde tutulur. Ayrıntı: [docs/processes/06-DEPLOY-CPANEL.md](docs/processes/06-DEPLOY-CPANEL.md).

## Dokümantasyon

**[docs/00-START-HERE.md](docs/00-START-HERE.md) ile başlayın** — yapacağınız işe göre okuma sırası orada.

| Konu | Yer |
|---|---|
| Proje özeti ve terim sözlüğü | [docs/01-PROJECT-OVERVIEW.md](docs/01-PROJECT-OVERVIEW.md) |
| Kararlar ve gerekçeleri (K-1 … K-118) | [docs/02-DECISIONS.md](docs/02-DECISIONS.md) |
| Mimari · routing/i18n · hata izolasyonu · performans · kod standartları | [docs/architecture/](docs/architecture/) |
| Şema · RLS/yetki · migration akışı | [docs/database/](docs/database/) |
| Tasarım sistemi · stil izolasyonu · responsive/animasyon · tasarım kuralları | [docs/design/](docs/design/) |
| Modül spesifikasyonları (ön yüz, admin, katalog, konfigüratör, satış/finans, analitik, mail, hesabım) | [docs/modules/](docs/modules/) |
| Süreçler: çeviri · SEO & AI görünürlük · güvenlik/KVKK · test · ortamlar · cPanel dağıtım · **kötüye kullanım dayanıklılığı** | [docs/processes/](docs/processes/) |
| Güncel durum ve fazlar | [docs/ROADMAP.md](docs/ROADMAP.md) |
| Değişiklik geçmişi | [docs/CHANGELOG.md](docs/CHANGELOG.md) |
| Katkı kuralları | [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) |
| AI oturumları için bağlayıcı kurallar | [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md) |

## Temel kurallar

1. **Sıfır statik veri** — ön yüzde görünen hiçbir içerik koda gömülmez; hepsi veritabanından gelir ve panelden düzenlenir.
2. **Modül sınırları** — modüller yalnız public API üzerinden konuşur; derin import ESLint'te hata.
3. **`main` her zaman dağıtılabilir** — yarım iş merge edilmez.
4. **Her faz dikey dilim** — bir özelliğin ön yüzü ve admin karşılığı aynı fazda biter.
5. **Uydurma içerik yok** — fiyat, müşteri yorumu, sertifika, proje bilgisi asla icat edilmez.
6. **Gerçek anahtar repoya girmez** — depo herkese açıktır (K-45); sırlar `.env.local` ve sunucudaki `secrets.env` içindedir.

## Yol haritası

31 faz tamamlandı (kurulum → tasarım sistemi → içerik modülleri → teklif/CRM/satış/finans → analitik → 3B konfigüratörler → hesabım → AI görünürlük → kapanış). Açık kalemler ve ürün sahibi görevleri (Search Console, Google Business Profile, gerçek fiyat listeleri) [docs/ROADMAP.md](docs/ROADMAP.md) içindedir.

## Lisans ve imza

Kaynak kod ve içerik **CLK Yapı Group**'a aittir; ayrıntı için [LICENSE](LICENSE). Herkese açık olması inceleme ve öğrenme amaçlıdır; yeniden kullanım için yazılı izin gerekir. Güvenlik bildirimi: [SECURITY.md](SECURITY.md).

Tasarım ve geliştirme: **Davut Akbulut | Dijital Web Ajansı**

## English summary

Bilingual (TR/EN) corporate website and back office for a steel construction company: product catalogue with section properties and click-to-load 3D views, six React Three Fiber configurators with quantity take-off, quote basket and lead pipeline, member area (quotes with revision requests, saved configurations, cross-device basket, profile/company details, security, GDPR/KVKK export and account deletion), site-wide search, SEO/AI-visibility tooling, and an admin panel covering content, CRM, sales & costs, withholding-tax invoicing, progress payments, reporting, behaviour analytics, heatmaps and error tracking. Built with Next.js 15, TypeScript, Tailwind v4, MariaDB and next-intl; tested with Vitest and Playwright + axe; deployed to cPanel/Passenger. Zero hard-coded content, enforced module boundaries, `Result`-based error isolation and three-layer authorization with table access rules enforced in the data layer. See [docs/00-START-HERE.md](docs/00-START-HERE.md).
