// zod'suz: ErrorReporter (her sayfada istemci) yalnız bunu alır
/** Tarayıcı hata yakalayıcısı için: sayfa başına en çok N rapor, aynı mesaj bir kez. */
export function createClientDedupe(limit = 5) {
  const seen = new Set<string>();
  return (message: string): boolean => {
    if (seen.size >= limit || seen.has(message)) return false;
    seen.add(message);
    return true;
  };
}
