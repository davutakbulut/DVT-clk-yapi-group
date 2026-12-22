import { describe, expect, it } from 'vitest';
import { bomGroupLabel, type EngineT } from '../domain/bomLabel';

const msgs: Record<string, string> = { 'hall.bom.col': 'Kolon', 'common.bom.plates': 'Bağlantı levhaları', 'common.bom.bolt': 'Cıvata {label}' };
const te = Object.assign((k: string, v?: Record<string, string>) => (msgs[k] ?? `Engine.${k}`).replace('{label}', v?.['label'] ?? ''), { has: (k: string) => k in msgs }) as EngineT;

describe('bomGroupLabel', () => {
  it('türe özgü ad', () => expect(bomGroupLabel(te, 'hall', 'col')).toBe('Kolon'));
  it('levha ve cıvata ortak addan', () => {
    expect(bomGroupLabel(te, 'hall', 'plates')).toBe('Bağlantı levhaları');
    expect(bomGroupLabel(te, 'hall', 'bolt_M16')).toBe('Cıvata M16');
  });
  it('bilinmeyen anahtar olduğu gibi', () => expect(bomGroupLabel(te, 'hall', 'eski')).toBe('eski'));
});
