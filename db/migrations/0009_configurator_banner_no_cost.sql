-- Konfigüratör artık fiyat göstermiyor (fiyat WhatsApp/e-posta ile verilir); Ürünler, ürün kategorileri ve Hizmetler'deki
-- "Kendiniz inşa etmek ister misiniz?" bandı hâlâ "yaklaşık maliyeti anında görün" diyordu. Yalnız eski metin duruyorsa değişir.
UPDATE site_settings
SET value = JSON_SET(value,
  '$.lead.tr', 'Yapınızın ölçülerini girin; çelik miktarını ve metrajı anında görün. Sonucu kaydedin, paylaşın ya da teklif isteyin.',
  '$.lead.en', 'Enter your building''s dimensions; see the steel quantity and take-off instantly. Save, share or request a quote.')
WHERE `key` = 'configurator.banner'
  AND JSON_UNQUOTE(JSON_EXTRACT(value, '$.lead.tr')) = 'Yapınızın ölçülerini girin; çelik miktarını, metrajı ve yaklaşık maliyeti anında görün. Sonucu kaydedin, paylaşın ya da teklif isteyin.';
