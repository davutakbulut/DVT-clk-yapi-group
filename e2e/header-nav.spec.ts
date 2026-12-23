import { expect, test } from '@playwright/test';

// Menü sütunu taşınca son öğeler sessizce kesiliyordu (kaydırma çubuğu gizli) → başlığın her genişliğinde sığmalı.
// Windows'ta kaydırma çubuğu sayfadan ~15 px yer; o darlıkta da denenir.
test.describe('üst menü', () => {
  for (const locale of ['tr', 'en']) {
    for (const user of [null, { name: 'Muhammed Abdurrahman', isStaff: false }]) {
    test(`${locale}, ${user ? 'uzun adlı üye' : 'ziyaretçi'}: hiçbir öğe kesilmez`, async ({ page }) => {
      test.skip(test.info().project.name !== 'desktop', 'yalnız desktop');
      await page.route(/\/api\/me\?/, (route) => route.fulfill({ json: { user } }));
      await page.goto(`/${locale}`);
      if (user) await expect(page.locator('.site-header summary')).toHaveCount(1);
      const list = page.locator('.site-header-nav ul');
      for (const width of [1024, 1279, 1280, 1359, 1360, 1440, 1536, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        for (const scrollbar of [0, 15]) {
          await page.evaluate((px) => (document.body.style.paddingRight = `${px}px`), scrollbar);
          const hidden = await list.evaluate((el) => el.scrollWidth - el.clientWidth);
          expect(hidden, `${width} px, kaydırma çubuğu ${scrollbar}`).toBeLessThanOrEqual(0);
        }
      }
    });
    }
  }
});
