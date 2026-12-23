import { expect, test } from '@playwright/test';

// İlk giriş yükleyicisi (K-74): otomasyonda varsayılan KAPALI (E2E/Lighthouse etkilenmez); ?clk_loader=1 ile zorlanır.
test.describe('site yükleyicisi', () => {
  test('otomasyonda çıkmaz; içerik hemen erişilebilir', async ({ page }) => {
    await page.goto('/tr');
    await expect(page.locator('html')).not.toHaveClass(/clk-loading/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('zorlanınca: durum bölgesi görünür, ilerler, kapanır, oturuma işaret yazar; içerik altta DOM\'da', async ({ page }) => {
    await page.goto('/tr?clk_loader=1');
    const loader = page.getByRole('status', { name: 'Sayfa yükleniyor' });
    await expect(loader).toBeVisible();
    // içerik katmanın altında render edilmiş (SSR): h1 DOM'da
    await expect(page.locator('h1')).toHaveCount(1);
    // video beklenmez: ana sayfada perde her zaman üst sınıra (eskiden 7 sn) takılıyordu
    await expect(loader).toBeHidden({ timeout: 4500 });
    await expect(page.locator('html')).not.toHaveClass(/clk-loading/);
    expect(await page.evaluate(() => sessionStorage.getItem('clk:loaded'))).toBe('1');
    // kaydırma kilidi kalktı
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
  });

  // K-119: video kendiliğinden oynamaz, sayfa kaydırıldıkça ilerler
  test('hero videosu kaydırmayla ilerler, kaydırma durunca durur, yukarı çıkınca geri sarar', async ({ page }) => {
    await page.goto('/tr');
    test.skip((await page.locator('.hero-scrub').count()) === 0, 'Veritabanı yok (CI)');
    const video = page.locator('.hero video');
    await expect(video).toHaveJSProperty('readyState', 4, { timeout: 25000 });
    const time = () => video.evaluate((v: HTMLVideoElement) => v.currentTime);
    expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    expect(await time()).toBeLessThan(0.2);
    await page.evaluate(() => {
      const wrap = document.querySelector('.hero-scrub') as HTMLElement;
      window.scrollTo({ top: (wrap.offsetHeight - window.innerHeight) / 2, behavior: 'instant' });
    });
    await expect.poll(time, { timeout: 10000 }).toBeGreaterThan(2.5);
    expect(await time()).toBeLessThan(4.5);
    expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect.poll(time, { timeout: 10000 }).toBeLessThan(0.3);
  });

  test('hareket azaltma açıkken video yüklenmez, kapak görseli kalır', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/tr');
    test.skip((await page.locator('.hero-scrub').count()) === 0, 'Veritabanı yok (CI)');
    await expect(page.locator('.hero img.hero-media')).toBeVisible();
    await expect(page.locator('.hero video')).toHaveCount(0);
  });
});
