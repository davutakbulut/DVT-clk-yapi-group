import { describe, expect, it } from 'vitest';
import { legalDescription } from '../domain/legalDescription';

describe('legalDescription', () => {
  it('tarih satırını ve başlığı atlar, biçimi temizler', () => {
    expect(legalDescription('*Son güncelleme: 18 Eylül*\r\n\r\n## Amaç\n\nTercihinizi **Çerez ayarları** [bağlantısından](/x) değiştirin.')).toBe('Tercihinizi Çerez ayarları bağlantısından değiştirin.');
  });
  it('uzun paragrafı sözcük sınırında keser', () => {
    const d = legalDescription('kelime '.repeat(60))!;
    expect(d.length).toBeLessThanOrEqual(156);
    expect(d.endsWith('kelime…')).toBe(true);
  });
  it('boş metinde açıklama yok', () => {
    expect(legalDescription('*Son güncelleme*')).toBeUndefined();
  });
});
