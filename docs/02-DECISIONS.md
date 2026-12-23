# Kararlar ve Gerekçeleri

> Bu dosya, projede alınan mimari ve ürün kararlarını **gerekçeleriyle** kaydeder.
>
> **Bir kararı değiştirmeden önce buradaki gerekçeyi okuyun.** Çoğu karar, farkında olmadığınız bir sorunu çözmek için alındı. Değiştirmek gerekiyorsa kaydı güncelleyin, silmeyin — eski kararı "değiştirildi" olarak işaretleyin.
>
> 🔴 = MSSQL geçişinde etkilenecek karar

---

## Altyapı

### K-01 · Hosting: Vercel
Next.js'in kendi platformu. ISR, Edge middleware ve görsel optimizasyonu yerleşik. GitHub push ile otomatik dağıtım.
**Alternatif reddedildi:** cPanel/paylaşımlı hosting — Node.js desteği sınırlı, ISR ve Server Actions çalışmaz.

### K-02 🔴 · Veritabanı: Supabase (Postgres), sonra MSSQL
Proje Supabase ile ayağa kalkacak, ileride firmanın kendi MSSQL sunucusuna taşınacak.
**Bunun bedeli var:** Supabase'in altı hizmeti kullanılıyor (Postgres, Auth, Storage, Realtime, RLS, pg_cron); MSSQL yalnız birini karşılıyor. Geçişi mümkün kılmak için depo arayüzleri, `core/auth`, `core/storage`, `core/realtime` soyutlamaları kuruldu ve **yetkilendirme yalnız RLS'e bırakılmadı**.
**Maliyet:** geliştirme ~%10-15 yavaş. Karşılığında geçiş birkaç haftalık iş; önlemsiz gidilse yeniden yazıma yaklaşırdı.
→ Ayrıntı: [`architecture/01-OVERVIEW.md`](architecture/01-OVERVIEW.md)

### K-03 · Mimari: Modüler monolit, mikroservis değil
Tek Next.js uygulaması, içi dikey dilimlenmiş bağımsız modüller.
**Neden mikroservis değil:** Bu ölçekte ağ gecikmesi, dağıtık işlem karmaşıklığı ve 30+ ayrı dağıtım getirirdi. Fayda yok, zarar var.

### K-04 · Ekip sınırları ESLint ile zorlanır
Modüller yalnız `index.ts` üzerinden konuşur; derin import derleme hatası verir.
**Neden:** Denetlenmeyen mimari kuralı birkaç hafta içinde çürür. Kural yazmak yetmez, makine zorlamalı.

---

## Dil ve İçerik

### K-05 🔴 · Çeviri: JSONB kolonlar, ayrı çeviri tablosu değil
`title jsonb = {"tr": "...", "en": "..."}`
**Neden:** Ayrı `_translations` tabloları her sorguya JOIN ekler ve admin panelini karmaşıklaştırır. JSONB ile admin'de her alan basit bir TR/EN sekmesi olur.
**MSSQL karşılığı:** `NVARCHAR(MAX)` + `JSON_VALUE` + hesaplanmış kalıcı kolon üzerinde unique indeks.

### K-06 🔴 · Slug için locale başına B-tree ifade indeksi (GIN değil)
```sql
create unique index projects_slug_tr_uq on projects ((slug->>'tr'))
  where slug->>'tr' is not null;
```
**Neden GIN değil:** GIN benzersizlik uygulayamaz. İki projenin aynı Türkçe slug'ı almasını yalnız bu indeks engeller.
**Dikkat:** Sorgu ifadesi indekstekiyle birebir aynı yazılmalı, yoksa Postgres indeksi kullanmaz.

### K-07 · `published_locales text[]` — "yayında" ≠ "çevrildi"
Bir proje Türkçe yayındayken İngilizce çevirisi hazırlanıyor olabilir.
**Karar:** İngilizce çeviri yoksa `/en/...` adresi **404 verir**. Türkçe içerik İngilizce URL'de gösterilmez.
**Neden:** Çevrilmemiş içeriği diğer dilde göstermek ince içerik/çift içerik cezası getirir ve hreflang'i geçersiz kılar.

### K-08 · Çeviri: makine taslağı + zorunlu insan onayı
Claude API terim sözlüğüyle taslak üretir, `translation_meta` sarı rozet alır, onaylanmadan yayınlanmaz.
**Neden tam otomatik değil:** Teknik terimler bozulur ("körkasa" kelimesi kelimesine çevrilirse anlamsız), SEO anahtar kelimesi çeviriyle değil araştırmayla belirlenir.
**Otomatik çeviri kapalı olanlar:** KVKK, gizlilik, çerez, kullanım koşulları, mail şablonları — hukuki sorumluluk taşır.

### K-09 · Slug otomatik çevrilmez
İngilizce slug elle girilir.
**Neden:** SEO anahtar kelimesi çeviri değil araştırma işidir. `celik-konstruksiyon` → `steel-construction` doğru olabilir ama `steel-frame-construction` daha çok aranıyor olabilir.

### K-10 · İngilizce kapsamı seçili sayfalarla sınırlı
Ana sayfa, hizmetler, ürünler, hakkımızda, iletişim zorunlu. Blog ve projeler isteğe bağlı.
**Neden:** Her içeriği iki dilde yazma zorunluluğu pratikte içerik üretimini durdurur. `published_locales` sayesinde çevrilmeyen içerik İngilizce sitede hiç görünmez — yarım site izlenimi oluşmaz.

---

## Routing

### K-11 · Klasör adları İngilizce, URL'ler Türkçe
`app/[locale]/services/[slug]` klasörü, `next-intl` pathnames ile `/tr/hizmetler/...` üretir.
**Neden:** macOS büyük/küçük harfe duyarsız, Vercel'in Linux build makinesi duyarlı. `hakkımızda` gibi Türkçe karakterli klasör adları bu ikisi arasında kırılır.

### K-12 · `/admin` locale dışında, route'ları İngilizce
`app/admin/products` → `/admin/products`, sayfa başlığı "Ürünler".
**Neden:** next-intl middleware `/admin`'e dokunmaz; aksi hâlde `/admin → /tr/admin` yönlendirmesiyle auth kapısını kırardı. Pathnames eşlemesi olmadığı için klasör adı doğrudan URL olur — İngilizce tutmak kod tutarlılığını korur.

### K-13 · Middleware: Supabase önce, çerezler sona
Supabase oturum yenileme next-intl'den önce çalışır, ama yazdığı çerezler bir diziye toplanıp **en sonda dönülen yanıta** basılır.
**Neden:** next-intl kendi yanıtını döndürdüğünde yenilenmiş oturum çerezleri sessizce kaybolur ve *kullanıcılar saatte bir kendiliğinden çıkış yapar*. Teşhisi çok zor bir hata.

### K-14 🔴 · Middleware yetkilendirme değildir
Üç katman: middleware (deneyim) → sunucu bileşeni rol kontrolü (kapı) → RLS (gerçek sınır).
**Neden:** CVE-2025-29927 middleware'in tamamen atlanabildiğini gösterdi.
**MSSQL notu:** RLS kaybolduğunda güvenlik açığı oluşmaması için servis katmanındaki yetki kontrolü **eksiksiz** yazılır.

### K-15 · `slug_history` + 308 yönlendirme
Editör slug'ı değiştirdiğinde eski adres kalıcı yönlendirmeyle yenisine gider.
**Neden:** Slug değişimi SEO değerini sıfırlar. Tarih tabanlı URL (`/blog/2026/09/...`) **kullanılmıyor** — içerik güncellendiğinde adres eskimiş görünür ve taşımak imkânsızlaşır.

### K-16 · Türkçe slug üretiminde `toLowerCase()` yasak
`'I'.toLowerCase('tr')` → `'ı'`, `'İ'.toLowerCase()` → `i` + birleşen nokta.
**Karar:** Açık harf çevrim tablosu (ç→c ğ→g ı→i İ→i ö→o ş→s ü→u) → ASCII süzme → veritabanında `CHECK` kısıtı son emniyet.

### K-17 · Rezerve slug listesi
`{kategori, category, etiket, tag, arama, search, sayfa, page, 403, api}`
**Neden:** `/projeler/kategori/[slug]` ile `/projeler/[slug]` kardeş route. Slug'ı `kategori` olan bir proje erişilemez hâle gelir.

---

## Ön Yüz

### K-18 · Ortalanmış logo: `grid-template-columns: var(--nav-edge) 1fr var(--nav-edge)`
**Neden `auto 1fr auto` değil:** Sol ve sağ hücreler eşit genişlikte olmazsa logo piksel hassasiyetinde ortalanmaz.

### K-19 · 1120px altında drawer'a düşülür
**Neden:** Türkçe menü etiketleri uzun ("Çelik Konstrüksiyon Sistemleri"); 1024–1280px arasında logoya çarpıyor.

### K-20 · Mobilde ScrollTrigger `pin` kullanılmaz
**Neden:** Adres çubuğu gizlenip görününce viewport yüksekliği değişir, pin kayar. Ayrıca `100vh` yerine `100dvh` kullanılır.

### K-21 · `gsap.matchMedia()` zorunlu, elle `window.innerWidth` yasak
**Neden:** Kırılım değiştiğinde GSAP eski animasyonları otomatik temizler. Elle kontrol orientation değişiminde sızıntı yapar.

### K-22 · Açılış loader'ı yok, aşamalı gösterim var
Poster görseli ilk boyada LCP olarak gelir, video arkada yüklenip çapraz geçişle devralır.
**Neden:** Loader LCP'yi geciktirir ve arama motoru botunun içeriği beklemesine yol açar. Poster ile videonun ilk karesi aynı olacağı için geçiş fark edilmez.

### K-23 · Konfigüratör kendi route grubunda, Lenis'siz
**Neden:** Lenis'in yumuşak scroll'u React Three Fiber canvas'ıyla çakışıyor. Ayrıca kendi `error.tsx`'i var: WebGL desteklenmeyen cihazda çökmek yerine statik galeri + iletişim formu gösteriyor.

### K-24 · Three.js yalnız konfigüratörde, dinamik import
**Neden:** Three.js + R3F ~600 KB. Ana sayfaya girerse performans bütçesi (150 KB) anında aşılır.

---

## İçerik Yapısı

### K-25 · Hizmet ve ürün ikisi de var, farklı açıdan
Körkasa, Kutu Profil ve Hafif Çelik hem hizmet hem ürün olarak yer alıyor.
**Risk kabul edildi:** Çift içerik riski var. Dört kural bunu güvenli kılıyor:
1. Odak anahtar kelimeler farklı olmak zorunda (hizmet: `kutu profil montajı`, ürün: `kutu profil ölçüleri`)
2. Aynı paragraf iki sayfaya kopyalanamaz — %60 üstü örtüşmede uyarı
3. Karşılıklı iç bağlantı zorunlu
4. Her sayfa kendine canonical verir

**Ayrım:** Hizmet = *"nasıl uyguluyoruz"* · Ürün = *"ne satıyoruz"*

### K-26 · Çözüm sayfaları ayrı içerik tipi
8 bölümlü SEO iniş sayfası şablonu (hero, problem, karşılaştırma, avantajlar, teknik dayanak, örnek projeler, SSS, CTA).
**Neden blog değil:** Blog yazıları zamanla eskir; hizmet iniş sayfaları kalıcı olmalı.

### K-27 · Mağaza var, satın alma yok
Ürünler sergilenir, sepet ve ödeme yoktur; her ürün teklif talebine dönüşür.
**Teklif sepeti:** Birden fazla ürün biriktirilip tek teklifle istenir. localStorage'da tutulur, üyelik gerekmez.

### K-28 · `faqs` tek polimorfik tablo
`entity_type` + `entity_id` (boş = genel SSS sayfası).
**Neden:** Başlangıçta `faqs` ve `solution_faqs` diye iki tablo vardı — aynı işi yapıyorlardı. Tek tablo, SSS bloğunun hizmet/ürün/çözüm/proje sayfalarında aynı şekilde çalışmasını sağlıyor. Ek fayda: SSS formatı AI aramalarında en çok alıntılanan yapı.

---

## Konfigüratör

