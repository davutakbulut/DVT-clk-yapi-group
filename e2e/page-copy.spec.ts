import { expect, test } from '@playwright/test';

const EMAIL = process.env['E2E_ADMIN_EMAIL'];
const PASSWORD = process.env['E2E_ADMIN_PASSWORD'];
// Form Hizmetler/Projeler metinlerini de birlikte yazar → canlı veritabanında ASLA kaydedilmez:
//   set -a; . ./.env.local; set +a; MYSQL_URL="$MYSQL_TEST_URL" npx playwright test e2e/page-copy.spec.ts --project=desktop
const onTestDb = !!process.env['MYSQL_TEST_URL'] && process.env['MYSQL_URL'] === process.env['MYSQL_TEST_URL'];

test('sayfa metinleri: konfigüratör bandı kaydedilir, Ürünler sayfasında görünür, geri alınır', async ({ page }) => {
  test.skip(!EMAIL || !PASSWORD || !onTestDb, 'yalnız test veritabanında');
  test.skip(test.info().project.name !== 'desktop', 'ortak ayar satırı: yalnız desktop');
  const path = '/admin/settings/pages';
  await page.goto(`/tr/giris?next=${encodeURIComponent(path)}`);
  await page.waitForLoadState('networkidle');
  await page.getByLabel('E-posta').fill(EMAIL!);
  await page.getByLabel('Şifre', { exact: true }).fill(PASSWORD!);
  await page.getByRole('button', { name: 'Giriş yap' }).click();
  await page.waitForURL((url) => url.pathname === path);

  const title = page.locator('[name="cTitleTr"]');
  const save = async (value: string) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await title.fill(value);
    const done = page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === path);
    await page.getByRole('button', { name: 'Kaydet' }).click();
    expect((await done).status()).toBe(200);
    await page.goto('/tr/urunler');
  };
  const original = await title.inputValue();
  expect(original).not.toBe('');
  const changed = `E2E bant ${Date.now()}`;
  try {
    await save(changed);
    await expect(page.getByRole('complementary', { name: changed })).toBeVisible();
  } finally {
    await save(original);
  }
  await expect(page.getByRole('complementary', { name: original })).toBeVisible();
});
