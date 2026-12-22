#!/usr/bin/env node
// Panelde CRLF hatası (parseGrouped, 2026-12-22 düzeltildi) yüzünden son satır dışındaki grupları silinen ürün seçeneklerini
// kaynak örnek sayfalardan geri yükler: formats, grades_by_group, surfaces_by_group. Yalnız bu üç alana dokunur, idempotent.
//   node --env-file=.env.local scripts/mysql/repair-grouped-options.mjs [--dry]
import { readFileSync } from 'node:fs';
import { connect } from './lib.mjs';

const dry = process.argv.includes('--dry');
// Kaynak: import-product-families.mjs ile aynı yüzey eşlemesi (plaka ürünleri)
const SURF_BY_GROUP = { DKP: ['raw', 'red'], GLV: ['galv'], CTA: ['alu'], CTP: ['ss'] };
const SOURCES = { tugla: '_archive/prototypes/yapi-malzemeleri/tugla.html', 'ceta-sac': '_archive/prototypes/urun-sayfalari/ceta-sac.html' };

const db = await connect();
for (const [slug, file] of Object.entries(SOURCES)) {
  const cfg = JSON.parse(/const CFG=(\{.*?\});\n/s.exec(readFileSync(file, 'utf8'))[1]);
  const codes = (cfg.groups ?? []).map((g) => g.c);
  const patch = {};
  if (cfg.formats) patch.formats = cfg.formats;
  if (cfg.grades && !Array.isArray(cfg.grades)) patch.grades_by_group = cfg.grades;
  if (cfg.plate && codes.some((c) => SURF_BY_GROUP[c])) patch.surfaces_by_group = Object.fromEntries(codes.filter((c) => SURF_BY_GROUP[c]).map((c) => [c, SURF_BY_GROUP[c]]));
  const [[row]] = await db.query("SELECT id, options FROM products WHERE JSON_VALUE(slug, '$.tr') = ?", [slug]);
  if (!row) { console.log(`${slug}: ürün yok`); continue; }
  const before = Object.fromEntries(Object.keys(patch).map((k) => [k, Object.keys(row.options?.[k] ?? {}).join(',')]));
  const after = Object.fromEntries(Object.keys(patch).map((k) => [k, Object.keys(patch[k]).join(',')]));
  console.log(`${slug}: ${JSON.stringify(before)} → ${JSON.stringify(after)}${dry ? ' (deneme)' : ''}`);
  if (!dry) await db.query('UPDATE products SET options = ? WHERE id = ?', [JSON.stringify({ ...row.options, ...patch }), row.id]);
}
await db.end();
