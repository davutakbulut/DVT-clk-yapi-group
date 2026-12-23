# Tasarım Kuralları — Kararsız Kalınan Noktalar

> `01-DESIGN-SYSTEM.md` tokenları ve ilkeleri verir; bu dosya **uygulamada tereddüt edilen** noktaların kararını tutar.
> Yeni bir bölüm/bileşen yazmadan önce buraya bakılır. Burada cevabı olmayan bir tasarım sorusu çıkarsa **önce kural buraya yazılır, sonra kod**.

## 0. Karar sırası

1. Sitede aynı işi gören bir bölüm var mı? → **Onun düzenini kullan** (başlık, kart, aralık).
2. Yoksa → tokenlardan kur (`01-DESIGN-SYSTEM.md`); ham renk/ölçü yazma.
3. Referans görsel (başka siteden ekran görüntüsü) **yerleşim fikri** verir; **renk, köşe yuvarlaklığı, gölge, başlık hizası oradan alınmaz** — bizim sistemden alınır.
4. Hâlâ belirsizse kuralı bu dosyaya ekle, sonra uygula.

## 1. Bölüm başlığı (ana sayfa ve liste sayfaları)

Tek kalıp: `src/ui/SectionHeading.tsx`.

```
[05] SAHA                      ← numaralı kicker (label-mono), vurgu metin rengi
Sahadan videolar               ← h2, sola hizalı, tek renk (--color-text)
Kısa açıklama (isteğe bağlı)   ← lead, --color-text-muted         [ Tüm … ]  ← sağda ghost buton (varsa)
```

- **Sola hizalı.** Ortalanmış bölüm başlığı yok (istisna: hero ve hata sayfaları).
- **Başlıkta renkli kelime yok** ("Sahadan **Videolar**" gibi iki renkli başlık kullanılmaz).
- **Cümle düzeni:** yalnız ilk harf büyük — "Son yazılar", "Sahadan videolar", "Müşteri değerlendirmeleri". Özel adlar hariç Her Kelime Büyük yazılmaz.
- Kicker tek kelime/kısa: `BLOG`, `SAHA`, `YORUMLAR`. Numara sayfadaki sırayı izler (01, 02 …).
- Bölümün "tümünü gör" eylemi başlığın **sağında ghost buton**; bölümün altına ayrı bağlantı konmaz.
- Bölümler arası ayrım: `border-t border-[var(--color-border)]` + `py-[var(--section-y)]`; başlık ile içerik arası `gap-10`.

## 2. Renk

