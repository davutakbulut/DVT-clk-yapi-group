-- SEO denetimi (2026-12-22): ana sayfa <title> yalnız site adıydı ("CLK Yapı Group", TR ve EN aynı) → anahtar kelimeli başlık.
-- Panelden düzenlenir (Ayarlar → SEO); boşsa site adına düşer. Var olan değer ezilmez.
INSERT INTO site_settings (`key`, value, is_public, description)
VALUES (
  'seo.home_title',
  JSON_OBJECT('tr', 'Çelik Konstrüksiyon ve Yapı Malzemeleri | CLK Yapı Group', 'en', 'Steel Construction and Building Materials | CLK Yapı Group'),
  TRUE,
  'Ana sayfa başlığı (title) {tr,en}'
)
ON DUPLICATE KEY UPDATE `key` = `key`;