### K-29 · Üyelik kapısı: fiyat + kaydetme + PDF
3D model, ölçü değiştirme ve metraj/tonaj herkese açık.
**Neden bu üçü:** Ziyaretçi değeri görmeden kayıt olmaz. Karartılmış önizleme (blur'lu fiyat kutusu) değerin varlığını hissettirip kayıt motivasyonu yaratıyor.

### K-30 · Anonim kayıt + devralma
Misafir e-posta bırakarak kaydedebilir; `public_token` ile erişir. Aynı e-postayla sonradan üye olursa kayıtlar hesabına devredilir.
**Güvenlik:** Anonim kayıtlara doğrudan tablo erişimi yok — yalnız token alan `security definer` RPC üzerinden.

---

## Mali

### K-31 · Tevkifat opsiyonel alan (2/10 – 10/10)
Yapım işlerinde tipik oran 4/10.
**Neden opsiyonel:** Her faturada uygulanmaz, alıcının niteliğine bağlı. Varsayılan kapalı, gerektiğinde işaretlenir.

### K-32 · Çoklu para birimi: işlem tarihindeki kur kayda yazılır
₺ / USD / EUR. Her kayıtta `para_birimi` + `kur` + `₺_karşılığı` saklanır.
**Neden:** Çelik fiyatları dövize endeksli. Kur kaydedilmezse geçmiş kayıtların değeri bugünkü kurla hesaplanır ve tarihsel raporlar bozulur.

### K-33 · Maliyet ve kâr alanları RLS seviyesinde gizli
`sales` rolü fiyat görür, maliyet göremez.
**Neden:** Arayüz atlatılsa bile veri gelmemeli. Satış personeli kâr marjını görmemeli.

### K-34 · KVKK silme hakkı → anonimleştirme
Faturası olan müşteri "verilerimi silin" derse: kişisel alanlar maskelenir, fatura kaydı vergi kimliğiyle saklanır.
**Neden:** VUK ticari kayıtların 5 yıl saklanmasını zorunlu kılıyor. Tam silme yasal zorunlulukla çakışır. `profiles` kaydı tamamen silinir; bu ayrım KVKK aydınlatma metnine yazılacak.

---

## SEO ve Görünürlük

### K-35 · AI tarayıcılarına tam izin
`GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `CCBot`, `Applebot-Extended` açık + `llms.txt`.
**Bedeli:** İçerik AI eğitiminde kullanılabilir. **Karşılığı:** AI aramalarında kaynak gösterilebilirlik — bu sektörde hızla büyüyen trafik kaynağı.

### K-36 · Admin `X-Robots-Tag: noindex` ile korunur
**Neden yalnız robots.txt yetmez:** `Disallow` taramayı engeller, **indekslemeyi engellemez**. Google başka yerden bağlantı bulursa adresi açıklamasız indeksleyebilir. HTTP başlığı güvenilir yöntem; ikisi birlikte kullanılıyor.

### K-37 · Etiket sayfaları 5 yazıdan azsa `noindex, follow`
**Neden:** İnce içerik arşivleri indeks şişmesinin bir numaralı kaynağı.

### K-38 · Öksüz sayfa denetimi
Hiçbir yerden iç bağlantı verilmeyen sayfa Google tarafından nadiren indekslenir. Admin'de rapor + Bitti Tanımı maddesi.

### K-39 · GA4 + Google Ads + Meta Pixel, çerez onayına bağlı
Onay yoksa script hiç yüklenmez.
**Neden:** KVKK/GDPR şartı. Ayrıca üçüncü parti script yükü performans bütçesine dahil edilip Lighthouse'ta izleniyor.

---

## Kalite

### K-40 · Sıfır statik veri
Ön yüzde görünen hiçbir içerik koda gömülmez.
**Tek istisna:** arayüz mikro-metinleri `next-intl` mesaj dosyalarında (performans), `ui_translations` tablosundan override edilebilir.

### K-41 · Her faz dikey dilim
Bir özelliğin ön yüzü ve admin karşılığı aynı fazda biter.
**Neden:** İlk planda admin 12. fazdaydı; o sırayla iş Faz 11'de dursa *yönetilemeyen* bir site kalırdı — içerik eklenemez, talep görülemezdi.

### K-42 · Beklenen hatalar fırlatılmaz, `Result<T,E>` ile döner
**Neden:** Verisi gelmeyen bir bölüm sayfayı çökertmemeli. Fırlatma yalnız programcı hataları için.

### K-43 · Modül kapatma anahtarı (kill switch)
`/admin/settings/modules` — canlıda sorun çıkaran modül dağıtım yapmadan kapatılır.

### K-44 · Oturum kaydı (session replay) yok
Sıcaklık haritası, öfke tıklaması ve form analizi "tıkanma" noktalarını zaten gösteriyor.
**Neden reddedildi:** Depolama hızla büyür, KVKK riski yüksek, +2 faz.

---

### K-45 · Depo public kalacak
`github.com/davutakbulut/DVT-clk-yapi-group` herkese açık.
**Bilinen bedeli:** Fiyatlandırma yaklaşımı, kâr marjı mantığı, tevkifat kurgusu ve iş stratejisi rakiplere açık. Ürün sahibi bunu değerlendirip public kalmasına karar verdi.
**Zorunlu sonuç:** Gerçek anahtar, şifre veya müşteri verisi **hiçbir koşulda** repoya girmez. `.env.example` yalnız placeholder içerir; GitHub secret scanning açık tutulur.

---

### K-46 · ISR: yayındaki tüm slug'lar build'de ön-üretilir
`generateStaticParams` her içerik tipinde yayındaki **tüm** slug'ları döndürür. Veri katmanı her zaman `unstable_cache` + etiketle önbelleklidir.
**Neden:** Faz 1 deneyi gösterdi ki next-intl rewrite'ı (`/tr/projeler/x` → `/tr/projects/x`) ön-üretilmiş sayfalarda ISR'ı korur, ama build'de var olmayan bir slug rewrite üzerinden **hiç önbelleğe yazılmaz** — her istekte yeniden render edilir (`Cache-Control: private, no-store`). İç yolu önceden ısıtmak da çözmez. İlk plandaki yedek ("ön üretimden vazgeç, yalnız on-demand") tam ters yöndeydi.
**Bilinen bedeli:** Son dağıtımdan sonra yayınlanan yeni içerik, bir sonraki dağıtıma kadar her ziyarette sunucuda render edilir. Veri önbellekli olduğu için maliyet bir DB sorgusu değil, bir React render'ıdır. Yoğun içerik girişinde "yayınla → Vercel deploy hook (gecikmeli, toplu)" seçeneği Faz 7'de değerlendirilir.
**Açık kalan:** Sonuç `next start` içindir; Vercel kenarında ilk dağıtımda ölçülür. Kanıt: `docs/architecture/06-ASSUMPTION-EXPERIMENTS.md`.

### K-47 · Docker'sız veritabanı akışı: PGlite testleri + uzak geliştirme projesi
Yerel `supabase start` (Docker) kullanılmaz. Migration'lar elle yazılır; **PGlite** (süreç içi gerçek Postgres) üzerinde Vitest ile test edilir; ardından ayrı bir **geliştirme** Supabase projesine, doğrulandıktan sonra **üretim** projesine `db push` edilir.
**Neden:** Geliştirme makinesinde Docker yok ve kurulması istenmedi. PGlite, RLS'in dayandığı üç şeyi de destekliyor (`set role`, politika değerlendirmesi, `request.jwt.claims`) — 108 test 83 tabloyu yedi ayrı veritabanında sıfırdan kurup ~4 saniyede koşuyor; `db reset` + pgTAP döngüsü dakikalar sürerdi. CI'da da gizli anahtar gerekmiyor.
**Bilinen bedeli:** `db diff` yok (zaten elle yazıyoruz). Auth akışları, Storage politikaları ve Realtime PGlite'ta taklit edilemez — yalnız uzak projede doğrulanır.
**Güncelleme (2026-09-18):** Ücretsiz planda 2 aktif proje sınırı dolu olduğundan ayrı geliştirme projesi yok; yayına (Faz 12) kadar `clk-yapi-group` projesi geliştirme ortamıdır (içinde canlı veri yok). Yayından önce ayrı bir geliştirme projesi açılır. `db push` hedefi makinece doğrulanır (`scripts/db-push.mjs`) — aynı hesapta başka uygulamaların canlı veritabanları var. PGlite Postgres 18, Supabase 17: sürüme özgü sözdiziminden kaçınılır.
**Yan kazanç:** Uzantı olmadığı için şema uzantısız kaldı → MSSQL geçişinde (K-02) bir engel daha az.

### K-48 · Şema sözleşmeleri prosedürle uygulanır, yetkiler açıkça verilir
Tekrarlayan DDL (`updated_at` tetikleyicisi, slug indeksleri, yayın kolonları, RLS politikaları) `app_private` şemasındaki prosedürlerle eklenir. Her tabloda önce platformun varsayılan yetkileri **geri alınır**, sonra yalnız gereken yetki verilir.
**Neden:** 83 tabloda elle tekrar, bir tabloda `with check`'in ya da EN slug indeksinin unutulmasını garanti eder. Açık yetki ise çift kemerdir: Supabase yeni tabloyu varsayılan olarak API rollerine tam yetkili açar; RLS tek savunma olmamalı.
**Bilinen bedeli:** Kolonların bir kısmı `create table` içinde görünmez (`call app_private.publishable(…)` ile gelir). Karşılığı: `npm run db:report` katalogdan tam görünümü üretir.

### K-49 · Medya boru hattı: build dışı betikle WebP varyantları, Storage'da düz dosya
Görseller yükleme anında (Faz 3'te betikle, Faz 5'ten sonra admin yükleyicisiyle) **sharp** ile WebP'ye çevrilir: 480/960/1440 px varyantlar + en çok 1920 px tam boy + 16 px blur yer tutucu (`blur_data_url`). Yollar `media_library.variants` JSONB'de tutulur; ön yüz `core/storage.mediaSrcSet` ile `srcset` kurar. Kayıt id'si içerik hash'inden türetilir; betik yeniden koşunca aynı dosya aynı kaydı günceller.
**Neden:** Supabase görsel dönüştürme API'si Pro plana bağlı ve istek başına ücretli; `next/image` optimizasyonu ise Vercel'de kaynak görsel başına kota tüketir ve ilk isteği yavaşlatır. Dönüşümü bir kez yapıp CDN'e düz dosya koymak hem ücretsiz planda çalışır hem MSSQL/başka depolamaya taşınırken (K-02) hiçbir platform özelliğine bağımlı değildir.
**Bilinen bedeli:** Yeni bir kırılım genişliği gerekirse tüm görseller yeniden işlenir (betik zaten yeniden çalıştırılabilir). Depolama ~2× (tam boy + varyantlar); 166 dosya için ~105 MB, ücretsiz planın 1 GB sınırının çok altında.
**Kapsam dışı:** Video kodlama — ffmpeg geliştirme makinesinde yok; poster kareleri ve mobil/masaüstü ayrı encode Faz 6'da (hero) ele alınır. Kaynak dosyalar `assets/` altında git dışı arşiv olarak kalır.

### K-50 · Menü öğesi, route'u olmadan gösterilmez
`menu_items.internal_path` yalnız `src/i18n/routing.ts` içindeki `pathnames` anahtarlarından biriyse render edilir; aksi hâlde öğe (ve boş kalan üst başlığı) sessizce düşer. Menü yapısı (0014) baştan tam yazılır; her faz kendi route'unu ekleyince ilgili bağlantı kendiliğinden görünür.
**Neden:** Sayfası olmayan bağlantı ölü bağlantıdır (404) — "öksüz sayfa yok" kuralının tersi. Menüyü faz faz seed etmek ise panelden yapılmış düzenlemeyle çakışır; yapıyı bir kez yazıp süzmek iki sorunu da çözer.
**Bilinen bedeli:** Faz 4 sonunda header'da yalnız marka, dil değiştirici ve (kapalı) CTA görünür; menü Faz 7–11 boyunca dolar. Süzme `buildMenuTree` içinde tek yerdedir ve testle kilitlidir.

### K-51 · Panelde service-role yok: davet OTP bağlantısıyla; modül API'si `index.ts` + `server.ts`
Kullanıcı daveti `auth.admin.inviteUserByEmail` (service-role) yerine `signInWithOtp({ shouldCreateUser: true })` ile yapılır: kişi e-postadaki bağlantıyla girer, profili `member` olarak oluşur, rolü super_admin panelden atar. Modüllerin dış API'si üçe ayrılır: `index.ts` istemci bileşenlerine de inebilen ihracatlar (bileşenler, saf yardımcılar), `server.ts` yalnız sunucuda çalışan veri katmanı (`next/headers`), `actions.ts` Server Action'lar (doğrudan içe aktarılır; barrel üzerinden yeniden dışa aktarım üretim paketinde referansı düşürüyor — Faz 5'te E2E yakaladı).
**Neden:** Kural 4 service-role anahtarını istekle erişilebilen hiçbir yerde istemiyor; davet için de istisna açılmadı. `index.ts`'e sunucu-yalnız kod girince istemci bileşeni (`error.tsx`) onu içe aktardığında derleme kırıldı; iki giriş noktası sınırı ESLint'te görünür kılar.
**Bilinen bedeli:** Davetli kişi ilk girişte `member`dır; rol ataması ikinci adımdır (panelde tek tıkla). İki giriş dosyası: yeni modül iskeleti ikisini de açar.

### K-52 · Tarayıcıda Supabase istemcisi yok; oturum özeti `/api/me`
İstemci bileşenleri oturum durumunu `@supabase/ssr` tarayıcı istemcisiyle değil, çerezli `/api/me` uç noktasından (ad + personel mi) okur. Giriş action'ı `redirect()` yerine `redirectTo` döner; form tam sayfa yönlendirmesi yapar.
**Neden:** Tek oturum yöneticisi sunucudur (middleware yeniler, Server Action yazar). Tarayıcıda ikinci bir istemci aynı çerezi yönetmeye kalkınca yarış ve hata ayıklama yüzeyi büyür; anon anahtarla istemciden veri çekmek de "veri sunucuda" kuralını (K-46) gevşetirdi. Action içi 303 yönlendirmesi + RSC gezinmesinde Set-Cookie'nin uygulanma sırası tarayıcıya bağlı; tam sayfa yönlendirme kesin.
**Bilinen bedeli:** Header'da hesap durumu bir ek `fetch` ile gelir (private, no-store); `pageshow` ile tazelenir. Realtime gibi istemci-tarafı abonelikler gerektiğinde (Faz 10 bildirimler) ayrı, salt-okunur bir istemci kararı verilir.

### K-53 · Zengin metin v1'de Markdown: sunucuda render, izinli etiket kümesi
İçerik gövdeleri (hakkımızda, hizmet, blog…) veritabanında Markdown olarak tutulur; `src/lib/markdown.ts` başlık (h2–h4), paragraf, liste, kalın/italik, bağlantı, alıntı ve çizgiyi HTML'e çevirir. Her metin parçası kaçırılır, yalnız `https:`/`/`/`mailto:`/`tel:` href'leri kabul edilir; çıktı `dangerouslySetInnerHTML` ile basılır. Tiptap/editör yok.
**Neden:** Blok editörü (Tiptap + JSON şema) v1'de 1 hafta iş ve ayrı bir bağımlılık kümesi; içerik ekibi bir kişi. Markdown veritabanında taşınabilir (K-02), diff'lenebilir, çeviri makinesine düz metin olarak verilebilir; sanitize edilmiş küçük bir dönüştürücü XSS yüzeyini kapalı tutar.
**Bilinen bedeli:** Tablo, görsel yerleştirme ve iç içe liste yok; gerektiğinde Faz 9 (blog) ya da Faz 18'de editör kararı yeniden açılır — depolama biçimi değişmeden.

### K-54 · Tasarım rehberleri depoda, tasarım sistemi kararı tek dosyada
`.claude/skills/ui-ux-pro-max` (GitHub'ın en çok yıldızlı tasarım skill'i — kural indeksi; Python arama motoru ve CSV'leri depoya alınmadı, plugin kurulumuyla gelir) ve `.claude/skills/frontend-design` (Anthropic) proje skill'i olarak eklendi. Aracın `--design-system` çıktısı marka prototipiyle birleştirilip `references/clk-design-system.md` MASTER dosyasına yazıldı; ön yüz tasarım işi bu dosyayla başlar.
**Neden:** Faz 6'da ürün sahibi tasarımı yetersiz buldu; sorun ön yüzün boş olması (yalnız "Yapım aşamasında") kadar tasarım kararlarının yazılı olmamasıydı. Araç önerilerinden markayla çelişenler (ikinci vurgu rengi "safety orange", Plus Jakarta Sans) açıkça reddedildi; marka prototipi kazanır.
**Bilinen bedeli:** Skill metinleri üst kaynaktan kopya; güncellemesi elle. Tam veri tabanlı arama için `/plugin install ui-ux-pro-max@ui-ux-pro-max-skill` gerekir.

### K-55 · Başlangıç içeriği: tanımlayıcı metin seed edilir, iddia edilmez
Hero, hakkımızda ve hizmet açıklamaları gibi **tanımlayıcı** metinler migration'la başlangıç içeriği olarak yazılır (yalnız tablo boşsa, yalnız TR yayında, EN makine taslağı onaysız). Müşteri yorumu, proje, ekip üyesi, sertifika, fiyat gibi **iddia** taşıyan veriler boş başlar; sayısal istatistik seed edilmez.
**Neden:** Boş bir site tasarım kalitesini görünmez kılar (Faz 6'da ürün sahibi "tasarım rezalet" dedi — sayfa yalnız "Yapım aşamasında" idi). Hizmet açıklaması firmanın ne yaptığını anlatır, doğrulanması gereken bir olgu öne sürmez; prototipteki brief de aynı metinleri içerir. Yorum/proje/sertifika ise gerçek dünyada karşılığı olmayan bir iddiaya dönüşür.
**Bilinen bedeli:** `conventions.test.ts` "boş başlar" listesinden `services` çıkarıldı; ürün sahibi hizmet metinlerini panelden gözden geçirmeli (yayından kaldırabilir).

### K-56 · Service-role yalnız cron işlerinde; ziyaretçi yazımı security definer RPC ile
`leads`, `email_queue`, `notifications` anonim yazıma kapalıdır. Ziyaretçi formu `submit_lead(jsonb)` **security definer** RPC'sine gider: doğrulama, talep, kuyruk satırları ve rol bildirimi tek transaction'da; anonim taraf tabloları görmez. Kuyruğu boşaltan cron (`/api/cron/mail`) `CRON_SECRET` ile korunan makine isteğidir ve `createServiceClient` (RLS'i atlar) yalnız `src/core/jobs/**` içinden çağrılır; ESLint başka her yerde içe aktarımı reddeder.
**Neden:** Kural 4 service-role'ü kullanıcı isteğiyle erişilen yollardan uzak tutar; formun kendisi RLS'in gerçek sınır kaldığı yoldur (RPC içi doğrulama + kısıtlar). Cron ise kullanıcı bağlamı olmayan bir iş: oturum yok, RLS'in koruyacağı "kim" yok. Alternatif (pg_cron + pg_net) uzantı gerektirir (K-47 uzantısızlık) ve mail sağlayıcı sırrını veritabanına taşırdı.
**Bilinen bedeli:** İki gizli anahtar (CRON_SECRET, SUPABASE_SECRET_KEY) Vercel ortamında tanımlanmalı; yerelde cron elle tetiklenir. Süreç içi hız sınırı tek instance'ı korur — üretimde Upstash beklenir.

### K-57 · AI tarayıcılarına açık izin; çerez onayı tek birinci-taraf çerezde
`robots.txt` yayın bayrağı açıkken GPTBot, ClaudeBot, PerplexityBot, ChatGPT-User, Google-Extended, CCBot, Applebot-Extended ve OAI-SearchBot'a **açıkça** izin verir; `/llms.txt` veritabanından site özeti sunar. Çerez onayı `clk_consent` adlı tek JSON çerezinde (sürüm, zorunlu=true, analitik, pazarlama, tarih; 180 gün, SameSite=Lax) tutulur; üçüncü taraf CMP yok.
**Neden:** 02-SEO: AI cevaplarında görünmek klasik SEO'dan ayrı hazırlık ister ve varsayılan şablonlar bu botları engeller. Onay için üçüncü taraf CMP (Cookiebot vb.) kendi scriptini ve çerezlerini getirir; KVKK'nın istediği şey açık onay + geri alınabilirlik — bunu 60 satırlık kendi bandımız karşılar ve onay durumu sunucuda da okunabilir (`cookies()`), Faz 23 analitik scriptlerini buna göre yükler.
**Bilinen bedeli:** Onay metni ve kategori listesi kendi bakımımızda; ileride "onay kaydı sunucuda tutulmalı" gereksinimi çıkarsa `consent_logs` tablosu eklenir (çerez sürümü v2).

### K-58 · Teklif sepeti tarayıcıda yaşar; kalem adları sunucuda dondurulur
Sepet oturum/hesap gerektirmez: `localStorage` (`clk_basket`) içinde ürün id + varyant id + miktar + not tutulur; sunucuya yalnız kimlikler ve miktar gider. `submit_lead` RPC'si ürün adını, ölçü etiketini ve stok kodunu **veritabanından** okuyup `lead_items` satırlarına anlık görüntü olarak yazar; taslak ya da silinmiş ürünler sessizce atlanır, 50 kalemden fazlası reddedilir.
**Neden:** Fiyat yok (K-27), dolayısıyla "sepet" bir alışveriş değil, bir teklif isteğinin kalem listesidir — misafir akışı doğal olanıdır ve veritabanına anonim sepet tablosu (temizlik, GDPR) eklemeyi gerektirmez. İstemciden gelen metinlere güvenmeyerek satış ekibi her zaman o anki gerçek katalog adını görür; ürün sonradan silinse bile talep okunabilir kalır.
**Bilinen bedeli:** Sepet cihaza bağlıdır (başka cihazda görünmez) ve JS ister; JS'siz kullanıcı ürün sayfasındaki "Teklif iste" bağlantısıyla tek ürün için form doldurur. Faz 19 CRM'de giriş yapan müşteri için sunucu sepeti eklenebilir.

### K-59 · Fiyat rehberi herkese açık, malzeme fiyat tablosu değil
`material_prices` anonime kapalıdır (0008, K-29: konfigüratörde fiyat üyeye özel). Fiyat rehberi ise bilinçli olarak herkese açık bir SEO sayfasıdır (01-PUBLIC-PAGES "Ton Fiyatları"). Çelişki `get_price_guide_by_slug` ile çözülür: **security definer** RPC yalnız `status='published'` ve o dilde yayındaki rehberin satırlarını, kaynak fiyat × min/max çarpan olarak **türetilmiş** biçimde döndürür; tablo, kod, not ve geçmiş dışarı çıkmaz. Rehber sayfasına `Offer`/`PriceSpecification` şeması eklenmez (aralık tahmindir, teklif değildir).
**Neden:** Alternatif, `material_prices`'a anonim SELECT açmaktı — o zaman işçilik, bağlantı ve kaplama fiyatları da (rehberde olmasa bile) herkese açılırdı. Definer RPC "ne yayınlandıysa o görünür" sınırını tam olarak çizer; fiyat bir yerde güncellenince rehber otomatik tazelenir (`touch_price_guide`), panel `stale_after_days` ile "bayat" uyarısı verir.
**Bilinen bedeli:** RPC'nin WHERE koşulu RLS yerine geçer — değiştirilirken `price-guides.test.ts` (taslak → null, anonim tablo → hata) yeşil kalmalı. Hesaplayıcının metraj girdisi Faz 23'e kadar analitiğe yazılmaz.

### K-60 · Yorum carousel'i yerel scroll-snap; Google yorumları "bekleyen" başlar
Carousel Embla yerine CSS `scroll-snap` + küçük bir istemci bileşeniyle yapılır: sürükleme, dokunma ve klavye kaydırma tarayıcıdan gelir; oklar, noktalar ve otomatik kayma (hover/odakta durur, `prefers-reduced-motion`'da başlamaz) bileşende. Google Places'tan çekilen yorumlar `pending` yazılır, metin/puan salt-okunurdur; yayın kararı insanındır. Rozet ve `AggregateRating` yalnız yayındaki yorumlardan, şema yalnız yorumun bağlı olduğu varlık sayfasında.
**Neden:** Embla ~8 KB gzip ve ayrı bir bağımlılık; istenen davranışların tamamı yerel kaydırmayla karşılanıyor ve erişilebilirlik (klavye, dokunma) tarayıcıdan gelir. Google yorumu herkese açık olsa da sitede hangi yorumların öne çıkacağı editoryal karardır (K-08 ile tutarlı); spam ya da alakasız yorumlar otomatik yayınlanmaz. Şema kapsamı 02-SEO'nun Google politikası notudur.
**Bilinen bedeli:** Sonsuz döngü (loop) yok — son karttan ilke "atlar". Google en çok 5 yorum döndürür; tam arşiv istenirse üçüncü taraf toplayıcı gerekir. Proje/ürün sayfalarında yorum bölümü slotu hazır, JSON-LD hizmetle başladı.

### K-61 · Kill switch bayrağı herkese açık; elle yönlendirmeler middleware'de bellekten
`modules.enabled` `is_public=true` olur: kapalı modülün route'u `notFound()` verir, menü bağlantısı `getMenu` içinde süzülür, ana sayfa bölümü render edilmez — üçü de aynı anonim okumaya dayanır. Elle yönlendirmeler (`redirects`) middleware'de uygulanır: liste `/api/redirects`'ten (etiketli önbellek, admin kaydedince düşer) 60 sn'de bir çekilip instance belleğinde tutulur; yalnız eşleşen isteklerde 301…410 döner ve isabet arka planda (`record_redirect_hit`, security definer) sayılır.
**Neden:** Bayrak gizli kalsaydı her sayfa sunucu oturumuyla okumak zorunda kalır ya da RPC gerekirdi; bayrağın kendisi sır değildir (sayfa zaten 404). Yönlendirme için her isteğe veritabanı yolculuğu eklemek CVE-2025-29927 sonrası "middleware ince kalsın" ilkesiyle çelişir; 60 sn'lik bellek listesi bunu sıfıra indirir. `next.config` redirects derleme zamanlıdır, editörün anında kaydetmesine izin vermez.
**Bilinen bedeli:** Yeni yönlendirme en geç 60 sn içinde (instance başına) etkinleşir; çok instance'lı Vercel'de her instance kendi saatini tutar. `record_redirect_hit` anonim çağrılabilir — yalnız sayaç artar, kötüye kullanım en fazla sayacı şişirir.

### K-62 · Para hesabı kuruş tamsayısıyla; durumlar türetilir; rol-duyarlı yazma
Satış, fatura ve tahsilat tutarları TypeScript'te kayan nokta yerine kuruş tamsayısı (kur çarpımında BigInt) ve yarım-yukarı yuvarlamayla hesaplanır — 0007'nin CHECK kısıtlarıyla (round(…, 2)) birebir. Hakediş ve fatura durumları tahsilatlardan `recalc_sale_payments` ile türetilir; "vadesi geçti" saklanmaz, `due_date < today` ile okunur. Satış kaydında admin temel tablolara (maliyet dahil), `sales` rolü maliyetsiz görünümlere yazar; gider tablosu sales için hiç yüklenmez.
**Neden:** 0,1 + 0,2 ≠ 0,3: kayan nokta ile hesaplanan toplam CHECK'e takılır ve satış kaydedilemez; kuruş tamsayısı deterministiktir. Türetilen durum, gece çalışan bir "vade kontrol" cron'una bağımlılığı kaldırır (cron dursa bile ekran doğru). Rol-duyarlı yazma K-33'ün "arayüzde gizlemek yetmez" ilkesinin uygulamasıdır: sales rolü maliyet kolonunu göremediği gibi yazamaz da (guard tetikleyicisi).
**Bilinen bedeli:** İki yol (tablo/görünüm) iki kod dalı demektir; test dosyaları her ikisini de sürer. Tevkifat oranı ve KDV hesabının vergi mevzuatına uygunluğu ürün sahibinin muhasebesince doğrulanır (K-31) — yazılım hesabı doğru yapar, oranı seçmez.

### K-63 · İzleyici: onay iki kemerle, kimlik sunucuda tuzlanır, paket tek RPC ile
İzleyici tarayıcıda yalnız `clk_consent.analytics=true` ise başlar; `/api/analytics/collect` aynı çerezi sunucuda yeniden okur, yoksa paketi 204 ile atar (istemci atlatılsa bile veri girmez). Ziyaretçi kimliği tarayıcıda rastgele üretilir, sunucu `md5(tuz + kimlik)` saklar; tuz `site_settings.analytics.salt` (gizli) ilk kullanımda üretilir. Paket zod ile doğrulanır, bot UA süzülür, IP maskelenir, ardından `ingest_analytics` security definer RPC'si tek işlemde yazar (K-56). Web Vitals PerformanceObserver ile kütüphanesiz ölçülür.
**Neden:** 06-ANALYTICS "onay yoksa hiç yüklenmez" ilkesi tek başına istemciye güvenir; sunucu denetimi ikinci kemerdir. Tuzlu özet, veritabanı sızsa bile ziyaretçi kimliğinin geri döndürülememesini sağlar; tuz değişirse eski özetler eşleşmez (ziyaretçi sayımı sıfırlanır — bilinçli). `web-vitals` paketi ~2 KB ama ek bağımlılık; dört gözlemci 40 satır.
**Bilinen bedeli:** Playwright/E2E tarayıcısı bot sayılır — testler `?e2e_track=1` ile açıkça izin alır, bu bayrak yalnız bot süzgecini gevşetir (onay yine gerekir). Attention ölçümü yalnız `main section[id]` bölümlerinde; INP yaklaşımı `event` gözlemcisinin en uzun süresidir (resmi INP algoritması değil).

### K-64 · Hata takibi kendi tablomuzda; logger raporlar; CSP önce yalnız raporlar
Üçüncü parti hata servisi (Sentry vb.) yok: tarayıcı ve sunucu hataları `/api/errors` üzerinden `report_error` RPC'sine düşer, sunucuda parmak izine (kaynak | modül | sayı/uuid maskeli mesaj | stack ilk satırı) göre gruplanır. `logger.error` çağrıları otomatik raporlanır (aynı hata dakikada bir; test ortamında kapalı), çağıran kod değişmez. 404'ler tarayıcıdan raporlanır ki bot tarayıcıları sunucuda süzülsün. CSP `Report-Only` başlığıyla başlar; ihlaller aynı tabloya `csp` modülüyle düşer.
**Neden:** 06-ANALYTICS "üçüncü parti yok, veri bizde" ilkesi; ücretsiz plan ve KVKK açısından hata servisine kişisel veri göndermemek. Zorlayıcı CSP, Next.js'in satır içi scriptleri ve üçüncü parti etiketler yüzünden ilk günde siteyi kırardı — rapor birikince zorlamaya geçilir.
**Bilinen bedeli:** Sunucu tarafı raporlama kendi origin'e fetch'tir (Vercel'de yanıttan sonra kesilebilir; kritik hatalar console'da da kalır). `unsafe-inline`/`unsafe-eval` içeren rapor politikası güvenlik sağlamaz, yalnız envanter çıkarır.

### K-65 · Konfigüratör geometrisi saf TypeScript'te, sahne yalnız çizer; profil kesitleri görsel, ağırlık veritabanından
`buildStructure(params, rules)` prototip v4'ün `build()` fonksiyonunun bire bir portudur ve Three.js'e bağımlı değildir: eleman listesi (grup, profil anahtarı, uç noktalar, boy), paneller (köşe noktaları, alan), plakalar, civata sayısı döner. `Scene` bu listeyi çizer; Faz 27 metraj aynı listeden hesaplanır — 3D ile metraj tek kaynaktan gelir, sayılar sahneden okunmaz. `domain/profiles` yalnız kesit çizim ölçülerini tutar; kg/m `steel_profiles` tablosundan gelir (K-55, tohum yok). Eleman grubu → profil kodu eşlemesi `configurator_rules.profile_map` ile panelden değiştirilir.
**Neden:** Vitest'te WebGL yok; geometri testleri (aks sayısı, eleman sayısı, alanlar) elle doğrulanan sayılarla saf fonksiyona yazılır. Metrajın sahneyle ayrışması "3D'de görünen ≠ fiyatlanan" hatasını yapısal olarak engeller.
**Bilinen bedeli:** Kesit ölçü tablosu (`SECTIONS`) koddadır; yeni profil kodu eklenirse görsel için varsayılan IPE300 kesiti kullanılır (metraj etkilenmez).

### K-66 · Metrajda bilinmeyen ağırlık sıfır değil "yok"tur
`computeTakeoff` kg/m'si girilmemiş profil için ağırlığı `null` döner, tonajı yalnız bilinen satırlardan toplar ve eksik kodları listeler; arayüz "—" ve "kg/m girilmedi: …" uyarısı gösterir. Varsayılan kesit tablosu (`domain/profiles`) ağırlık taşımaz.
**Neden:** Sıfır ya da tahmini bir kg/m, tonajı ve Faz 28 fiyatını sessizce yanlış yapar; müşteri karşısına "uydurma" sayı çıkar (CLAUDE.md "asla"). Eksikliğin görünür olması ürün sahibini kataloğu doldurmaya zorlar.
**Bilinen bedeli:** Katalog boşken metraj "ağırlıksız" görünür; Faz 28 fiyat kutusu tonaj tamamlanmadan hesaplanmaz.

### K-67 · PDF = tarayıcının yazdırma akışı; fiyat üyeye birim fiyat tablosuyla istemcide hesaplanır
Konfigürasyon çıktısı için PDF kütüphanesi (jsPDF, react-pdf ~1 MB) eklenmez: `/konfigurator/k/[token]/yazdir` yazdırma CSS'li sade bir sayfadır, "PDF olarak kaydet" tarayıcıda yapılır. Üyeye fiyat için sunucu `material_prices`'tan (RLS: yalnız oturumlu) birim fiyat tablosunu okuyup istemciye verir; kaydırıcı her değiştiğinde fiyat istemcide anında güncellenir. Ziyaretçiye tablo hiç gönderilmez (kapı sunucuda). Kaydederken metraj ve fiyat **sunucuda** yeniden hesaplanır; istemciden gelen sayı kabul edilmez.
**Neden:** Bundle boyutu ve bakım; fiyat canlı olmalı (RSC turu olmadan). K-29 kapısı "istemcide gizle" değil "sunucudan gönderme" ile sağlanır.
**Bilinen bedeli:** Yazdırma çıktısının görünümü tarayıcıya bağlıdır (antet/altbilgi). Üye, birim fiyatları ağ sekmesinden görebilir — üyeye zaten gösterilen bilgidir.

### K-68 · IndexNow sitemap farkından; RSS yalnız blog; üçüncü parti "ping" yok
IndexNow gönderimi içerik eylemlerine değil, saatlik cron'a bağlıdır: iş `sitemap.xml`'i okur, `lastmod`'u son başarılı koşudan yeni olan URL'leri tek istekle gönderir. Modül eylemleri (yayınla/güncelle) IndexNow'u bilmez. RSS yalnız blog için üretilir (ürün/proje beslemesi yok); Google için ek ping yapılmaz (kaldırıldı; sitemap yeter).
**Neden:** Sitemap zaten "yayındaki tüm URL'ler + son değişiklik"in tek kaynağı; her modüle bildirim eklemek (K-07/K-08 kuralları, dil bazlı yayın) tekrar ve hata üretirdi. Saatlik gecikme kurumsal site için kabul edilebilir.
**Bilinen bedeli:** `lastmod`'suz URL'ler (statik sayfalar) yalnız ilk koşuda gönderilir; anahtar yoksa ya da site indekslenebilir değilse iş sessizce `not_configured` döner (heartbeat'e yazılmaz, canlılık uyarısı üretmez).

### K-69 · İkinci hat yedek: PostgREST ile JSON dışa aktarım + PGlite'ta geri yükleme tatbikatı
Supabase'in günlük anlık görüntüsüne ek olarak `scripts/backup-export.mjs` tüm public tabloları ve auth kullanıcılarını JSON'a alır; `scripts/backup-restore-drill.mjs` boş bir PGlite'a şim + tüm migration'ları uygulayıp satırları tipli `insert`'lerle (jsonb/dizi/üretilmiş sütun farkındalığıyla) geri yükler, sayıları karşılaştırır ve süreyi raporlar. Tatbikat üretime dokunmaz ve Docker/pg_restore gerektirmez.
**Neden:** "Denenmemiş yedek yedek değildir" (05-ENVIRONMENTS). Yerelde `pg_dump` yok; PGlite test altyapısı zaten şemayı sıfırdan kurabiliyor — aynı yol yedeğin bütünlüğünü de kanıtlar. İleride MSSQL'e geçişte JSON dışa aktarım taşıma girdisi olur.
**Bilinen bedeli:** Storage nesneleri ve şifre özetleri kapsam dışı (Supabase anlık görüntüsünden döner). JSON'da SQL NULL ile jsonb `null` ayırt edilemez → not-null jsonb sütunlarda `'null'::jsonb` kabul edilir. Dışa aktarım kişisel veri içerir: `backups/` gitignore'da, şifreli diske alınır.

### K-70 · `sideEffects: false` — barrel içe aktarımı istemciye sunucu kodu sürüklemesin
`package.json`'da `sideEffects: ["*.css"]`. Modül barrel'ları (`index.ts`) hem bileşen hem önbellekli veri fonksiyonu dışa aktarır; istemci bileşeni yalnız bileşeni kullansa da webpack, yan etki varsayımıyla veri katmanını (ve supabase-js'i, 88 KB gz) istemci paketine alıyordu.
**Neden:** Ana sayfa JS'i %58 küçüldü; modül sınırı kuralı (yalnız `index.ts`) korunurken bedeli sıfırlandı.
**Bilinen bedeli:** Yan etkiye dayanan bir modül (kayıt/polyfill) eklenirse bayrağın dışına alınmalı; şu an yalnız CSS böyle.

### K-71 · Hero videosu betikle üretilir; header'da logo başta, dar ekranda dil + sepet üst barda
Hero videosu panelden ham yüklenmez: `scripts/hero-video-build.mjs` kaynağı `-g 1` ile (her kare keyframe) iki çözünürlükte kodlar, posteri ilk kareden üretir ve aktif hero kaydına bağlar. Header ortalanmış logodan "logo + menü solda, araçlar sağda" düzenine geçti; 1280 px altında dil değiştirici ve sepet ana satırdan çıkıp üstte ince bir bara taşınır.
**Neden:** Normal GOP'lu videoda `currentTime` scrub takılır (03-RESPONSIVE-ANIMATION); panelden yüklenen ham dosya bu garantiyi vermez. Header'da 7 menü öğesi + logo + dil + sepet + hesap + CTA 1024–1280 arasında sıkışıyordu; öğeleri gizlemek yerine ikinci satıra almak her kırılımda erişilebilir tutar (K-50).
**Bilinen bedeli:** Video değişince betik yeniden çalıştırılır (ffmpeg gerekir; `FFMPEG_PATH`). < 1280 px'te header 104 px (üst bar 40 + satır 64). `-g 1` dosyayı ~2,5 kat büyütür (2,6 → 6,4 MB); `reduced-motion`/`saveData`'da video hiç yüklenmez.

### K-72 · Tipografi: Archivo + Geist + Geist Mono, `display: swap`
Başlık Archivo (değişken; genişlik ekseni %116 ile geniş kesim), gövde Geist, teknik etiketler Geist Mono. Fontlar `block` ile yüklenir (önce `swap` denendi; yedekten marka fontuna görünür geçiş ürün sahibince istenmedi) ve ilk girişte yükleyici fontları açıkça yükler.
**Neden:** Google alt kümeleri ayrı dosyalardır; Türkçe'ye özgü harfler `latin-ext` dosyasındadır. `optional` ile bu dosya ilk ~100 ms'de yetişmezse o sayfa görünümünde `ş ğ İ ı` yedek fontla, geri kalan harfler marka fontuyla çiziliyordu. Syne'ın sedilli harf çizimi de zayıftı. Üç yeni font Türkçe glifleri tam ve tutarlı içerir; değişken oldukları için ağırlık başına dosya yoktur.
**Bilinen bedeli:** `swap` yavaş bağlantıda kısa bir yedek-font anı (FOUT) gösterir; next/font'un metrik uyumlu yedeği kaymayı (CLS) önler. Laboratuvar LCP'si metin boyamasına bağlı sayfalarda bir miktar gecikebilir. Önceki marka fontu kararı (01-DESIGN-SYSTEM) bu kararla değişti.

### K-73 · İngilizce yayın: ürün sahibinin açık talimatı onay sayılır, meta'da işaretlenir
K-08 EN yayını için insan onayı ister. Ürün sahibi 2026-09-18'de İngilizce sitenin tamamlanmasını istedi; mevcut makine taslakları gözden geçirilip `translation_meta.en = {machine: true, reviewed: true, approved_via: "urun-sahibi-talimati-2026-09-18"}` ile yayınlandı. `reviewed_by` boştur; panelde bir dil uzmanı onayladığında dolar.
**Kapsam dışı:** yasal sayfalar ve mail şablonları (K-08 listesi) — hukuki sorumluluk taşır, İngilizcesi insan eliyle girilir.

### K-74 · İlk giriş yükleyicisi: kurulum animasyonu gerçek ilerlemeye bağlı, içerik altta render edilir
İlk girişte (oturumda bir kez) tam ekran yükleyici: çelik çerçeve, yükleme ilerledikçe kurulur (zemin → kolonlar → makaslar → aşıklar → çaprazlar → bulonlar; mahyada kaynak kıvılcımı). İlerleme = hero videosunun akışla indirilmesi %70 + `load` %20 + fontlar %10; en az 1,4 sn, en fazla 7 sn. Hero videosu scrub modunda `fetch` ile tamamen indirilip blob olarak bağlanır.
**Neden:** Ürün sahibi, video ve görseller hazır olmadan sitenin açılmasını istemedi; scrub'ın takılmadan çalışması için videonun tamamının bellekte olması zaten en sağlam yoldur. 03-RESPONSIVE-ANIMATION'daki "loader yok" kararı bu kararla değişti.
**Bedeli ve sınırları:** Gerçek kullanıcıda ilk anlamlı boyama gecikir. Bunu sınırlamak için katman varsayılan gizlidir ve yalnız satır içi betik `html.clk-loading` eklerse görünür (JS yoksa çıkmaz); `navigator.webdriver` olan ortamlarda (E2E, Lighthouse, otomasyon) kapalıdır; sayfa katmanın altında tam render edildiği için arama motorları içeriği görür; React çalışmazsa CSS animasyonu 9. saniyede katmanı kaldırır. `<html>` sınıfı hidrasyondan önce eklendiği için `suppressHydrationWarning` kullanılır.

**Güncelleme (2026-12-23):** Yükleyici artık hero videosunu beklemez. Yeni ana sayfa hero'su (düz `<video>`) ilerleme olayı yayınlamadığı için perde ana sayfada her zaman 7 sn üst sınıra takılıyordu; ürün sahibi geç açılmayı bildirdi. İlerleme = `load` %70 + fontlar %30; en az 0,7 sn, en fazla 2,5 sn; satır içi betik 4. saniyede perdeyi ve kaydırma kilidini her koşulda kaldırır.

### K-75 · Ürün kataloğu firmanın kendi işinden türetilir; standart tablo değeri uydurma sayılmaz
Katalog, `assets/` altındaki gerçek iş fotoğraflarının gösterdiği dört ürün hattıyla kuruldu (kutu profil karkas, alçıpan karkası, hafif çelik, körkasa). Genel bir çelik profil listesi (IPE/HEA/HEB…) eklenmedi: firmanın bunları sattığına dair bir veri yoktu. Açıklamalar sistemi ve tipik uygulamayı anlatır, karşılaştırmalar nitelikseldir. Ölçü tablolarındaki kg/m değerleri TS EN 10219 kutu profillerin kesit alanından türeyen standart değerlerdir (DB testi 40×40×2 = 2,31'i doğrular).
**Neden:** "Asla uydurma" kuralı (CLAUDE.md) ürün gamını da kapsar; görseller elimizdeki tek doğrulanabilir kaynaktı. Yayımlanmış standart değeri firma iddiası değildir.
**Kapsam dışı:** fiyat, stok miktarı, üretim kapasitesi, teslim süresi, referans — bunlar WhatsApp/teklif akışında insanla konuşulur. Stok kodları (`KP-…`, `KK-…`) iç adlandırmadır; ürün sahibi değiştirebilir.

---

### K-76 · Sahadan videolar: tıklanınca yüklenen, çerezsiz gömme; kaynak YouTube ya da kendi dosyamız
**Karar:** Ana sayfadaki video şeridi `field_videos` tablosundan gelir. Kaynak ya YouTube kimliği ya da medya kütüphanesindeki video dosyasıdır (CHECK ile tutarlı). Kart ilk yüklemede yalnız kapak görselidir; iframe/`<video>` kullanıcı tıklayınca oluşturulur ve YouTube `youtube-nocookie.com` alan adından gömülür.
**Neden:** YouTube gömmesi ~1 MB betik ve üçüncü taraf çerezi getirir → ilk yüklemede LCP/INP'yi ve çerez onayı yükümlülüğünü etkiler. Tıklayınca yükleme ikisini de ortadan kaldırır. Kendi dosyamız seçeneği, YouTube'a koymak istenmeyen saha görüntüleri içindir (Storage, dikey MP4).
**Sonuç:** Tohum veri yok; kayıt yoksa bölüm çizilmez. Panelde İçerik grubunda ayrı sayfa. Büyük dosyalar için öneri YouTube (Storage kotası ve bant genişliği).

### K-77 · İçerik yokken: saha videoları firmanın kendi fotoğraflarından derlenir; yorum UYDURULMAZ, davet kartı gösterilir
**Karar:** Ürün sahibi iki bölümün ana sayfada dolu görünmesini istedi. (1) Saha videoları: elde gerçek video yoktu (`assets/videos` altındakiler stok görüntü — katedral animasyonu, bulut). `scripts/field-videos-build.mjs`, `assets/` altındaki gerçek iş fotoğraflarından dört dikey derleme video üretir (çelik ara kat, hol karkası, çatı terası, kutu profil karkas), Storage'a yükler ve `field_videos` satırlarını yazar. Başlıklar yalnız görüneni adlandırır; alıntı satırı "Saha fotoğraflarımızdan derleme" der. (2) Yorumlar: yayında yorum yokken bölüm, "İlk değerlendirmeyi siz yazın" davet kartıyla görünür; ilk gerçek yorum onaylanınca carousel'e döner.
**Neden:** Sahte müşteri yorumu CLAUDE.md'de yasak; ayrıca yanıltıcı ticari uygulamadır (6502 sayılı Kanun, Ticari Reklam Yönetmeliği) ve Google yapılandırılmış veri kurallarına aykırıdır. Stok videoyu "şantiyemizden" diye sunmak da aynı sorunu taşır. Fotoğraf derlemesi gerçektir ve ne olduğu kartta yazar.
**Sonuç:** Gerçek çekimler geldikçe panelden eklenir, derlemeler pasife alınır. Yer, metrekare, müşteri adı gibi doğrulanamayan bilgi yazılmadı. Veri HATASINDA bölüm hâlâ hiç çizilmez (Kural 3); davet kartı yalnız "sıfır yorum" durumudur.

### K-78 · Örnek yorum: etiketli, ortalamaya ve yapılandırılmış veriye girmez
**Karar:** Ürün sahibi yorumlar alanını içerikle görmek istedi. Uydurma müşteri adı/övgüsü yazılmadı. `testimonials.is_sample` (0045) eklendi: örnek kayıt sitede "Örnek yorum" rozetiyle görünür, metni örnek olduğunu söyler, `RatingBadge` ortalamasına ve `reviewJsonLd` çıktısına girmez. Yalnız `source = 'manual'` kayıt örnek olabilir (CHECK). Kayıtlar `scripts/sample-testimonials.mjs add|remove` ile yazılır; migration'da tohum yok.
**Neden:** Sahte yorum yanıltıcı ticari uygulamadır ve Google'ın yorum şeması kurallarını ihlal eder; etiketli örnek ise kimseyi yanıltmaz ve tasarımın gerçek veriyle nasıl duracağını gösterir.
**Sonuç:** Yayına çıkmadan önce `remove` çalıştırılır (ROADMAP engelleyiciler). Gerçek yorum gelince örnekler silinir.

### K-79 · Tasarım kuralları dosyası; bölüm başlıkları tek kalıp
**Karar:** Kararsız kalınan tasarım noktaları `docs/design/04-DESIGN-RULES.md`'de tutulur. İlk uygulama: "Sahadan videolar" ve "Müşteri değerlendirmeleri" bölümleri ortalanmış/iki renkli başlıktan `SectionHeading` kalıbına (numaralı kicker, sola hizalı, cümle düzeni) çekildi; altın vurgu ve 20px köşeler sistem tokenlarına (`--color-accent*`, `--radius-2`) döndürüldü.
**Neden:** Referans görsellerden alınan renk ve köşe dili, "keskin, endüstriyel" sistemle çelişiyordu; bölümler farklı sitelerden kesilmiş gibi duruyordu.
**Sonuç:** Referans görsel yalnız yerleşim fikri verir. Tek istisna yüzen WhatsApp penceresi.

### K-80 · Konfigüratör seçim sayfası; her yapı türü kendi adresinde
**Karar:** `/konfigurator` artık 3D açmaz, yapı türünü seçtirir (kartlar, Three.js yüklenmez). Türler: `/konfigurator/hol` (mevcut çelik hol — prototip v4) ve `/konfigurator/cok-katli` (yeni — `_archive/prototypes/katlı-konfigurator.html`). Eski paylaşım bağlantıları (`/konfigurator?w=&l=&e=…`) hol sayfasına 307 ile yönlenir. Üst çubukta "Tüm konfigüratörler" bağlantısı.
**Çok katlı:** saf geometri `domain/multiStorey.ts` (aks ≤ en büyük aralık, her katta ana + tali kiriş, radye kuralı); sahne `InstancedMesh` ile (20 kat × 60×80 m ≈ 9 bin eleman → birkaç çizim çağrısı). Kurallar `configurator_rules.multi_storey` anahtarında, panelden düzenlenir (Konfigüratör → Kurallar). Ağırlık yalnız profil kataloğunda kg/m varsa gösterilir — uydurma değer yok. İlk sürümde kayıt/fiyat yok; "teklif al" bağlantısı var.
**Not:** Ürün sahibinin gönderdiği `Çelik Konstrüksiyon- konfigurator_v4.html`, arşivdeki `configurator-v4.html` ile bayt bayt aynıdır — yani zaten yayındaki hol konfigüratörüdür; ayrı bir tür olarak eklenmedi.
**Yeni tür eklemek:** route + `Configurator.types.<key>` mesajları + seçim sayfasındaki `TYPES` dizisine bir satır.

### K-81 · Konfigüratör mobilde: tuval tam ekran, ayrıntılar sağdan açılan panelde; geri bağlantısı seçim sayfasına
**Karar:** <1024px'te ölçüler/istatistik/metraj/kayıt paneli sayfanın üstünde uzun bir sütun olmak yerine sağdan açılan panele taşındı (`ConfiguratorFrame`, iki konfigüratör ortak kullanır). Tuval ekranı kaplar; üstünde kısa özet ("18 × 53 m · 954 m²") ve "Ölçüler ve metraj" düğmesi durur. Panel kapalıyken `inert` + görünmez; Esc, dışarı dokunma ve ✕ kapatır, odak düğmeye döner. Panel genişliği en çok %86 → modelin bir şeridi görünür kalır. Üst çubuktaki geri bağlantısı konfigüratörün içindeyken `/konfigurator` (seçim), seçim sayfasındayken ana sayfaya gider.
**Neden:** Mobilde kullanıcı 3D modeli görmek için uzun formu kaydırmak zorundaydı; model konfigüratörün asıl içeriği.

### K-82 · Vercel dışı barındırma: cPanel/VPS için kendi kendine yeten paket
**Karar:** Ürün sahibi siteyi Node.js destekli cPanel hosting'e kurmak istiyor. `NEXT_OUTPUT=standalone` ile isteğe bağlı bağımsız çıktı eklendi (Vercel ve dev etkilenmez); `scripts/cpanel-package.sh` derler, sırları ayıklar, Linux `sharp` ikililerini ekler, Passenger başlangıç dosyası (`app.js`) ve cron betiği ile zip üretir. Üretim ortamı Vercel dışında `SITE_ENV=production` ile bildirilir (indeksleme koşulu). Rehber: `docs/processes/06-DEPLOY-CPANEL.md`.
**Neden sunucuda derleme yok:** paylaşımlı hosting bellek limiti (2 GB) `next build`'e yetmeyebilir; ayrıca kaynak kod ve geliştirme bağımlılıkları sunucuya hiç çıkmaz.
**Bulgu:** bağımsız sunucuda `HOSTNAME` belirli bir ada ayarlanırsa middleware'in iç yeniden yazımları dış vekil isteğe dönüşüyor (307 döngüsü / EPROTO 500) → `0.0.0.0` sabit.

### K-83 · Oturum çerezi yalnız jeton taşır (`encode: 'tokens-only'`)
**Bulgu:** Canlı hosting'de (cPanel, ön vekil) başarılı girişte 502 alınıyordu; yanlış şifrede 200. Neden: Supabase oturum çerezi kullanıcı nesnesiyle birlikte birkaç KB → vekilin yanıt başlığı sınırını aşıyordu (paylaşımlı sunucuda ayar değiştirilemez).
**Karar:** `@supabase/ssr` istemcilerinde `cookies.encode = 'tokens-only'`. Çerez yalnız erişim/yenileme jetonunu taşır. Güvenli: uygulama hiçbir yerde `session.user`'a güvenmez, her zaman `getUser()` ile doğrular (K-14). Canlıda doğrulandı: giriş 200 → `/admin`.

### K-84 · Auth geri dönüş adresleri site ayarından; tek kullanımlık bağlantılar onay düğmesiyle
**Bulgu:** Canlıda üyelik doğrulama e-postasındaki bağlantı `https://0.0.0.0:3000/tr/giris` adresine düşüyordu: `/auth/callback` mutlak adresi `request.nextUrl.origin`'den kuruyordu ve Passenger arkasında bu `HOSTNAME:PORT`. Ayrıca bağlantı "otp_expired" veriyordu: e-posta tarayıcıları/ikinci tıklama tek kullanımlık jetonu tüketiyor.
**Karar:** Mutlak adresler `getSiteUrl()`'den. token_hash bağlantıları GET'te doğrulanmaz: küçük bir onay sayfası (düğme) gösterilir, doğrulama POST'ta yapılır. Supabase e-posta şablonları Türkçe ve `{{ .SiteURL }}/auth/callback?token_hash=…` biçiminde (Supabase'in kendi /verify yönlendirmesi yerine).
**Ek (canlı önbellek):** Passenger çok süreçli → `cacheMaxMemorySize: 0` (yalnız standalone): panelden kaydedilen ayarlar her süreçte anında görünür.

### K-85 · Panelde form içi medya yükleme (MediaPicker); dosyalar Storage'da, kayıt media_library'de
**Karar:** Görsel/video/belge seçen her panel alanı (`MediaSelect`, 23 alan / 10 form) `MediaPicker`'a geçti: kütüphaneden seç YA DA aynı alandan yükle. Yükleme mevcut boru hattından geçer (WebP varyantları, içerik-hash id, kullanıcı oturumu + RLS); dosya `media/<klasör>/` altına gider (klasör içerik türüne göre: products, projects, blog, hero, team, clients, certificates, seo…), satır `media_library`'ye yazılır, formdaki gizli alan `media_library.id` taşır. Ürün sahibinin "sunucudaki klasöre yüklensin, yolu veritabanına yazılsın" isteği böyle karşılanır: yol `media_library.storage_path`'te, dosya Storage'ta (paylaşımlı hosting diski dağıtımda silinir ve dev/paylaşım ortamlarından erişilemez → uygun değil).
**Neden:** Görsel eklemek için önce Medya sayfasına gidip sonra formda listeden bulmak iki adımdı; kullanıcı tek adım istedi.

### K-86 · Sosyal medya: footer'da yuvarlak ikon düğmeleri, panelde ikonlu satır yönetimi
**Karar:** `social.links` ayarı korunur (`{platform,url}[]`). Footer'da `SocialLinks` (yuvarlak 40px çizgi düğme, hover'da çelik mavisi dolgu — 04-DESIGN-RULES §3'ün "yuvarlak yalnız ikon düğmesinde" kuralı). İkon URL'den tanınır (`src/lib/social/socialPlatform.ts`), panel etiketi erişilebilir ad. Panel: Ayarlar → Sosyal Medya (`/admin/settings/social`) — satır ekle/kaldır, ikon anında; genel ayarlardaki "platform | URL" metin alanı kaldırıldı (tek düzenleme yeri). Uydurma hesap adresi yazılmadı; liste ürün sahibi girene dek boş, footer'da bölüm çizilmez.
**Ek:** WhatsApp şablonunda `{{url}}` yoksa sayfa adresi mesajın sonuna eklenir (firma, ziyaretçinin hangi sayfadan yazdığını görür).

### K-87 · Panel listelerinde kapak küçük resmi + büyütme
**Karar:** İçerik listeleri (ürün, ürün kategorisi, proje, blog, hizmet, çözüm, ekip, referans, sertifika) ilk sütunda 44px kapak küçük resmi gösterir; tıklayınca yerleşik `<dialog>` ile tam boy açılır (Esc, dışarı tıklama, ✕). Küçük resim `w480` varyantından, büyük hâli tam boydan; liste sorguları kapağı `thumb:media_library!<fk>(storage_path, variants)` gömüsüyle tek istekte alır (ek sorgu yok). Görseli olmayan satırda çizgili boş yer tutucu → satır hizası bozulmaz. Bileşenler `admin-shell` (`Thumb`, `thumbSrc`); `ServicesTable` de aynı bileşeni kullanır.
**Neden:** Ürün sahibi listede hangi kaydın görselinin olduğunu görmek ve düzenleme sayfasına girmeden bakmak istedi.

### K-88 · Ürün sayfası = seçici: ölçü/kalınlık/kalite/boy/adet → ağırlık → teklif sepeti
**Karar:** Ölçü tablosu (kg/m ya da H×B) olan her ürün sayfası, ürün sahibinin kutu-profil.html prototipine göre "seçici" düzeninde açılır: başlık altı kısa gerçekler şeridi (+ otomatik "N ölçü"), koyu panelde ölçekli kesit çizimi (TS EN 10219 köşe yarıçapları; boruda daire), seçim paneli (kesit grubu → H×B → et kalınlığı çipleri → kalite → boy/özel boy → adet), kg/m · bir boy · toplam, kesit değerleri (A, Ix, Iy, Wx, Wy, ix, iy, u), "Teklif sepetine ekle"; altında filtrelenip sıralanan, aranan, satırı seçime aktaran ölçü tablosu. Ölçü verisi olmayan ürünler eski basit düzende kalır. Sepet kalemi kalite/boy/kg/toplam niteliklerini taşır; aynı ölçü farklı kalite/boy ayrı kalemdir; sepette ve panelde talep kaleminde görünür (`lead_items.attributes`).
**Veri:** `products.options` (kaliteler, stok boyları, özel boy, birim), `products.facts`, `product_variants.variant_group` + `props`; panelde "Seçici" bölümü ve genişletilmiş varyant satırı (Excel'den sekmeli yapıştırma). Kutu profil: 331 ölçü (nominal, TS EN 10219-2 + 7850 kg/m³; K-75 gereği standart değer uydurma sayılmaz), 4 SSS ve teknik özellikler prototipten (ürün sahibinin dosyası) alındı.
**Tasarım:** Prototipin sarı işaret rengi yalnız çizimdeki ölçü oklarında kaldı (teknik çizim dili); arayüzde vurgu çelik mavisi, köşe ≤ 4px (04-DESIGN-RULES). Fiyat yok (K-27).

### K-89 · Ürün görselleri yalnız gerçek kaynaktan; panel dışı değişiklikte önbellek ucu
**Karar:** Görseli olmayan 61 ürünün kapakları için önce firmanın kendi fotoğrafları tarandı; ürünün gerçekten göründüğü 6 ürüne (I-profiller, beyaz alçıpan) kapak + galeri atandı (`scripts/product-covers.mjs`). Çimento, membran, OSB gibi kalemlerde elimizde fotoğraf yok: bunlara uydurma görsel konmaz; ürün sahibi tedarikçi/üretici görselleri verir ya da açıkça onaylarsa serbest lisanslı (Unsplash/Pexels) genel ürün fotoğrafı indirilir (markalı ambalaj görünmeyen). Betikle yapılan değişiklikler panelden geçmediği için `/api/cron/revalidate` ile önbellek düşürülür.

### K-90 · Ürün sayfası = örnek sayfalar: açık başlık + aile çubuğu, genel kesit motoru (10 kesit türü), plaka modu, tıklanınca 3B
**Karar:** Ürün sahibinin 15 örnek sayfası (`_archive/prototypes/urun-sayfalari/`, verileri `csv/`) tek bir genel seçici motoruyla sunulur. Başlık artık koyu bant değil: kırıntı → **aile çubuğu** (aynı kategorideki yayındaki ürünler, yatay kaydırılır, geçerli sayfa işaretli) → her kelimesi ayrı satırda büyük başlık + giriş metni → gerçekler şeridi. Kesit türü (`options.draw`: box, pipe, I, Itaper, U, L, T, flat, trap, plate) 2B çizimi, 3B dış hattı ve tablo sütunlarını belirler; plaka türü kg/m² × plaka ebadı (hazır ebat ya da özel G×U) ile hesaplar; trapez levha boyu + faydalı örtü alanı; yüzey seçimi (siyah/galvanizli/antipaslı/ham/alüminyum/paslanmaz) galvaniz kaplama payını (≈85 µm) not eder. Gruplar kodla tutulur (`variant_group.code`, etiketleri `options.groups` iki dilli); kalite/ebat/yüzey listeleri grup bazlı olabilir. Ölçü anahtarı (`size_key`), `kg_per_m2` ve geometri (`dims`) varyant satırındadır (`0047`).
**3B:** Örnek sayfalardaki three.js görünümü (kesit ekstrüzyonu, canvas dokuları, RAL renkleri) ürün sayfasına eklendi; K-24 korunur — three.js YALNIZ "3B" düğmesine basılınca `import('three')` ile iner, ilk yüke girmez (E2E bunu ölçer).
**Veri girişi:** Panelde varyant alanı örnek sayfaların CSV biçimini (başlık satırı: `k;g;s;v;lbl;dim;kg;kgm2;…;d_h;d_b…`) doğrudan kabul eder; eski boru biçimi de çalışır. `scripts/import-product-families.mjs` 15 aileyi (sac tipleri mevcut DKP/siyah/galvaniz/baklavalı ürünlerine dağıtılarak; lama ve T profil yeni, yalnız TR yayında) varyant + özellik + SSS + gerçekler + kısa açıklama ile içe aktardı. Değerler standart tablo değerleridir (K-75); EN yalnız kısa etiketlerde makine taslağı.

### K-91 · Renk sistemi = örnek sayfaların koyu paleti; site tokenları `base` katmanında
**Karar:** Ürün sahibi örnek sayfaların palet ve koyu görünümünü tüm site için istedi: zemin `#12161c`, yüzey `#1a1f27`, metin `#ecebe7` / ikincil `#a7afbc`, çizgi `#2b323d` / `#3a4250`, koyu bant lacivert `#0e1622`, **altın işaret `#f2c230`** (vurgu zemin/çizgi ve koyu zeminde vurgu metni, 11:1), odak mavisi `#7aa7f0`. Birincil buton her zeminde açık zemin + koyu metin (`.btn-dark` karşılığı); hover durumları her yerde açıkça tanımlı. **Altın azaltıldı (ürün sahibi):** sayfa geneli vurgu (kicker, bağlantı, ikon, çizgi, logo çubukları) açık çelik `#b9c6d8`; altın yalnız seçicideki seçili çip, 2B/3B düğmesi ve çizim ölçü oklarında. Header/footer/koyu bantlar lacivert değil, sayfa zeminiyle aynı (`#12161c`, çizgiyle ayrılır); yalnız çizim paneli ve tablo başlığı lacivert `#0e1622`. "Altın vurgu yok" kuralı (04-DESIGN-RULES §2) bu kararla değişti. Admin teması dokunulmadı.
**Kök neden (hover'da kaybolan buton):** shadcn'in Tailwind teması `:root { --color-accent: var(--accent); --color-border: var(--border) }` satırlarını `theme` katmanına yazıyordu; aynı `<html>` öğesinde katman sırası özgüllüğü yendiğinden sitede `--color-accent` ve `--color-border` boş kalıyor, `background: var(--color-accent)` geçersizleşip zemin kayboluyordu. Site tokenları `tokens` yerine `base` katmanına alındı (theme'den sonra) — kalıcı çözüm; adları değiştirmeye gerek kalmadı.

### K-92 · Mobil yoğunluk: ≤ 640 px'de orantılı ölçek, 2 sütun kart, tek satır çip
**Karar:** Küçük ekranda aynı anda daha fazla içerik doğru sırada görünsün diye tek bir kesme noktasında (≤ 640 px) token ölçeği daralır: bölüm boşluğu 3,5rem → 2,25rem, başlık ölçeği (display 30–40 px, h2 24–30 px, h3 18 px), header 64+40 → 56+36 px; gövde metni 16 px KALIR (okunaklılık). Bileşenler: kart ızgarası 2 sütun (min 150 px), kart iç boşluğu 12 px, özet 2 satıra kırpılır, görselsiz kartta yer tutucu 16:7; kategori çipleri tek satır yatay kaydırma; hero kaydırma 220 → 180 dvh; ürün başlığı/gerçekler/seçici kompakt (gerçekler 2 sütun, çizim 240 px, panel 16 px, tablo 12 px); Tailwind `gap-8/10/12` yardımcıları utilities katmanında daraltılır. Dokunma hedefleri ≥ 36–44 px korunur.
**Ölçüm (390×844):** ürün listesi 30.622 → 8.924 px, ana sayfa 8.540 → 6.204 px, ürün detayı 10.349 → 8.072 px, hizmetler 3.208 → 1.764 px; yatay taşma yok; axe temiz.

### K-93 · Mobil ürün sayfası ayrıntıları: kaydırmalı kırıntı/çipler, ikonla açılan arama, doğal başlık kırılımı
**Karar:** (1) Sayfa yolu tüm detay sayfalarında tek satır ve yatay kaydırmalı (`ui/Crumbs`), ilk boyamada sona (geçerli sayfaya) kaydırılmış gelir; ≤ 640 px'de 11 px. (2) Ölçü tablosundaki kalınlık çipleri mobilde tek satır kaydırma. (3) Mobilde arama girişi gizli; segmentin solundaki büyüteç ikonu (40 px, `aria-expanded`) girişi açar — alan kazancı; masaüstünde giriş hep görünür. (4) Ürün adı her kelime ayrı satır yerine doğal kırılır (sığıyorsa tek satır). (5) Footer telif satırı mobilde 10 px (tek satır).

### K-94 · Ürün adları başlık düzeni; kartta kategori küçük, "Öne çıkan" görsel üstü rozet
**Karar:** Veritabanındaki TAMAMI büyük harf ürün/kategori adları başlık düzenine çevrildi (`scripts/title-case-product-names.mjs`: Türkçe İ/ı kuralı, kısaltmalar MDF/OSB/XPS/HEA/PVC/HDPE… korunur; karışık yazılmış adlara dokunulmaz). Kartta kategori etiketi cümle düzeni ve addan küçük (`.card-kicker`); "Öne çıkan" kartı uzatan çip yerine görselin sağ üstünde yarı saydam küçük rozet (`.card-badge`). E2E artığı yayınlanmış "E2E Ürün …" kayıtları silindi.

### K-95 · Mobil menü düğmesi = canlı logo ikonu
**Karar:** Mobil header'da hamburger kaldırıldı; menüyü logonun kademe ikonu açar (`BrandIcon animated`, 44 px dokunma alanı, `aria-label` "Menüyü aç"). Çubuklar soldan sağa sırayla 2,5 px yükselip iner (2,4 s döngü) — dokunulabilirlik ipucu; oran değişmez (viewBox 40×30). `prefers-reduced-motion`'da animasyon yok. Marka imzasında mobilde yalnız yazı kalır (ikon düğmede), masaüstünde imza eskisi gibi bütün. Ayrıca ürün sayfasında **yüzey seçilince seçici otomatik 3B görünüme geçer** (doku/kaplama 2B çizimde görünmez).

### K-96 · Blog iç bağlantı ve zenginleştirme betiği
**Karar:** Mevcut üç yazıya `scripts/enrich-blog-internal-links.mjs` ile satır içi iç bağlantılar (ürün ölçü sayfaları, hizmetler, çözüm, konfigüratör, diğer yazılar) ve sonlarına bağlamlı "profil seçimi / süreyi kısaltan hazırlık / malzeme kalitesi" + "ilgili yazılar ve hizmetler" bölümleri eklendi; okuma süresi yeniden hesaplandı. Eklenen metin genel bilgi ve sitedeki gerçek sayfalara işaret eder; uydurma sayı/proje yok (K-75). Betik `<!-- k96 -->` işaretiyle yeniden çalıştırılabilir; yeni yazılar için PLAN'a satır eklenir. Toplam iç bağlantı: 20 / 15 / 14.

### K-97 · Mobil çekmece içeriği
**Karar:** Çekmece bağlantıları soldan kademeli girer (45 ms aralık, `--i` sırası; azaltılmış harekette yok), her bağlantı numaralı ("01"), üstte slogan (site ayarı), altta hızlı iletişim (telefon/e-posta, `tel:`/`mailto:`), sosyal bağlantılar ve CTA. Tümü site ayarlarından gelir; boş alan gösterilmez.

### K-98 · Footer satır başı ikonları
**Karar:** Footer sütun başlıkları (kurumsal → bina, hizmetler → anahtar, ürün & proje → kutu; bağlantı yollarından türetilir) ve iletişim satırları (telefon, e-posta, adres, saat) 16 px çizgi ikonuyla başlar; dekoratif (`aria-hidden`), açık çelik tonda. İkon seti `Footer.tsx` içinde sabit yol tanımlarıdır (markasız, genel).

### K-99 · Geliştirici imzası tek ayardan her yere
**Karar:** "Davut Akbulut | Dijital Web Ajansı" imzası `site.developer` ayarından (Site Ayarları → geliştirici adı + isteğe bağlı bağlantı) okunur ve şu noktalara yayılır: footer alt satırı ("Tasarım ve yazılım: …", bağlantı varsa `rel="author"`), `<meta name="author">` / `creator` / `designer` / `developer` etiketleri, JSON-LD `WebSite.creator`, `/humans.txt`, `/llms.txt` Credits bölümü, `X-Developed-By` yanıt başlığı (yapılandırma sabiti), yönetim paneli kenar çubuğu altı. Ayar boşsa hiçbiri görünmez (Kural 1). Kaynak koduna yorum satırı eklenmedi: React yorumları HTML'e yazmaz.

### K-101 · Dağıtımda önceki derlemenin statik parçaları korunur
**Karar:** cPanel paketine son 3 derlemenin `_next/static` dosyaları eklenir (`deploy/static-history/`, `cp -n`). Böylece dağıtım anında açık sayfalar eski chunk/css'i bulmaya devam eder; ürün sahibinin bildirdiği "Refused to apply style… MIME text/html" ve chunk 404 hataları yalnız dağıtım penceresine özgüydü.

### K-100 · Dört metraj konfigüratörü (çatı-cephe, ara kat, çit-korkuluk, alçıpan) tek motorla
**Karar:** Ürün ve hizmet kataloğuna bağlı dört yeni konfigüratör: **çatı & cephe kaplama** (trapez/sandviç: levha adedi, m², kg, vida, mahya, oluk), **ara kat platformu** (kolon ızgarası, HEA/IPE ana-tali kirişler, betonaltı trapez + beton, merdiven, korkuluk), **çit & korkuluk** (kutu profil direk/kuşak, çubuk/lama/panel dolgu, boya yüzeyi, galvaniz payı), **alçıpan bölme duvar** (levha, C/U profil, vida, bant, dolgu, taş yünü). Ortak arayüz `SimpleConfigurator` (kaydırıcı/seçim/anahtar alanlar → anlık hesap, **3B sahne varsayılan** (`SimpleScene`: R3F, tek InstancedMesh kutular, OrbitControls; ürün sahibi diğer konfigüratörlerle aynı deneyimi istedi) + 2B SVG şema geçişi, istatistik, metraj tablosu, satır/tümünü teklif sepetine ekle, URL paylaşımı, taslak). Three.js yalnız bu route grubunda ve dinamik import (K-24). Kurallar `configurator_rules.{cladding,mezzanine,fence,drywall}` JSON (panel → Konfigüratör kuralları); varsayılanlar standart tablo değerleridir (K-75), `steel_profiles` boş olsa da çalışır. Sepet satırları kural dosyasındaki ürün slug'larına bağlanır (trapez-sac, cati/cephe-sandvic-paneli, hea, ipe, betonalti-trapez-saci, kutu-profil, lama, beyaz/yesil/kirmizi-alcipan, tas-yunu). Hesaplar ön boyutlandırma/metrajdır; statik hesap değildir (sayfa notu + site yasal uyarısı).

### K-102 · Site içi arama: tek RPC, uzantısız Türkçe normalizasyon, önbellek + hız sınırı
**Karar:** `search_site(locale, q, limit)` (0049) yayındaki ürün (ad, kısa/uzun açıklama, kullanım alanları, **ölçü tablosu stok kodları**), blog yazısı, hizmet, çözüm, proje, sayfa (yasal/genel) ve genel SSS içeriğinde arar; eşleşen alanı (`title/excerpt/body/variants`), çevresinden 150 karakterlik parçayı ve ağırlıklı sırayı döner. Normalizasyon `app_private.search_norm`: ç ğ ı ö ş ü / İ → ASCII + lower (unaccent/pg_trgm uzantısı YOK; PGlite'ta da çalışır). RLS altında anonim: taslaklar sızmaz.
**Yük:** istemci 250 ms gecikme + önceki isteği iptal + son 30 sorgu bellek önbelleği + 2 karakter altı istek yok; `/api/search` IP başına 60/dk, sunucu tarafı `cached()` 5 dk (içerik etiketleriyle düşer), yanıt `max-age=60, s-maxage=300`. Aynı sorgu için veritabanına en fazla 5 dakikada bir gidilir.
**Arayüz:** header'da büyüteç (hesap menüsünün solunda; `/` kısayolu): ≥1024 px header altında ortalanmış panel, mobilde tam ekran katman (16 px giriş → iOS yakınlaştırmaz); sonuçta tür rozeti, başlık, "Başlıkta / Özette / İçerikte / Ölçü tablosunda" etiketi, `<mark>` vurgulu parça; ok tuşları + Enter; Enter/“tüm sonuçlar” → `/arama?q=` (SSR, JS'siz form, noindex, robots disallow).

### K-111 · Yeni ana sayfa: "malzeme + uygulama" iki yollu hero, veriden kategori/hizmet/proje vitrinleri, panelden bölüm metinleri

**Bağlam:** Ürün sahibi 2026-10-09'da yeni ana sayfa prototipini verdi (`clk-grup-yeni-anasayfa.html`): firma artık iki iş kolunu eşit ağırlıkla anlatıyor — yapı malzemesi satışı ve çelik yapı uygulaması. Eski ana sayfa (scroll-scrub video hero + hakkımızda + hizmet kartları) bunu taşımıyordu. Prototipteki hizmet/proje/yazı/kategori verisi zaten veritabanındaki kayıtlarla örtüşüyor (K-106 ile girilmişti).

**Karar:**
- **Bölüm sırası:** hero (iki sütun: başlık/giriş/üç düğme/konfigüratör notu + "Malzemesini satıyoruz" / "Uygulamasını yapıyoruz" yol kartları, sayfa içi çapalar `#malzeme` / `#uygulama`) → ürün grubu şeridi → 01 Malzeme satışı → 02 Uygulama → 03 Neden çelik + süreç → 04 3D konfigüratör → 05 Projeler → 06 Saha → 07 Yorumlar → 08 Blog → iletişim bandı. **Hakkımızda bölümü ana sayfadan kalktı** (yalnız `/hakkimizda`).
- **Sıfır statik veri:** kategori kartları `product_categories` (+ yeni `icon_key`, CHECK `app_private.is_category_icon_key`, panelde seçilir) ve o kategorideki yayındaki ürün adları (en çok 8, fazlası "+N"); öne çıkan hizmet = ilk `is_featured` hizmet (öne çıkanlar `highlights`, kapak ya da teknik çizim); grup kartları `services.page.groups` + veritabanındaki hizmetler (mühendislik grubuna konfigüratör ve fiyat rehberi bağlantıları, modül açıksa); "neden çelik" ve süreç **hizmetler sayfasıyla aynı kaynaktan** (`services.page.why` / `.steps`) — iki yerde görünür, tek yerden düzenlenir; konfigüratör listesi `ENGINE_KINDS` + `Configurator.types`; projeler mevcut `ProjectsSection` (5 proje + "Sıradaki proje sizinki olsun" CTA kartı); iletişim bandı `contact.phone/email` + yorumlar bağlantısı.
- **Bölüm metinleri** `site_settings` `home.page` (0060; `/admin/pages/home` › bölüm formu, editör düzenler): hero üst etiket, ikincil düğmeler, not, yol kartları; malzeme başlık/açıklama/3 "neden"/teklif kartı; uygulama başlık/açıklama; konfigüratör başlık/açıklama/düğme; projeler başlık/CTA kartı; iletişim başlık/açıklama. **Hero başlık/giriş/birincil düğme tek kaynak `hero_media`** (0061 metni günceller; başlıkta satır sonu = yeni satır); `home.page.hero.title/lede` ikilemesi kaldırıldı.
- **Hero videosu (K-119 ile değişti: kaydırmalı video geri geldi):** scroll-scrub kalktı; aktif `hero_media` videosu varsa sessiz döngüde arka planda, koyu degrade altında; `prefers-reduced-motion`'da yalnız poster. Video/poster alanları panelde aynı yerde.
- **Tasarım:** prototipin yerleşimi, bölüm sırası ve bilgi mimarisi alındı; lacivert/gök mavisi paleti, 12 px köşe, Barlow yazı tipi ve kendi logosu **alınmadı** (04-DESIGN-RULES §0.3, §8f) — site tokenları, `SectionHeading` numaralı kicker, ızgaralı lacivert bandlar K-106 CTA bandıyla aynı dil. Header'a telefon bağlantısı eklendi (≥ 1280 px, `contact.phone` varsa).
- **Kaldırılanlar:** ana sayfada `AboutSection` ve `ServicesSection` kullanımı (bileşenler duruyor: hakkımızda sayfası / ileride), `HeroVideo` scrub bileşeni çağrısı (dosya duruyor, K-24 kararıyla birlikte ileride silinebilir).
- **Bilinen bedeli:** ana sayfa artık ürün, hizmet, proje, ayar ve blog önbelleklerinin hepsine bağlı — herhangi birinin `revalidateTag`'i ana sayfayı yeniler (zaten `revalidatePath('/')` çağrılıyordu). Kategori ikonu seti 10 anahtarla sınırlı; yeni kategori türü için migration + bileşen birlikte güncellenir.

### K-112 · İletişim adresi ve konum haritası: tıklanınca yüklenen Google Haritalar çerçevesi

**Bağlam:** Ürün sahibi 2026-10-13'te firma adresini verdi (Mihrabat Sokak, Bahçeşehir 2. Kısım, No: 4/266, Başakşehir / İstanbul) ve iletişim sayfasına konum haritası istedi. Adres/harita bağlantısı alanları `site_settings`'te vardı ama boştu; footer ve iletişim satırları değer gelince kendiliğinden görünüyordu.

**Karar:**
- **Veri** (0062/0063): `contact.address` (TR/EN), `contact.map_url` ("Yol tarifi al" bağlantısı) ve yeni `contact.map_embed_url` (gömme adresi). Üçü de `/admin/settings` › genel ayarlardan düzenlenir; gömme alanına Google'ın `<iframe …>` çıktısı olduğu gibi yapıştırılabilir (`extractMapEmbedUrl` `src`'yi ayıklar).
- **Kaynak sınırı:** gömme adresi yalnız `https://{www.,maps.}google.com/maps…` (CSP `frame-src` ile aynı; başka alan adı, http, `javascript:` reddedilir — sunucu eylemi ve okuma tarafı aynı işlevi kullanır).
- **Gizlilik + performans:** çerçeve **yalnız "Haritayı göster"e basılınca** oluşturulur (K-76 ağır medya kuralı; tıklamadan Google'a istek gitmez, çerez yazılmaz → çerez izni kategorisi gerekmez). Kapakta adres, düğme, "Yol tarifi al" (yeni sekme) ve bunu söyleyen not.
- **Koordinat uydurulmadı:** iğne Google'ın adres çözümlemesinden gelir. Kapı numaralı tam metin Google'da yanlış bölgeye (Ispartakule) düştüğü için sorgu "sokak + mahalle + posta kodu" (0063; tarayıcıda doğrulandı: Google "Mihrabat Sk." etiketine iğne koyuyor; sokak OpenStreetMap'te de aynı mahallede). **İğne sokak düzeyindedir**; bina düzeyi için ürün sahibi Google İşletme kaydının gömme adresini panele yapıştırır.
- **Yerleşim:** iletişim sayfasında bilgi satırı (adres düz metin + "Yol tarifi al" + "Haritada gör" çapası) ve formun altında `#konum` bölümü; footer iletişim sütununda adres (harita bağlantılı); ana sayfa iletişim bandında adres kartı. Adres boşsa hiçbiri çizilmez.
- **Bilinen bedeli:** Google gömmesi anahtarsız `output=embed` biçimini kullanır (resmî Embed API anahtarı yok); Google bu biçimi kaldırırsa panelden `…/maps/embed?pb=…` adresi girilir. JSON-LD `PostalAddress` hâlâ tek satır `streetAddress` (ilçe/il ayrı alan değil).

### K-113 · Renk paleti logodan: lacivert zemin kademeleri, gök mavisi vurgu, beyaz en üst kademe; altın kaldırıldı

**Bağlam:** Ürün sahibi 2026-10-13'te logo dosyalarını verdi (`alternatif logolar/`: koyu zeminli ana logo, tek renk, açık zeminli) ve "renklerimi, hiyerarşimi, renk paletimi ona göre düzenle" dedi. Site K-91'den beri nötr koyu palet (#12161c) + açık çelik vurgu + altın işaret kullanıyordu; logonun laciverti ve gök mavisi yalnız konfigüratör sahnesinde vardı. K-111'de prototipin paleti "tasarım kuralı gereği" alınmamıştı; bu karar onu tersine çevirir (renkler prototipin değil **logonun** rengi).

**Karar:**
- **Ölçüm:** logo renkleri pikselden ölçüldü (JPEG ±2) ve ürün sahibinin prototip CSS'indeki değerlerle eşleşti: lacivert `#1F2D3E`, çubuklar `#95BBE0` / `#B5D8FC` / `#F2F2F2`, ayraç `#3E5F80`; açık varyant `#5980A7` / `#406180` / `#1E1F21`, kâğıt `#F2F2F2`.
- **Hiyerarşi logonun çubuklarından:** beyaz (başlık, metin, birincil düğme) > gök mavisi (vurgu, seçili, bant içi birincil düğme) > `#95BBE0` (ok, küçük gösterge) > `#3E5F80` (güçlü çizgi). Zemin: `#121B27` < `#182433` (gömük bant) < `#1F2D3E` (sayfa) < `#263850` (kart) < `#2E4563`.
- **Altın (`--mark` #f2c230) kaldırıldı:** logoda yok. `--mark` gök mavisine bağlandı; üstündeki metin `--ink` (#182433).
- **Uygulama:** yalnız `tokens.primitive.css` (marka primitive'leri + eski adların bağlanması) ve `theme.site.css` (semantik eşleme, yeni `--color-accent-2`); `globals.css`'te ham `rgb()` ızgara/karartma değerleri marka tonlarına çekildi. Bileşenlere dokunulmadı (semantic token ayrımının karşılığı).
- **Logo çizimi:** `BrandMark`/`BrandIcon` zaten üç çubukluydu; renkleri logoyla aynı (sky-2 / sky / beyaz), ayraç `#3E5F80`. Favicon yer tutucusu logo ikonuyla değişti.
- **Açık zeminli yüzeyler** açık logonun paletini kullanır: e-posta şablonu ve OAuth ara sayfası (düğme/bağlantı `#406180`), panel teması (birincil `#1F2D3E`, odak `#5980A7`, grafik rampası).
- **Kontrast:** tüm metin çiftleri ≥ 4,5:1 (tablo `01-DESIGN-SYSTEM.md`); tek tuzak — gök mavisi beyaz zeminde 1,3:1 → seçili kategori çipindeki adet `--brand-blue`.
- **Bilinen bedeli:** 3B malzeme/lejant renkleri (kapı altını dahil) motor sabiti olarak kaldı. Logo görsel dosyası olarak medya kütüphanesine yüklenmedi (satır içi SVG keskin ve tema renkli); kaynak JPEG'ler depoya alınmaz (.gitignore). OG paylaşım görseli ayrı iştir.

### K-114 · Yapı malzemesi ürün sayfaları: seçici motoruna blok/hasır/demir/sandviç, aile, alan-palet, yalnız-teklif, form kartları

**Bağlam:** Ürün sahibi 2026-10-16'da 17 yeni ürün sayfası örneği verdi (`yeni ürün sayfaları/` → arşiv `_archive/prototypes/yapi-malzemeleri/`): alçıpan ×4, OSB, MDF, kontrplak, sunta, tuğla, gazbeton, bims, taş yünü, cam yünü, çatı ve cephe sandviç paneli, inşaat demiri, çelik hasır. Sayfalar K-90 motorunun üst sürümü (veri HTML içinde gömülü); sitedeki bu 17 ürün boştu (ölçü, özellik, SSS, gerçek yok).

**Karar:**
- **Motor (aynı `ProductSelector`, şema değişikliği yok):** yeni kesit türleri `block` (tuğla/gazbeton/bims: dolu/delikli blok), `mesh` (çelik hasır ızgarası, göz ve tel çapı ölçüleriyle), `rebar` (nervürlü kesit), `sandwich` (oluklu/düz yüz, hadve sayısı, çekirdek rengi, RAL yüz rengi); levha modu `plate · block · mesh · sandwich`. **Aile** (`families`: hasırda Q/R/TR, demirde nervürlü/kangal) grupları, tabloyu ve varyant çiplerini süzer. **Ek seçimler** (`extras`: hadve, dış/iç sac kalınlığı) sepete `spec` niteliğiyle gider. **Alan modu** (`pallet_mode` + grup `area`): miktar duvar m² → 1 m²'deki adet, gereken adet (yukarı yuvarlanır), palet ve yaklaşık ağırlık (kg/m² yüzey × m²). **Yalnız teklif** grupları (asmolen, lento, U blok, straforlu bims) hesap yerine not + teklif düğmesi. **Açık tablo sütunları** (`cols`) ve teknik değerler (`value_props`, ör. demir kesit alanı). Renkli levhalarda (ahşap/alçı) ve yapı malzemelerinde **3B yok** (yalnız çelik kesitler). Hesaplayıcısı olmayan ürünlerde (taş/cam yünü) **form kartları** + "ölçüyü birlikte belirleyelim" bandı.
- **Veri:** ek satır değerleri (aile, palet adedi, göz ölçüsü, kesit alanı, hasır panel ağırlığı, delik bilgisi) `product_variants.dims`'e; seçici ayarları `products.options`'a. İçe aktarma `scripts/import-material-pages.mjs` (yeniden çalıştırılabilir; SSS yalnız yoksa; kapaklara dokunmaz). Çelik hasır mevcut **"Çesan"** ürününe yazıldı (ad "Çelik Hasır (Çesan)", adres korunur). Alçıpan adları referanstaki gibi: Standart / Nem Dayanımlı / Yangına Dayanımlı. Aynı stok kodlu iki hasır satırı göz ölçüsüyle ayrıldı (`R577-100X250`), tablodan seçilen satır ikizine kaymaz.
- **Görsel:** sandviç panel sayfalarındaki ürün görselleri (ürün sahibinin verdiği genel panel çizimleri; proje fotoğrafı gibi sunulmaz) galeriye eklendi; çizim panelinde "Fotoğraf / Kesit" ile gösterilir.
- **Panel:** ürün formuna kalite notu, yalnız-teklif notu, form kartları ("Başlık | Form | Kullanım"), çağrı başlığı/metni ve **gelişmiş seçici ayarları (JSON)** — aileler, ek seçimler, renkler, sütunlar, alan modu, grup bayrakları (`group_flags`). JSON `readOptions` ile doğrulanır; bozuksa kaydedilmez (alan hatası). Panelden kaydet, yeni anahtarları kaybetmez (önceden form yalnız temel alanları yazıyordu).
- **Tasarım:** referansın yerleşimi ve bilgi sırası alındı; renkler logo paletinden (K-113). Çok seçenekli grup (24 hasır tipi) bölümlü düğme yerine sarmalanan çip; tablo süzgeci açılır liste; bölümlü düğme uzun etiketlerde sarmalanır (yana taşma yok).
- **Bilinen bedeli:** grup sayısı sınırı 12 → 120 (hasır). Önbellekteki eski ürün nesnelerinde yeni alanlar yok → ürün sayfası seçenekleri varsayılanlarla birleştirir (derleme ön üretimi bu yüzden düşmüştü). Specs/SSS metinleri TR (EN sayfada gösterilmez, K-08); kısa etiketlerin EN'i makine taslağı.

### K-115 · Referansı olmayan ürünlerin içeriği: standart ve genel teknik bilgiyle, yalnız boş alanlara

**Bağlam:** K-114'ten sonra 30 üründe (membranlar, sürme ve püskürtme yalıtımlar, EPS, XPS, nem bariyeri, buhar kesici, çimento, beyaz çimento, kum, alçı, harçlar, bantlar, bentonit, drenaj levhası, geotekstil) yalnız ad vardı; neredeyse tüm ürünlerde "açıklama" ve "kullanım alanları" boştu. Ürün sahibi "diğer ürünlerin de eksik bilgilerini doldur" dedi.

**Karar:**
- **İçerik kaynağı:** ilgili TS EN standartları ve genel teknik bilgi (K-75: standart/genel değer uydurma sayılmaz). Değerler "tipik", "yaygın", "üreticiye göre değişir" kaydıyla. **Stok, fiyat, marka, belge veya uygulama hizmeti iddiası yok.**
- **Ölçü tablosu yok:** bu ürünlerde ambalaj, ölçü ve palet üreticiye göre değiştiği için ürün sahibinin taş/cam yünü sayfalarındaki düzen uygulandı — iki form kartı + "birlikte belirleyelim" teklif bandı.
- **Kapsam:** 30 ürüne kısa açıklama, SEO açıklaması, 4 gerçek, teknik özellikler (gruplu), 4 SSS, form kartları, açıklama ve kullanım alanları; 34 dolu ürüne açıklama ve kullanım alanları; dört sac ürününün (DKP, siyah, galvaniz, baklavalı) paylaştığı ortak kısa açıklama ürüne özgü olanla değişti.
- **Yalnız boş alan:** `scripts/fill-product-content.mjs` + `scripts/data/product-content-{a,b,c}.mjs`; dolu alan ezilmez (istisna: ad benzeri yer tutucu kısa metin, ortak sac metni, HEA'nın "Çelik Konstrüksiyonlar" yer tutucusu). Yeniden çalıştırmak bir şey değiştirmez.
- **Dil:** metinler TR; EN alanlarına dokunulmadı (K-07/K-08: insan onaylı çeviri).
- **Bırakılan:** "Dikişli Membran" — hangi ürünü kastettiği belirsiz (piyasada tek bir karşılığı yok); uydurmamak için boş bırakıldı, ürün sahibinden bilgi bekleniyor.

### K-116 🔴 · Supabase'den çıkış: veritabanı cPanel MariaDB, dosyalar hosting diskinde, giriş kendi oturum sistemimiz
**Bağlam:** 2026-10-20'de ücretsiz plandaki önbellekli çıkış kotası (5 GB; asıl tüketici ana sayfadaki videolar) aşıldı ve Supabase veritabanı, giriş ve depolamayı 402 ile kapattı: ürün ayrıntıları boş göründü, panel girişi ve şifre sıfırlama çalışmadı. Site K-82'den beri ücretli kendi hosting'imizde (cPanel, Node 22) çalışıyor; medyanın Supabase'de kalması o geçişte gözden kaçtı. K-85'in gerekçesi ("hosting diski dağıtımda silinir") hatalıydı — dağıtımın dokunmadığı kalıcı bir klasör yeterliydi. Ürün sahibi: "Supabase ile herhangi bir bağlantımız kalmasın."
**Karar:** K-01 ve K-02'nin Supabase kısmı değiştirildi.
- **Veritabanı:** cPanel MariaDB 11.8 (`clkyapig_site`, kullanıcı `clkyapig_app`; PostgreSQL bu sunucuda yok). Şema, göç dosyalarının PGlite'ta oluşturduğu son PostgreSQL şemasından üretilir (`scripts/mysql/pg-inventory.mts`). Tür eşlemesi: uuid → UUID, jsonb ve diziler → JSON, timestamptz → DATETIME(6) UTC, ifade/kısmi benzersiz indeks → STORED üretilmiş sütun.
- **Sorgu katmanı:** `core/db` istemcileri aynı arayüzü (`from().select().eq()…`, gömülü ilişkiler) MariaDB üzerinde sunar; modül veri katmanları az değişir. Sürücü `mysql2`.
- **RLS'in yerine:** tablo başına okuma/yazma kuralları uyum katmanında (TS), ayrıca servis katmanındaki açık yetki kontrolleri (Kural 4 zaten bunu şart koşuyordu).
- **plpgsql RPC'ler ve tetikleyiciler:** ilgili modülün veri katmanında TypeScript + transaction; `updated_at` → `ON UPDATE CURRENT_TIMESTAMP`.
- **Giriş:** kullanıcı, oturum ve sıfırlama jetonu tabloları; scrypt (node:crypto); httpOnly çerez; e-postalar cPanel SMTP'den (mevcut `core/mail`). Supabase'deki şifre özetleri dışarı alınamadığından mevcut kullanıcılar bir kez "şifremi unuttum" ile yeni şifre belirler.
- **Dosyalar:** hosting'de `~/public_html/media/` (dağıtım klasörünün dışında), Apache doğrudan sunar; panel yüklemeleri sunucuda bu klasöre yazılır. Adres tek yerden üretilir (`core/storage/publicUrl.ts`).
- **Veri aktarımı:** `scripts/backup-export.mjs` JSON yedeği → MariaDB'ye içe aktarma betiği; dosyalar Supabase deposundan indirilip hosting'e yüklenir.
- **Geçiş sırası:** şema → veri → katman → modüller → giriş → dosyalar → Supabase paketleri ve ortam değişkenleri koddan silinir. Geçiş bitene kadar canlı site Supabase'de çalışır, kesinti yok.
**Bilinen bedeli:** RLS'in verdiği veritabanı düzeyindeki ikinci savunma hattı kalmaz; tek hat uygulama katmanıdır (veritabanı kullanıcısı yalnız bu uygulamanın, dışarıdan yalnız izinli IP). PGlite testleri yerel MariaDB'ye taşınır. 7.600 satırlık PostgreSQL göç geçmişi arşive alınır; MariaDB için yeni göç dizisi başlar.

## Değiştirilen Kararlar

- **K-55 (steel_profiles boş başlar) → K-110:** profil kataloğu yayınlanmış standart tablolardan tohumlanır; fiyat/yorum/proje/sertifika için kural aynen sürer.
- **K-100 (dört basit konfigüratör, 2B şema, sepete ekle) → K-110:** altı tür tek 3B motorda; sepete ekleme bu sürümde yok.
- **K-65 (hol geometrisi `buildStructure`) → K-110:** aynı ilke (saf TS geometri, sahne yalnız çizer) `engine/` altında altı tür için.

### K-118 · Sayfaya özgü bileşenler modülün `pages.ts` girişinden dışa aktarılır
**Bağlam:** K-117'den sonra ölçüm: her sayfada hâlâ konfigüratör motoru (~105 KB), ürün seçici (~63 KB) ve zod (~95 KB) vardı. Başlık (`@/modules/auth` → giriş formu), sepet bağlantısı (`@/modules/quote-basket` → sepet sayfası → teklif formu) ve ana sayfa bölümleri (`@/modules/products` → ürün ayrıntısı → ürün seçici) index'i içe aktarınca aynı index'teki sayfa gövdeleri ve formlar da her sayfanın paketine giriyordu.
**Karar:** 13 modülde yalnız tek rotanın kullandığı ayrıntı/liste gövdeleri ve formlar `src/modules/*/pages.ts`'e taşındı (AuthForm, BasketPage, LeadForm, ProductViews, PostDetail, ProjectDetail, ServiceDetail, SolutionViews, ReviewsPage…); rotalar oradan içe aktarır. `index.ts` birden çok sayfada kullanılan hafif bileşenler, veri ve sabitler içindir. Tip dışa aktarımları `export type` ile index'te kalabilir (pakete modül çekmez).

### K-117 · Panel bileşenleri modülün `admin.ts` girişinden dışa aktarılır, `index.ts`'ten değil
**Bağlam:** 2026-12-22 SEO/performans denetimi: ziyaretçi sayfaları sunucu bileşenleri olarak modüllerin `index.ts`'ini içe aktarıyor; `index.ts` panel formlarını (`components/admin/*`, `'use client'`) da yeniden dışa aktardığı için Next bunları istemci referansı sayıp her sayfanın paketine ekliyordu (ana sayfada 30+ panel formu ve sunucu eylemi referansı, zod). `sideEffects` ağaç sallaması istemci referanslarını ayıklamıyor.
**Karar:** 29 modülde panel bileşenleri yeni `src/modules/*/admin.ts` girişine taşındı; `/admin` sayfaları ve panel bileşenleri oradan içe aktarır. ESLint `module-entry` deseni `admin.ts`'i kapsar. `index.ts`'e `components/admin` dışa aktarımı eklenmez.
**Neden ayrı giriş, derin import değil:** modül sınırı (Kural 2) korunur; sözleşme dosyası yine modülün kökünde.

### K-103 · Hesabım: üyenin kendi verisine tam erişim (talep yazışması, firma bilgisi, sepet senkronu, KVKK silme/dışa aktarım)

**Bağlam:** Ürün sahibi üyenin "her şeye" erişebilmesini istedi: teklifler, konfigürasyonlar, profil, üyelik silme, şifre/e-posta değiştirme, teklif düzenleme isteği, yarım kalan sepetler. Önceki `/hesabim` yalnız ad/telefon/dil + konfigürasyon listesiydi.

**Karar:**
- `/hesabim` sekmeli kabuk (`AccountShell`, mobilde yatay çipler): özet · tekliflerim · konfigürasyonlarım · sepetim · profil · güvenlik · bildirimler · verilerim. Her sayfa `requireMember` kapısı (K-14); gerçek sınır RLS ("member reads own"). Modül: `src/modules/account`.
- Müşteri → şirket yazışması **aynı `lead_replies` tablosunda** `direction` ('inbound'|'outbound') + `kind` ('reply'|'revision_request'|'cancel_request') ile; RPC `customer_lead_message` yalnız kendi talebine yazar, satış rolüne bildirim (`lead.customer_message`) + şirkete e-posta kuyruğu. İptal isteği yeni/incelemedeki talebi `lost` / `customer_cancel` yapar. Panelde gelen satır "Müşteriden · tür" rozetiyle görünür.
- Eski anonim talepler: `claim_my_leads()` doğrulanmış e-postayla eşleşenleri üyeye bağlar (özet sayfası ilk ziyarette çağırır; idempotent). 0039'daki tetikleyici yalnız konfigürasyonları devralıyordu.
- Firma bilgisi `customers.profile_id = auth.uid()` satırında (`upsert_my_customer` / `get_my_customer`; `notes` dışarı çıkmaz) → teklif ve satış tarafı aynı müşteri kaydını kullanır.
- Sepet: `profiles.saved_basket jsonb` (≤50 kalem). Giriş yapmış üyede her değişiklik 2 sn gecikmeyle hesaba yazılır (`BasketAutoSave`; oturum bilgisi header menüsünün yayınladığı `clk:me` olayından, ikinci /api/me isteği yok). `/hesabim/sepet` cihaz ↔ hesap sepetini gösterir; yükle / kaydet.
- Güvenlik: şifre ve e-posta değişikliği **mevcut şifreyle yeniden doğrulama** ister (signInWithPassword → updateUser). Hesap silme `delete_my_account()` (security definer: `auth.users` satırı silinir → profil/konfigürasyon cascade, talepler `user_id null` ile şirket kayıtlarında kalır; personel hesabı silinemez) + "SİL" onay sözcüğü.
- KVKK taşınabilirlik: `/api/account/export` üyenin kendi satırlarını (RLS) JSON indirir.

**Sonuç:** migration 0051; PGlite `account.test.ts`; E2E `account.spec.ts` (kapı, profil kalıcılığı, talep → revizyon isteği → admin rozeti, sepet, güvenlik, dışa aktarım). Plan dokümanı `docs/modules/ACCOUNT-PLAN.md` (uygulandı).

### K-104 · Kötüye kullanım / aşırı yük sertleştirmesi: RPC kapısı + veritabanı içi eşik + güvenilir IP

**Bağlam:** Ürün sahibi "birileri çok istek atıp veritabanımı/sunucumu yorabilir mi?" diye sordu. 2026-09-24'te üç paralel inceleme (API rotaları, server action + RPC'ler, sayfa maliyeti/önbellek) şunları buldu: (1) yazma RPC'leri (`submit_lead`, `ingest_analytics`, `report_error`, `save_configuration`…) herkese açık anon anahtarla **doğrudan** çağrılabiliyor, uygulamadaki hız sınırı/bal küpü/doğrulama atlanıyordu; `submit_lead` her çağrıda istenen adrese e-posta kuyruklayabiliyordu. (2) Hız sınırı anahtarı `X-Forwarded-For`'un **ilk** değerinden alınıyordu; canlıda her istekte farklı başlıkla 65 istek atıldı, 429 gelmedi. (3) Arama ve detay sayfaları kullanıcı girdisiyle anahtarlanan `unstable_cache` ile diske sınırsız dosya yazıyordu. (4) Rastgele `sb-*-auth-token` çerezi her isteği Supabase Auth'a gönderiyordu (ortak IP kotası). (5) Analitik/hata uçları 10 MB gövdeyi okuyor, e2e bayrağı onay ve bot süzgecini atlatıyordu.

**Karar:**
- **RPC kapısı:** sunucu istemcileri `x-clk-gate` gizli başlığını gönderir; DB'de `rpc_gate_ok()` doğrular. Yazma RPC'leri `<ad>_impl` olarak yeniden adlandırıldı (yetkisiz), aynı imzalı sarmalayıcılar kapı + `app_private.throttle` + `pg_column_size` denetiminden sonra impl'i çağırır → uygulama kodu değişmeden anon anahtarla doğrudan çağrı kapandı. Kapı yapılandırılmamışken açık (kurulum sırası: önce sunucu sırrı, sonra DB). service_role muaf.
- **Varsayılan kapalı:** `alter default privileges … revoke execute on functions from anon, authenticated`; grant açıkça yazılır. Test izin listesi (`abuse.test.ts`) yazma fonksiyonlarını denetler.
- **Güvenilir IP:** tek `clientIp()` (X-Forwarded-For'un sondan `TRUSTED_PROXY_HOPS` adresi; IPv6 /64). Tüm hız sınırı anahtarları ve `ip_masked` buradan.
- **Sınırlayıcı:** özetlenmiş anahtar, sert üst sınır, zamanlayıcıyla süpürme; Upstash hatasında süreç içi sayaca düşer (açık kalmaz).
- **Gövde/şema sınırları**, e2e atlaması yalnız üretim dışı, Auth/hesap/yorum eylemlerinde hız sınırı, çerez adı proje ref'ine sabit, arama LRU, `cached()` hata sonucu saklamaz, slug deseni DB'den önce, kategori/etiket `dynamicParams=false`, görsel eniyileyici kapalı, izleyici 30 sn/boş paket yok, cron sırrı sabit zamanlı, bakımda 90 günlük temizlik, tablo boyut CHECK'leri.

**Sonuç / bedel:** migration 0052; `docs/processes/07-ABUSE-RESISTANCE.md` (tehdit modeli, katmanlar, envanter, açık maddeler, kontrol listesi); `scripts/abuse-probe.sh` canlı sonda; `scripts/set-rpc-gate.mjs` + `scripts/cpanel-secret-set.sh`. Açık: geçerli desenli rastgele slug'ların ISR 404 disk girişi, Supabase Auth CAPTCHA (panel ayarı), süreç başına sayaç (Upstash ile çözülür).

### K-105 · Masaüstü header: dil/sepet grubu en sağda, menü sütunu taşmaya kapalı

**Bağlam:** 1024–1440 px'te menü sütunu taştığı için "İletişim" ile "TR EN" (ve arama ikonu) üst üste biniyordu.
**Karar:** ≥1280'de ızgara `brand nav actions utils`: dil + sepet, hesap/CTA'nın ardında ayırıcı çizgiyle en sağda. ≥1024'te menü `ul` yatay kaydırmalı (çubuk gizli), bağlantılar `nowrap`; 1024–1535'te bağlantı dolgusu ve sütun boşluğu daralır, hesap düğmesi yalnız ikon (ad 1536'dan sonra). Header yerleşimi artık taşamaz; en kötü durumda menü kayar.

### K-106 · Hizmetler & Projeler sayfaları: gruplu hizmet vitrini, proje tarayıcı, panelden düzenlenen sayfa metinleri

**Bağlam:** Ürün sahibi iki referans HTML (hizmetler.html, projeler.html) verdi: 3 grupta 12 hizmet (bizde 4), 10 proje kategorisi, teknik çizimli kartlar, "neden çelik", süreç, araçlar, SSS, CTA bandı; projelerde kategori/durum süzgeci ve yıl-alan-çelik-süre metası. Referanstaki proje satırlarının çoğu yer tutucuydu ("[Proje adı]").

**Karar:**
- Şema (0053): `services.group_key` (steel|engineering|construction), `highlights` (dil→madde listesi), `drawing_key`, `project_category_id` ("Projeleri gör"); `projects.phase` (completed|ongoing|design), `year`, `duration_label`, `drawing_key`; `project_categories.drawing_key`. Teknik çizim anahtarları DB CHECK'i ve `src/ui/TechDrawing.tsx` ile aynı küme.
- İçerik: 10 kategori (5'i güncellendi, 'ticari' pasif), 8 yeni hizmet gövde metinleriyle (TR yayında, EN taslak → insan onayı K-07). **Projeler migration'da yok** (sözleşme: gerçek-veri tabloları boş başlar); referanstaki iki gerçek tasarım-aşaması projesi `scripts/import-reference-projects.mjs` ile canlıya yazıldı; yer tutucular alınmadı (K-75). Sayaçlar ([X] proje/ton) yer tutucu olduğundan boş → gizli.
- Sayfa metinleri `site_settings` `services.page` / `projects.page` (public JSON); panel `/admin/settings/pages` satır tabanlı ("Başlık | Metin") formla düzenler. Zod `catch` ile bozuk alan bölümü sessizce düşürür.
- Tasarım referanstan yerleşim ve bilgi mimarisini alır, renk/köşe/hizayı değil (04-DESIGN-RULES): koyu tema token'ları, teknik çizim zemini `--navy-dark` + ızgara, altın yalnız vurgu çizgisi/CTA. Proje tarayıcı istemci bileşeni (kategori çipleri adetli, durum sekmeleri, `?kategori=` paylaşımı); kategori sayfaları JS'siz yol olarak seçili başlar.

**Sonuç:** `ServicesList`, `ProjectsList` + `ProjectsBrowser`, `ProjectCard` (meta ızgaralı), `src/ui/PageSections.tsx` (hero, adımlar, neden, CTA bandı); admin formlarında yeni alanlar; E2E `services-projects.spec.ts`; PGlite testleri güncellendi.

### K-107 · Konfigüratör rehber (SEO iniş) sayfaları + "Kendiniz inşa etmek ister misiniz?" bandı

**Bağlam:** Konfigüratörler dinamik, sorgu dizesine bağlı sayfalar; arama motorları ve yapay zeka aramaları için anlatan, dizine giren HTML içerik yoktu. Ürün sahibi her konfigüratör için tanıtım sayfası ve konfigüratöre yönlendiren slogan bandı istedi.

**Karar:**
- Yeni içerik tipi `configurator_pages` (0055): konfigüratör başına TEK sayfa (`configurator_key` tekil), çevrili slug, başlık, özet, Markdown gövde, faydalar/adımlar/SSS (satır biçimi), band metni, kapak, SEO alanları, yayın akışı (K-07/K-08/K-09). `is_content_type` listesine `configurator_page` (slug geçmişi → 308). RPC `get_configurator_page_by_slug` yalnız yayındaki ve o dilde yayınlanmış sayfayı döner.
- Rotalar `(marketing)` grubunda (header/footer ile): `/konfigurator-rehberi` ve `/konfigurator-rehberi/[slug]`; ISR + `generateStaticParams`. Yapısal veri: WebPage(about: SoftwareApplication) + HowTo (adımlar) + FAQPage + BreadcrumbList; hreflang yalnız yayındaki diller; site haritasında.
- İç bağlantı: seçim sayfası kartlarında "Nasıl çalışır?", rehber → konfigüratör (hero düğmesi + band), ürünler ve hizmetler sayfalarında genel band (`site_settings` `configurator.banner`, panelden düzenlenir). Tür simgesi `src/ui/ConfiguratorGlyph.tsx` ortak.
- Panel: `/admin/configurator-pages` (liste, yeni, düzenle); grup "Konfigüratör". İçerik tohumu 6 rehber TR (EN taslak, onaysız); sayısal iddia/fiyat yok (K-55).

**Sonuç:** modül `src/modules/configurator-pages`; PGlite `configurator-pages.test.ts`; E2E `configurator-guide.spec.ts`.

### K-108 · Toplu e-posta (kampanyalar)

**Bağlam:** Ürün sahibi yönetim panelinden müşterilere toplu e-posta atabileceği ayrıntılı bir ekran istedi. Site paylaşımlı hosting'in SMTP'siyle gönderiyor (saatlik sınır var); ticari iletiler 6563 sayılı Kanun ve ilgili Yönetmelik kapsamında (önceden onay, reddetme hakkı, gönderici bilgisi).

**Karar:**
- **Tablolar (0057):** `mail_campaigns` (taslak → zamanlandı → gönderiliyor → duraklatıldı/tamamlandı/iptal), `mail_campaign_recipients` (başlatma anında dondurulan alıcı listesi + kişiye özel `token`), `mail_suppressions` (gönderilmeyecek adresler). Tablolara doğrudan yazma yetkisi YOK; yazmaların tamamı `super_admin`/`admin` denetimli security definer RPC'lerden geçer (`save_/delete_/duplicate_/start_mail_campaign`, `set_mail_campaign_state`, `add_/remove_mail_suppression`). Taslak dışındaki kampanya değiştirilemez ve silinemez (alıcı satırları "listeden çık" bağlantılarını taşır).
- **Kitle kuralları veritabanında** (`app_private.mail_audience`): kurumsal müşteriler (tacir/esnaf istisnası) · `marketing_consent` işaretli bireysel müşteriler (yeni kolon; müşteri kartından) · formda pazarlama izni veren talep sahipleri (`leads.consent_marketing`) · elle yapıştırılan liste (yalnız "izin aldım" onayı işaretliyse). Aynı adres bir kez; pasif/anonim kayıt, teste ayrılmış alan adı ve engel listesindeki adres girmez. İl süzgeci tam eşleşmedir (Türkçe harf çevrimi gerekmez).
- **Gönderim:** mevcut mail cron'unun (`/api/cron/mail`, dakikada bir) ikinci adımı `core/jobs/mailCampaigns.ts`. Saatlik sınır hesap genelidir: son 1 saatte `email_logs`'a düşen TÜM iletiler sayılır (`mail.bulk.hourly_limit`, varsayılan 100; koşu başına `batch_size` 10). Her alıcıdan önce engel listesine yeniden bakılır. Başarısızlar otomatik yeniden denenmez; panelden "yeniden dene".
- **Listeden çıkma:** her iletide alt bilgi bağlantısı (`/abonelik-iptal?t=…`, onay düğmeli; GET hiçbir şey değiştirmez) + `List-Unsubscribe` / `List-Unsubscribe-Post` başlıkları (RFC 8058, `POST /api/unsubscribe`). Çıkan adres engel listesine girer, ilgili talep/müşteri izinleri geri alınır; kişinin kendi isteğiyle oluşan kayıt panelden kaldırılamaz. Anonim RPC `mail_unsubscribe` K-104 kapı + eşikten geçer, bilinmeyen anahtarda hata vermez.
- **İçerik:** düz metin + sade biçim (`## başlık`, `- liste`, `**kalın**`, `[metin](https://…)`), isteğe bağlı düğme, kişiye özel alanlar (`{{full_name}}`, `{{company}}`, `{{email}}`). Ham HTML yazılamaz; kişisel değerler biçimlendirmeden sonra ve kaçırılarak yerleştirilir. Alt bilgi ve hitap metni `site_settings` `mail.bulk`'ta (sıfır statik veri).
- **Bilinçli dışarıda:** açılma/tıklama izleme (izleme pikseli KVKK açısından ayrı aydınlatma ister), ek dosya, görsel, İYS (İleti Yönetim Sistemi) entegrasyonu, geri dönen iletilerin otomatik işlenmesi (SMTP'de yok; elle engel listesine eklenir).

**Sonuç:** modül `src/modules/mail-campaigns`, panel `/admin/campaigns` (+ `/suppressions`, `/settings`, `[id]/export` CSV); PGlite `mail-campaigns.test.ts`; birim `render.test.ts`, `types.test.ts`; E2E `campaigns.spec.ts` (E2E hiçbir zaman gerçek alıcıya kampanya başlatmaz). Operasyon: `docs/modules/07-MAIL-NOTIFICATIONS.md` › Toplu e-posta.

### K-109 · Toplu e-posta hazır şablonları

**Bağlam:** Ürün sahibi farklı durumlar için hazır mail şablonları istedi: seçilsin, canlı önizlensin, metni değiştirilip gönderilsin.

**Karar:**
- Tablo `mail_campaign_templates` (0058): ad, durum (8 kategori), açıklama, TR/EN konu · ön başlık · metin · düğme yazısı · düğme adresi, sıra, aktiflik. RLS: yalnız `super_admin`/`admin` okur ve yazar; audit. Şablonlar içeriktir → veritabanında, panelden eklenir/düzenlenir (`/admin/campaigns/templates`).
- **14 başlangıç şablonu** (TR + elle yazılmış EN): genel duyuru, tamamlanan proje, konfigüratör tanıtımı, yeni ürün/stok, fiyat güncellemesi, dönemsel kampanya, teklif hatırlatma, etkinlik daveti, bayram, yeni yıl, proje sonrası teşekkür, yorum isteği, tatil/çalışma saatleri, iletişim bilgisi değişikliği.
- **Uydurma bilgi yok (K-55):** fiyat, tarih, proje adı gibi bilgiler şablonda köşeli parantezli alan olarak durur (`[tarih]`, `[ürün adı]`). Taslakta doldurulmamış alanlar uyarı olarak listelenir; alan kalan kampanya başlatılamaz (düğme kapalı + `startCampaign` sunucuda yeniden denetler). `[metin](https://…)` bağlantı biçimi alan sayılmaz.
- **Akış:** kampanya taslağında "Hazır şablon" bölümü → durum süzgeci → kart → **Önizle** (sağdaki önizleme şablonu gösterir, form değişmez) → **Bu şablonu kullan** (konu/ön başlık/metin/düğme forma yazılır; formda metin varsa önce üzerine yazma onayı) → metin düzenlenir → kaydet → gönder. Kampanya adı ve alıcılar şablondan etkilenmez. Şablon dili kampanyanın alt bilgi diline göre seçilir; o dilde metin yoksa tüm alanlar Türkçe gelir.
- Kampanyadan şablon: taslak ve rapor sayfasında "Şablon olarak kaydet". Önizleme bileşeni (`MailPreview`) kampanya ve şablon düzenleyicide ortaktır ve gönderimdeki render fonksiyonunu kullanır.

**Sonuç:** `src/modules/mail-campaigns` (TemplatePicker, TemplateForm, MailPreview, templatesRepository); PGlite `mail-campaigns.test.ts` (0058), birim `types.test.ts`, E2E `campaigns.spec.ts`.

### K-110 · Parametrik 3B konfigüratör motoru: altı tür tek motorda, standart profil kataloğu, saf TS geometri + Three.js sahne

**Bağlam:** Ürün sahibi 2026-10-09'da altı konfigüratörün yeni prototiplerini (`yeni-konfiguratorler/`: Three.js, tam profil kataloğu, kesit değerleri, 20 mm bağlantı levhaları, cıvata sayımı, CSV/PDF, telefon çekmecesi) teslim etti ve sisteme uygun biçimde (ayar/yönetim sayfaları, içerik, header/logo, tasarım) taşınmasını istedi. Mevcut hol (K-65), çok katlı ve dört basit konfigüratör (K-100) birbirinden farklı üç motor ve arayüzdü; `steel_profiles` canlıda boştu (metraj ağırlıksızdı).

**Karar:**
- **Tek motor** `src/modules/configurator/engine/`: `vec.ts` (saf vektör/taban), `catalog.ts` (standart tablolar, kesit çokgeni, kesit integrali: A, G, I, W, Wpl, i, It, AL), `kit.ts` (yapım fonksiyonlarının çizdiğini KAYDEDEN kit: eleman, levha, kutu, cıvata, guse, taban levhası, boru çapraz, yüzeyler), `apps/*.ts` (altı yapım fonksiyonu, prototiplerin bire bir portu), `runtime.ts` (durum doğrulama, panel geçersiz kılmaları, yapım + bağlantı elemanı satırları + toplamlar), `pricing.ts`. Three.js yalnız `EngineScene.tsx`te (dinamik import, K-24): `Model` kaydını çizer, hesap yapmaz — K-65 ilkesi korunur, görünen = sayılan.
- **Doğruluk kanıtı:** prototipler tarayıcıda koşturulup metraj tabloları altın veri olarak kaydedildi (`engine/__tests__/golden/*.json`, 19 durum); port her satırda adet/miktar/kg ve toplamları ±%0,6 içinde eşler. Katalog kesit değerleri yayınlanmış tablolara ±%2 (UPN ±%4: konik başlık ortalaması).
- **Profil kataloğu veritabanında** (0059): `steel_profiles` + `label`, `kind`, `dimensions`; ~290 standart profil (EN 10365, DIN 1026, EN 10056, EN 10219, EN 10058, EN 14195) tohumlanır, kg/m = A·7850 (K-55'in "gerçek-veri tabloları boş başlar" kuralına istisna: yayınlanmış referans verisi, uydurma değil; test `conventions.test` listeden çıkarıldı, ayrı doğrulama eklendi). K-65/K-66 korunur: ağırlığın tek kaynağı `kg_per_m` (panelde elle girilebilir, boşsa ölçülerden hesaplanır), katalog dışı kod varsayılana düşer.
- **Metinler:** alan/kalem/not/lejant metinleri `Engine` mesaj ad alanında (TR/EN, ~470 anahtar, `ui_translations` ile geçersiz kılınabilir); başlık/özet `Configurator.types.*`; yapım fonksiyonu metni kendisi üretmez, `ctx.t` çağırır. Notlar panelden (`configurator_rules.engine.<tür>.notes`) yazılırsa mesaj dosyasındakilerin önüne geçer.
- **Panel ayarları** `/admin/configurator/rules`: tür başına her aralık alanının min/max/adım/varsayılan, seçimlerde varsayılan, profil alanlarında varsayılan katalog kodu, notlar; genel: işçilik katsayısı ve fiyat eşlemesi. `/admin/configurator/profiles`: kod, etiket, aile, ölçüler (mm), kg/m (otomatik), aktif.
- **Kayıt biçimi:** `configurations.params = {kind, state}`; eski hol kayıtları (`{w,l,e,r,b,…}`) `parseSavedParams` ile okunur. Kalemler `configuration_items`'a `element_group = kalem anahtarı` (Engine.<tür>.bom.<anahtar> ile çevrilir), profil kodu, adet, boy/alan, kg. Fiyat: çelik kg (levha+cıvata dahil) × birim + işçilik + çatı/cephe m² (kalem anahtarı roof*/wall|fac|gable*).
- **Arayüz:** prototipin yerleşimi (sol panel: KPI'lar, bayrak, bölümler, profil kartları + "Katalog", metraj, lejant, eylemler, notlar; sağ: tuval, görünüş çubuğu 3B/Ön/Yan/Üst/Sığdır, özet çipi, ipucu) sistemin `ConfiguratorFrame`i içinde (K-81 mobil çekmece, ince üst çubuk + geri bağlantısı, site tokenları; prototipin kendi logosu/başlığı alınmadı). Katalog penceresi `<dialog>`. Yazdırma: tuvalin anlık görüntüsü + panel (K-67). Seçim sayfası prototipin özellik çiplerini ve alt uyarısını aldı.
- **Kaldırılanlar:** `domain/{structure,takeoff,params,profiles,multiStorey,simple/*}`, `Scene/SimpleScene/MultiStoreyScene` (R3F), `SimpleConfigurator`, `TakeoffPanel`, `PricePanel`, `RulesForm` (eski), `MultiStoreyRulesForm`; `configurator_rules.{limits,truss_threshold_m,purlin_spacing_m,profile_map,multi_storey,cladding,mezzanine,fence,drywall}` anahtarları artık okunmaz (satırlar zararsız). K-100'ün "sepete ekle" akışı bu sürümde yok (kalemler kataloğa bağlı değil); teklif, kayıt → paylaşım sayfası → talep formu üzerinden.
- **Bilinen bedeli:** prototip kaynakları (`yeni-konfiguratorler/`) depoya alınmaz (.gitignore); referans altın veri testlerde. Çok büyük yapılarda (120 m hol, 20 kat) sahne 10–20 bin nesne çizer; telefonda gölge haritası 1024, piksel oranı ≤ 1,5.

**Sonuç:** migration 0059; birim `engine/__tests__/{catalog,runtime,hall,multiStorey,cladding,mezzanine,fence,drywall}.test.ts`, `pricing.test.ts`; E2E `configurator.spec.ts`, `configurator-chooser.spec.ts`, `configurator-save.spec.ts`, `configurator-admin.spec.ts`. Doküman `docs/modules/04-CONFIGURATOR.md` yenilendi.

### K-119 · Ana sayfa videosu yeniden kaydırmayla ilerler

**Bağlam:** K-111 kaydırmalı videoyu sessiz döngüyle değiştirmişti; ürün sahibi 2026-12-23'te videonun kaydırma hareketiyle ilerlemesi gerektiğini bildirdi.

**Karar:** `HeroVideo` K-111 yerleşiminin arkasına bağlandı. Sahne ve metin CSS sticky (pin yok); bölüm yüksekliği telefonda 180dvh, tablet ve masaüstünde 300dvh, moda göre değişmez (CLS 0). Metin ekrandan uzunsa önce sonuna kadar kayar, sonra sabitlenir (`--hero-copy-h`). `prefers-reduced-motion`: yalnız poster, normal yükseklik. Açılış perdesi videoyu beklemez (K-74 güncellemesi).

**Video dosyası:** her kare anahtar kare olmalı (`-g 1`). 2026-12-22 sıkıştırması tek anahtar kare bırakmıştı; migration 0011 eski `-g1` dosyalarına döner.

**Bilinen bedeli:** video 2,3 → 6,8 MB (telefon 0,7 → 5,6 MB), sayfa açıldıktan sonra düşük öncelikle iner; o ana dek poster görünür. Panelden yüklenen sıradan video takılabilir; cihaz ya da dosya kaldırmazsa sessiz döngüye düşer.
