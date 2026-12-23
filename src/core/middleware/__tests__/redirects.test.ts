import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, type NextFetchEvent } from 'next/server';
import { matchRedirect, resetRedirectCache } from '../redirects';

const event = { waitUntil: () => undefined } as unknown as NextFetchEvent;

describe('matchRedirect', () => {
  afterEach(() => {
    resetRedirectCache();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("iç adres listeyi veremezse sitenin genel adresinden alır (cPanel/Passenger)", async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://site.test');
    const fetchMock = vi.fn(async (url: string) => {
      if (url.startsWith('http://0.0.0.0')) throw new Error('ECONNREFUSED');
      return new Response(JSON.stringify({ rules: [{ source: '/tr/fiyatlar', target: '/tr/teklif-al', status: 308 }] }));
    });
    vi.stubGlobal('fetch', fetchMock);
    const res = await matchRedirect(new NextRequest('http://0.0.0.0/tr/fiyatlar'), event);
    expect(res?.status).toBe(308);
    expect(res?.headers.get('location')).toBe('http://0.0.0.0/tr/teklif-al');
    expect(fetchMock).toHaveBeenCalledWith('https://site.test/api/redirects', expect.anything());
  });
});
