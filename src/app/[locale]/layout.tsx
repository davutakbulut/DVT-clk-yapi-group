import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { getSiteUrl } from '@/core/config/site';
import { getDefaultOgImage, getPublicSettings } from '@/modules/site-settings';
import { publicStorageUrl, readMediaEnv } from '@/core/storage';
import { pickLocale } from '@/lib/localized';
import { routing } from '@/i18n/routing';
import { fontClassNames } from '@/ui/fonts';
import '@/styles/globals.css';

interface Props {
  readonly children: ReactNode;
  readonly params: Promise<{ locale: string }>;
}

// K-46 emniyet kemeri: etiketli önbellek düşürülmese bile (ör. footer'daki yıl, elle DB düzenlemesi) sayfalar en geç
// bir saatte kendini yeniler. Etiket düşürme (revalidateTag) anında yenilemeyi sağlar; bu yalnız üst sınır.
export const revalidate = 3600;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const [t, settings, og] = await Promise.all([getTranslations({ locale, namespace: 'Meta' }), getPublicSettings(), getDefaultOgImage()]);
  const siteName = pickLocale(settings.siteName, locale, { fallback: 'tr' }) || t('siteName');
  const description = pickLocale(settings.seoDescription, locale) || undefined;
  const v = settings.seoVerification;
  const media = readMediaEnv();
  const ogImages = og && media.ok ? [{ url: publicStorageUrl(media.data.url, { bucket: 'media', path: og.path }), ...(og.width ? { width: og.width } : {}), ...(og.height ? { height: og.height } : {}) }] : null;

  return {
    metadataBase: getSiteUrl(),
    title: { default: siteName, template: `%s · ${siteName}` },
    description,
    // Varsayılan paylaşım görseli (Ayarlar → SEO): kendi görseli olmayan sayfalara geçer; detay sayfaları kendi kapaklarıyla ezer
    openGraph: { siteName, locale: locale === 'tr' ? 'tr_TR' : 'en_US', type: 'website', ...(ogImages ? { images: ogImages } : {}) },
    twitter: { card: 'summary_large_image', ...(ogImages ? { images: ogImages.map((i) => i.url) } : {}) },
    // K-99: geliştirici imzası (site ayarı) — author/creator meta etiketleri
    ...(settings.developer ? { authors: [{ name: settings.developer.name, ...(settings.developer.url ? { url: settings.developer.url } : {}) }], creator: settings.developer.name, other: { designer: settings.developer.name, developer: settings.developer.name } } : {}),
    verification: { ...(v.google ? { google: v.google } : {}), ...(v.yandex ? { yandex: v.yandex } : {}), ...(v.bing ? { other: { 'msvalidate.01': v.bing } } : {}) },
  };
}

// Bilinçli olarak İNCE: error.tsx kendi segmentinin layout'unu yakalayamaz. Burada fırlayan hata
// köke (global-error) düşer; bu yüzden veri çekimi (marketing)/layout.tsx'e iner.
export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  // Panel metinleri (Admin, ~%55) ziyaretçi sayfalarının istemci paketine girmez; /admin kendi sağlayıcısını kurar
  const messages = Object.fromEntries(Object.entries(await getMessages()).filter(([ns]) => ns !== 'Admin'));

  return (
    <html lang={locale} data-surface="site" className={fontClassNames} suppressHydrationWarning>
      <body>
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
