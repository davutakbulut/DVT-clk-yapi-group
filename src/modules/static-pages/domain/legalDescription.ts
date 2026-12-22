/** Yasal metnin meta açıklaması: tarih satırı ve başlıklar atlanır, ilk paragraf düz metne çevrilip ~155 karakterde sözcük sınırından kesilir. */
export function legalDescription(markdown: string, max = 155): string | undefined {
  const para = markdown
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .find((p) => p && !p.startsWith('#') && !/^\*[^*]+\*$/.test(p));
  if (!para) return undefined;
  const text = para
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}
