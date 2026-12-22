/** Uzun başlıkta " · Site adı" eki eklenmez: arama sonucunda ~60 karakterden sonrası kesilir, ek zaten görünmez ve asıl başlığı kısaltır. */
export const LONG_TITLE = 50;
export function pageTitle(title: string): string | { absolute: string } {
  return title.length > LONG_TITLE ? { absolute: title } : title;
}
