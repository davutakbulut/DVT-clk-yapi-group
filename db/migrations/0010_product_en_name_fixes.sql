-- İngilizce ad/adres hataları (SEO denetimi 2026-12-22'de raporlandı, panelden düzeltilmedi). Yalnız eski hatalı değer duruyorsa
-- değişir; panelde elle düzeltilmişse dokunulmaz. Değişen İngilizce adreslere eski adresten kalıcı yönlendirme (K-61).

-- Sunta = particleboard (hardboard başka ürün: ince sert lif levha)
UPDATE products SET
  name = JSON_SET(name, '$.en', 'Particleboard'),
  short_description = JSON_SET(short_description, '$.en', 'Particleboard'),
  slug = JSON_SET(slug, '$.en', 'particleboard')
WHERE JSON_UNQUOTE(JSON_EXTRACT(slug, '$.tr')) = 'sunta' AND JSON_UNQUOTE(JSON_EXTRACT(slug, '$.en')) = 'hardboard';

-- Sürme yalıtım = sıvı uygulanan su yalıtımı ("lift-on" anlamsız)
UPDATE products SET
  name = JSON_SET(name, '$.en', 'Liquid-Applied Waterproofing Materials'),
  short_description = JSON_SET(short_description, '$.en', 'Liquid-Applied Waterproofing Materials'),
  slug = JSON_SET(slug, '$.en', 'liquid-applied-waterproofing')
WHERE JSON_UNQUOTE(JSON_EXTRACT(slug, '$.tr')) = 'surme-yalitim-urunleri' AND JSON_UNQUOTE(JSON_EXTRACT(slug, '$.en')) = 'lift-on-insulation-materials';

-- Yazım hataları
UPDATE products SET
  short_description = JSON_SET(short_description, '$.en', 'Trapezoidal Metal Sheet'),
  slug = JSON_SET(slug, '$.en', 'trapezoidal-metal-sheet')
WHERE JSON_UNQUOTE(JSON_EXTRACT(slug, '$.tr')) = 'trapez-sac' AND JSON_UNQUOTE(JSON_EXTRACT(slug, '$.en')) = 'trapeziodal-metal-sheet';

UPDATE products SET short_description = JSON_SET(short_description, '$.en', 'Cement-Based Waterproofing Products')
WHERE JSON_UNQUOTE(JSON_EXTRACT(slug, '$.tr')) = 'cimento-esasli' AND JSON_UNQUOTE(JSON_EXTRACT(short_description, '$.en')) = 'Cemen-Based Waterproofing Products';

-- Boru profil: EN kısa açıklama Türkçe kalmıştı; EN SEO açıklaması kapı/pencere kasasını anlatıyordu (onaylı taslak, 0008'de alan dolu olduğu için yazılmamıştı)
UPDATE products SET short_description = JSON_SET(short_description, '$.en', 'Pipe Sections')
WHERE JSON_UNQUOTE(JSON_EXTRACT(slug, '$.tr')) = 'boru-profil' AND JSON_UNQUOTE(JSON_EXTRACT(short_description, '$.en')) = 'Boru Profiller';

UPDATE products SET seo_description = JSON_SET(seo_description, '$.en', 'TS EN 10219 / EN 10255 round steel pipe sections: diameter, wall thickness, kg/m weight table and section properties. Get a quote with the weight calculator.')
WHERE JSON_UNQUOTE(JSON_EXTRACT(slug, '$.tr')) = 'boru-profil' AND JSON_UNQUOTE(JSON_EXTRACT(seo_description, '$.en')) LIKE 'A steel sub-frame that fixes the opening%';

INSERT INTO redirects (source_path, target_path, status_code, note)
SELECT src, dst, 308, 'Ürün İngilizce adresi düzeltildi (0010)' FROM (
  SELECT '/en/products/hardboard' AS src, '/en/products/particleboard' AS dst
  UNION ALL SELECT '/en/products/lift-on-insulation-materials', '/en/products/liquid-applied-waterproofing'
  UNION ALL SELECT '/en/products/trapeziodal-metal-sheet', '/en/products/trapezoidal-metal-sheet'
) AS r
WHERE NOT EXISTS (SELECT 1 FROM redirects x WHERE x.source_path = r.src);
