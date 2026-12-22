/** Kaydedilmiş kalemin (element_group) adı: türe özgü Engine.<kind>.bom.<key>; yoksa ortak levha/cıvata adı; o da yoksa anahtarın kendisi.
 *  next-intl eksik anahtarda hata fırlatmaz, "Engine.hall.bom.plates" döndürür — bu yüzden `has` ile bakılır. */
export interface EngineT {
  (key: string, values?: Record<string, string>): string;
  has(key: string): boolean;
}
export function bomGroupLabel(te: EngineT, kind: string, group: string): string {
  if (te.has(`${kind}.bom.${group}`)) return te(`${kind}.bom.${group}`);
  if (group.startsWith('bolt_')) return te('common.bom.bolt', { label: group.slice(5) });
  if (te.has(`common.bom.${group}`)) return te(`common.bom.${group}`);
  return group;
}
