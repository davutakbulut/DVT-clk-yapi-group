-- Ana sayfa videosu yeniden kaydırmayla ilerliyor (K-119): her karesi anahtar kare olan (-g 1) dosyalara dönülür.
-- 2026-12-22'deki sıkıştırma tek anahtar kare bırakmıştı; o dosyalarda kaydırma takılır. Dosyalar sunucuda duruyor.
-- Yalnız sıkıştırılmış dosya hâlâ bağlıysa uygulanır; panelden yeni video yüklendiyse dokunmaz.
UPDATE media_library
   SET storage_path = 'hero/hero-desktop-g1-f207fab862b0.mp4', file_name = 'hero-desktop-g1-f207fab862b0.mp4', size_bytes = 6756991, width = 1280, height = 720
 WHERE storage_path = 'hero/hero-desktop-g2-1d139f48b5c7.mp4';

UPDATE media_library
   SET storage_path = 'hero/hero-mobile-portrait-g1-7381f6049691.mp4', file_name = 'hero-mobile-portrait-g1-7381f6049691.mp4', size_bytes = 5559618, width = 912, height = 1080
 WHERE storage_path = 'hero/hero-mobile-portrait-g2-a750855700c1.mp4';
