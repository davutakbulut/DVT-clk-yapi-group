import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import { getSiteUrl } from '@/core/config/site';

export interface RedirectRule {
  readonly source: string;
  readonly target: string | null;
  readonly status: 301 | 302 | 307 | 308 | 410;
}

interface CacheState {
  fetchedAt: number;
  rules: ReadonlyMap<string, RedirectRule>;
  base: string; // listeyi döndüren adres: isabet sayacı da oraya gider
}

const TTL_MS = 60_000;
const SKIP = ['/admin', '/api', '/_next', '/auth'];
let state: CacheState | null = null;

function normalize(pathname: string): string {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return trimmed || '/';
}

async function fetchRules(base: string): Promise<RedirectRule[]> {
  const res = await fetch(`${base}/api/redirects`, { headers: { accept: 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(3000) });
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { rules?: RedirectRule[] }).rules ?? [];
}

/** İsteğin iç adresi cPanel/Passenger'da (soket, 0.0.0.0) kendine ulaşamaz → sitenin genel adresi yedek. */
function bases(origin: string): string[] {
  try {
    const site = getSiteUrl().origin;
    return site === origin ? [origin] : [origin, site];
  } catch {
    return [origin]; // NEXT_PUBLIC_SITE_URL boş/bozuk
  }
}

async function loadRules(origin: string): Promise<ReadonlyMap<string, RedirectRule>> {
  const now = Date.now();
  if (state && now - state.fetchedAt < TTL_MS) return state.rules;
  for (const base of bases(origin)) {
    try {
      const map = new Map<string, RedirectRule>();
      for (const r of await fetchRules(base)) map.set(normalize(r.source), r);
      state = { fetchedAt: now, rules: map, base };
      return state.rules;
    } catch {
      // sıradaki adres denenir
    }
  }
  // Liste alınamazsa eski önbellek kalır; hiç yoksa boş: yönlendirme atlanır, site çalışır (K-42)
  state = { fetchedAt: now, rules: state?.rules ?? new Map(), base: state?.base ?? origin };
  return state.rules;
}

/**
 * Elle yönlendirmeler (K-61): middleware kuralları /api/redirects'ten 60 sn'de bir çeker, bellekte tutar; eşleşince
 * 301/302/307/308 ya da 410 döner ve isabeti arka planda sayar. Veritabanı yolculuğu yalnız eşleşen isteklerde (hit).
 */
export async function matchRedirect(request: NextRequest, event: NextFetchEvent): Promise<NextResponse | null> {
  const { pathname, origin, search } = request.nextUrl;
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  if (SKIP.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  const rules = await loadRules(origin);
  if (rules.size === 0) return null;
  const rule = rules.get(normalize(pathname));
  if (!rule) return null;
  event.waitUntil(fetch(`${state?.base ?? origin}/api/redirects/hit`, { method: 'POST', headers: { 'content-type': 'application/json', ...(process.env['RPC_GATE_SECRET'] ? { 'x-clk-gate': process.env['RPC_GATE_SECRET'] } : {}) }, body: JSON.stringify({ path: rule.source }) }).catch(() => undefined));
  if (rule.status === 410 || !rule.target) return new NextResponse(null, { status: 410 });
  const target = /^https?:\/\//.test(rule.target) ? new URL(rule.target) : new URL(`${rule.target}${rule.target.includes('?') ? '' : search}`, origin);
  return NextResponse.redirect(target, rule.status);
}

/** Test/yeniden yükleme için. */
export function resetRedirectCache(): void {
  state = null;
}
