// zod'suz: Tracker (her sayfada istemci) yalnız bunları alır; classify.ts'deki şemalar istemci paketine girmesin
export function detectDevice(width: number): 'mobile' | 'tablet' | 'desktop' {
  if (width < 768) return 'mobile';
  if (width < 1120) return 'tablet';
  return 'desktop';
}

export function rateVital(metric: 'LCP' | 'CLS' | 'INP' | 'TTFB' | 'FCP', value: number): 'good' | 'needs_improvement' | 'poor' {
  const t: Record<typeof metric, [number, number]> = { LCP: [2500, 4000], CLS: [0.1, 0.25], INP: [200, 500], TTFB: [800, 1800], FCP: [1800, 3000] };
  const [good, poor] = t[metric];
  return value <= good ? 'good' : value <= poor ? 'needs_improvement' : 'poor';
}
