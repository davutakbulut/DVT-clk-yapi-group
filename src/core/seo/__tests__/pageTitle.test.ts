import { describe, expect, it } from 'vitest';
import { pageTitle } from '../pageTitle';

describe('pageTitle', () => {
  it('kısa başlık site adı şablonunu kullanır', () => expect(pageTitle('Betonarme')).toBe('Betonarme'));
  it('uzun başlık eksiz (absolute) verilir', () => expect(pageTitle('x'.repeat(51))).toEqual({ absolute: 'x'.repeat(51) }));
});