- **Palet logodan (K-113; ayrıntı ve kontrast tablosu `01-DESIGN-SYSTEM.md` › Renk):** sayfa zemini logo laciverti `--color-bg` (#1f2d3e), kart/panel `--color-surface` (#263850), gömük bant (header, footer, hero, çizim paneli, CTA/iletişim bandı) `--color-surface-dark` = `--navy-dark` (#182433); metin `--color-text` (#f2f2f2), ikincil `--color-text-muted`.
- **Hiyerarşi logonun çubukları:** beyaz (başlık, birincil düğme) > gök mavisi `--color-accent` (#b5d8fc: kicker, bağlantı, seçili, ikon, bant içi birincil düğme `.btn-mark`) > `--color-accent-2` (#95bbe0: ok, küçük gösterge). **Altın yok.**
- "Metin rengi zemin" (aktif çip, birincil buton) üstündeki metin **`--color-bg`**'dir; gök mavisi zemin üstündeki metin **`--ink`** (#182433).
- **Gök mavisi beyaz/açık zeminde metin olmaz** (1,3:1) → `--brand-blue` (#406180).
- Bir bölümde vurgu rengi en fazla iki öğede (aktif kart çerçevesi + aktif nokta gibi).
- İstisnalar (anlam taşıyan renkler):
  - Puan yıldızı: `#c9962f` (evrensel "yıldız" rengi; yalnız `.star-on`).
  - Kaynak rozetleri (`t-badge-google|manual|visitor|verified`): açık zeminli anlamsal tonlar.
  - Proje aşaması "tamamlandı": yeşil (`#1f5130`); "devam ediyor": gök mavisi; "tasarım": `--navy-2` + çizgi.
  - 3B malzeme/lejant renkleri (konfigüratör, ürün görüntüleyici): motor sabiti, tasarım tokenı değil.
- Kart zemini `--color-surface`, sayfa zemini `--color-bg`; ham hex yazılmaz. `--color-accent` / `--color-border` adları shadcn temasıyla çakışır → site tokenları `base` katmanında kalır (K-91), yeni token eklerken katmanı değiştirme.

## 3. Köşe · Gölge

- Köşe: `--radius-0 | --radius-1 (2px) | --radius-2 (4px)`. Kart, görsel, video, buton, form → **en fazla 4px**.
- `--radius-full` yalnız: avatar, nokta göstergesi, yuvarlak ikon düğmesi (ok, oynat, sosyal medya), hap rozet.
- **İstisna:** yüzen WhatsApp penceresi (mesajlaşma uygulaması alışkanlığı; ürün sahibinin referansıyla yapıldı). Başka hiçbir bileşen bu istisnayı örnek almaz.
- Gölge: tasarım çizgi ağırlıklı. Gölge yalnız **öne çıkan tek öğede** (carousel'in orta kartı, yüzen düğme). Dizideki her karta gölge verilmez; kart sınırı 1px çizgidir.

## 4. Kartlar

- Dikdörtgen, 1px `--color-border`, iç boşluk `--space-6`/`--space-8`; hover'da çizgi koyulaşır, kart zıplamaz.
- Kart ızgarası: `.card-grid` (blog, ürün, proje). Yeni liste için yeni ızgara yazılmaz.
- Görsel oranları: blog/proje kartı 16:10 · ürün 4:3 · **saha videosu 9:16** · avatar 1:1.
- Kart üstü yazı (video alıntısı gibi) yalnız alttan koyu degrade üzerinde, beyaz, `--fs-sm` 600.

## 5. Carousel (yorumlar, saha videoları)

- Yerel `scroll-snap` (K-60); kütüphane yok. Şerit `tabIndex=0`, `position: relative`, kaydırma çubuğu gizli.
- **Masaüstü — dizi (videolar):** kartlar kapsayıcıya hizalı; oklar şeridin **sağ altında**. Tüm kartlar sığıyorsa oklar ve noktalar **gizlenir**.
- **Masaüstü — tek odak (yorumlar):** orta-kart; oklar orta kartın iki yanında yüzer, noktalar altta.
- **Mobil:** orta-kart düzeni — aktif kart ortada, komşular kenardan görünür (soluk; videoda ±5° eğik), altta `‹ noktalar ›`.
- Ok: yuvarlak, 44px (mobil) / 52px (yorumlarda yüzen), 1px çizgi, ikon `--color-accent-text`. Nokta: 24×24 dokunma alanı, aktif olan hap biçimli.
- Aktif olmayan yorum kartı `inert` + `aria-hidden`. Otomatik kayma yalnız yorumlarda; hover/odakta durur, `prefers-reduced-motion`'da hiç başlamaz. Videoda otomatik kayma yok.
- Ağır medya (YouTube iframe, `<video>`, **harita çerçevesi** — K-112) **yalnız tıklanınca** oluşturulur (K-76). Harita kapağı `.tech-art` zemini + iğne ikonu + adres + birincil düğme; çerçeve 16:9 (mobilde 4:5), 1px çizgi, köşe yok.

## 6. Butonlar

- Bir ekranda tek birincil (`Button` varsayılan). Bölüm eylemleri `variant="ghost"`.
- `.btn` sınıfı elle yazılmaz; `src/ui/Button.tsx` kullanılır.
- Metin cümle düzeninde: "Yorum yaz", "Tüm yazılar".

## 7. Boş durum ve örnek içerik

- **Uydurma içerik yok** (yorum, proje, fiyat, sertifika — CLAUDE.md). Bu, tasarımı "dolu göstermek" için de geçerlidir.
- Veri **hatasında** bölüm hiç çizilmez (Kural 3). Veri **boşsa** iki seçenek:
  1. Bölüm gizlenir (varsayılan), ya da
  2. Dürüst bir davet kartı (yorumlar: "İlk değerlendirmeyi siz yazın").
- Tasarımı içerikle görmek gerekiyorsa **etiketli örnek**: yorumlarda `is_sample` → kartta "Örnek yorum" rozeti, ortalamaya ve JSON-LD'ye girmez (K-78). Örnekler betikle eklenir/silinir, migration'la üretime taşınmaz.
- Stok görsel/video "bizim işimiz" diye sunulmaz. Saha videoları firmanın kendi fotoğraf/çekimlerinden (K-77).

## 8. Mobil

- Yatay taşma sıfır: ızgara çocuklarında `min-width: 0`, tek sütunda `minmax(0, 1fr)`; `overflow-x: auto` kutusu `position: relative`.
- `<select>` kabına sığar (`width:100%; min-width:0`) — uzun seçenek metni sayfayı genişletmesin.
- `100dvh` (asla `100vh`), mobilde ScrollTrigger `pin` yok, dokunma hedefi ≥ 24×24 (tercihen 44).
- Her yeni bölüm `e2e/mobile-overflow.spec.ts` ve axe denetiminden geçer.
- **Yoğunluk (K-92):** ≤ 640 px'de tokenlar kendiliğinden daralır (`--section-y`, `--fs-*`, header); yeni bileşende mobil için ayrı boşluk yazma, tokenı kullan. Kartlar 2 sütun, çipler tek satır kaydırmalı; gövde metni 16 px'in altına inmez, dokunma hedefi ≥ 36 px.

## 8b. Ürün sayfası (K-90)

- Başlık koyu bant DEĞİL: kırıntı → aile çubuğu (`.fams`, aynı kategori, geçerli `aria-current`) → `.product-head` (her kelime ayrı satırda büyük başlık + giriş) → `.product-facts`.
- Seçici paneli koyu çizim + açık yüzey panel; seçili çip gök mavisi zemin + mürekkep metin; segment (grup) metin-rengi zemin.
- 3B yalnız düğmeyle yüklenir; three.js ilk yüke girmez (K-24).

## 8g. Yapı malzemesi ürün sayfaları (K-114)

- Aynı seçici düzeni (§8b): kırıntı → aile çubuğu → başlık + giriş → gerçekler → koyu çizim paneli + seçim paneli → ölçü tablosu. Seçim sırası örnek sayfayla aynı: aile → grup → kalınlık → ek seçimler → (not) kalite/renk → ebat · miktar → sonuç.
- **Grup seçimi:** ≤ 6 seçenekte bölümlü düğme (uzun etikette sarmalanır), > 6'da sarmalanan çip; tablo süzgeci > 6 grupta açılır liste. Yana taşma yok (§8).
- **Alan modu** sonuç kutusu: "1 m²'de · Gereken adet · Gereken palet" (palet bilgisi yoksa "— teklif isteyin"), altında yaklaşık ağırlık notu. **Yalnız teklif** grubunda hesap kutusu ve sepet düğmesi yerine kenarlıklı not kutusu + birincil "Teklif iste".
- RAL renk seçimi: seçim kutusunun yanında 40 px renk karesi (1 px çizgi); sandviç çiziminde yüz rengi aynı.
- Çizim panelinde ürün görseli (`drawing_photo`): "Fotoğraf / Kesit" geçişi 2B/3B ile aynı yerde; görsel `object-fit: contain` (kesit kenarı kırpılmasın). 3B düğmesi yalnız çelik kesitlerde.
- Hesaplayıcısı olmayan üründe form kartları (2 sütun, mobilde 1) + ızgaralı lacivert çağrı bandı (K-106 CTA dili, birincil `.btn-mark`).

## 8a. Araç sayfaları (konfigüratör)

- Asıl içerik (3D tuval) mobilde ekranı kaplar; ayar/ayrıntı **sağdan açılan panelde** (en çok %86 genişlik, karartma, Esc/dışarı dokunma/✕ kapatır, kapalıyken `inert`). Tuval üstünde tek satır özet + paneli açan düğme.
- Geri bağlantısı bir üst düzeye gider (konfigüratör → seçim sayfası → ana sayfa), doğrudan ana sayfaya değil.

## 9. Yönetim paneli

- Panel ayrı tema (`theme.admin.css`, shadcn tokenları); site kuralları 1–5 panele uygulanmaz.
- Sayfa kalıbı: `AdminPageHeader` → "Yeni …" formu → `<details>` listesi → sil formu. Menüde doğru gruba eklenir (`admin-shell/nav.ts`).

## Kontrol listesi (yeni bölüm)

```
□ SectionHeading (numara + kicker + sola hizalı, cümle düzeni başlık)
□ Ham renk yok; vurgu = --color-accent / --color-accent-text
□ Köşe ≤ 4px (yuvarlak yalnız avatar/nokta/ikon düğmesi)
□ Gölge yalnız öne çıkan tek öğede
□ Eylem sağda ghost buton
□ Boş durumda uydurma içerik yok
□ Mobilde taşma yok · axe temiz · klavye ile gezilebilir
```

## 8c · Hizmetler & Projeler sayfaları (K-106)

- **Hero:** mono etiket (eyebrow) + 2–3 satırlı büyük başlık (`clamp(2.6rem, 7vw, 6rem)`, satır sonu veriden `\n`) + sağda dar açıklama; mobilde alt alta. Metin `site_settings` `services.page` / `projects.page`.
- **Teknik çizim zemini** (`.tech-art`): `--navy-dark` + 28 px ızgara, çizgi rengi `--steel-pale`; kapak görseli varsa onu, yoksa `drawing_key` ile şema. Anahtar kümesi DB CHECK ve `src/ui/TechDrawing.tsx` ile aynı: konut · cati · kentsel · endustri · betonarme · epoksi · alcipan · tadilat · peyzaj · proje.
- **Hizmet grupları:** çelik (3 sütun kart), mühendislik (geniş iki sütunlu kart), inşaat (kompakt satır, 72 px çizim). Öne çıkanlar gök mavisi kısa çizgi ile (`.inc li::before`). Bağlantı satırı: "Detaylar →" + soluk "Projeleri gör".
- **Proje kartı:** aşama çipi sol üstte (tamamlandı yeşil, devam ediyor altın, tasarım lacivert), kategori mono etiket, başlık, konum, özet, yıl/alan/çelik/süre metası (mono değerler, bilinmeyen `—`), "Projeyi incele →". İlk kart "Tümü"de 2 sütun.
- **Süzgeç:** kategori çipleri adet rozetli (seçili: mürekkep zemin, altın adet), durum sekmeleri alt çizgili, sayaç mono. Mobilde çipler yatay kaydırma (K-92).
- **CTA bandı:** ızgaralı gömük lacivert zemin, gök mavisi birincil düğme (`.btn-mark`), gök mavisi çerçeveli telefon düğmesi (K-113: altın kaldırıldı).
- Referanstan alınan: yerleşim, bölüm sırası, bilgi mimarisi. Alınmayan: açık "kâğıt" zemin, köşe yarıçapı, Archivo yazı tipi (04-DESIGN-RULES §2).

## 8d · Konfigüratör rehber sayfaları ve band (K-107)

- Rehber hero'su **kompakt** başlık (`.page-hero-title-md`, ≤ 24ch): SEO başlıkları uzundur, dev hero ölçüsü 7 satıra düşüyordu.
- "Kendiniz inşa etmek ister misiniz?" bandı (`.cfg-banner`): ızgaralı lacivert zemin, solda gök mavisi 4 px çizgi, çizgisel tür simgesi (`src/ui/ConfiguratorGlyph.tsx`), gök mavisi birincil düğme + çerçeveli ikincil düğme. Metin veriden (rehberde kendi bandı; ürünler/hizmetlerde `configurator.banner` ayarı).
- Seçim sayfasında "Nasıl çalışır? →" bağlantısı kartın **dışında**, altında sabit satırda (kart tek bağlantıdır; iç içe bağlantı yok).

## 8f · Ana sayfa (K-111)

- **Hero:** ızgaralı lacivert zemin (`--navy-dark`, 40 px ızgara), solda `hero-kicker` + ≤ 3 satır başlık (`clamp(2.125rem, 0.9rem + 4vw, 4.25rem)`, satır sonu veriden; `overflow-wrap: break-word` — `anywhere` kelimeyi ortadan bölüyordu) + giriş + bir birincil (`Button`) ve iki açık çelik çerçeveli ikincil düğme (`.btn-outline-light`) + not satırı; sağda iki **yol kartı** (56 px ikon kutusu `--navy-2`, mono etiket, başlık, metin, sağ üstte ok). Video varsa arka planda koyu degrade altında, sayfa kaydırıldıkça ilerler (K-119); perde metin altında 0,66, sağda 0,4 — bu yüzden metin sütununda ikincil yazı ve vurgu beyaz, yol kartı zemini 0,82 (en parlak karede ≥ 4,5:1); metin üstünde video yok.
- **Ürün şeridi:** `--color-surface-darker` band, çipler 36 px, yatay kaydırma (`position: relative`, kaydırma çubuğu gizli).
- **Kategori kartı:** 44 px ikon kutusu (`--navy-dark` + açık çelik ikon, lucide 1.5), h3, açıklama, altta çizgiyle ayrılmış ürün adları (kalın, ≤ 8 + "+N"). Teklif kartı kesik çizgili çerçeve.
- **Öne çıkan hizmet:** geniş iki sütunlu lacivert kart (K-106 `.wide-svc` dili), öne çıkanlar kare madde imi; grup kartları `.home-svc` — bağlantı satırları 44 px, sağda ok.
- **Neden çelik + süreç:** `section-dark` içinde 4 kutu + 4 adım (büyük numara açık çelik, adımlar arası ince çizgi; ≤1023 çizgi yok).
- **Konfigüratör listesi:** 2 sütun satır kartı (40 px glyph + başlık + özet + ok).
- **İletişim bandı:** K-106 CTA bandıyla aynı ızgaralı lacivert zemin ve 4 px açık çelik üst çizgi; birincil düğme gök mavisi; sağda 72 px kartlar.
- Referanstan alınan: yerleşim, bölüm sırası, bilgi mimarisi, iki yollu hero fikri. Alınmayan: açık "kâğıt" zemin, 12 px köşe, Barlow (§0.3). **Lacivert/gök mavisi palet ve logo çizimi K-113 ile alındı** (logonun kendi renkleri).

## 8e · Konfigüratör paneli (K-110)

- Sol panel prototipin bilgi sırasını izler: başlık + özet → KPI kutuları (vurgulu "Toplam çelik") → bayrak → bölümler (kaydırıcı + sayı kutusu, segment, anahtar, seçim) → profil kartları (renk karesi, seçim + "Katalog", kesit satırı) → metraj → lejant → eylemler → notlar. Yeni tür eklerken bu sıra bozulmaz.
- Renkler site tokenlarından (`--color-accent-on-dark`, `--color-surface-dark`); prototipin kendi paleti, logosu ve üst çubuğu **alınmadı** (§0.3). 3B malzeme renkleri (kolon mor, kiriş yeşil, ikincil turkuaz, çapraz mavi, levha gri, kapı altın) lejantla aynı olduğundan tasarım tokenı değildir, motor sabitidir.
- Katalog penceresi `<dialog>`: masaüstünde 1180×780 sınırlı, mobilde tam ekran; satır seçimi klavyeyle (Enter/Boşluk), Esc kapatır.
- Yazdırmada tuval yerine anlık görüntü (`.engine-print-img`) basılır; eylemler, fiyat/kayıt formları ve kaydırıcılar gizlenir.
