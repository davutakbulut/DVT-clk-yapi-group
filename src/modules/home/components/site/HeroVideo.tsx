'use client';

import { useEffect, useRef, useState } from 'react';

interface Props {
  readonly desktopSrc: string | null;
  readonly mobileSrc: string | null;
  readonly desktopPoster: string | null;
  readonly mobilePoster: string | null;
}

type Mode = 'poster' | 'scrub' | 'loop';

/**
 * Scroll video hero (03-RESPONSIVE-ANIMATION): kaydırdıkça video KARE KARE ilerler (`currentTime` scrub; kaynak `-g 1`
 * ile kodlanır → her kare keyframe, seek takılmaz). Her kırılımda scrub: tablet ve masaüstü yatay kaynak, telefon dikey
 * kırpılmış yüksek çözünürlüklü kaynak; `reduced-motion`/`saveData`: yalnız poster (video hiç yüklenmez).
 * Poster her zaman ilk boyanır (LCP), video hazır olunca üstüne oturur. GSAP/ScrollTrigger pin YOK: CSS sticky + tek rAF.
 * iOS/zayıf cihaz: seek gecikmesi ölçülür, eşik aşılırsa otomatik döngüye düşülür. Bölümün yüksekliği CSS'te sabittir
 * (moda göre değişmez) → JS gelince alttaki içerik kaymaz.
 */
export function HeroVideo({ desktopSrc, mobileSrc, desktopPoster, mobilePoster }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>('poster');
  const [wide, setWide] = useState(true);
  const [ready, setReady] = useState(false);
  const [decided, setDecided] = useState(false);
  /** Scrub kaynağı: tamamen indirilmiş blob adresi (ya da indirme başarısızsa doğrudan adres). */
  const [scrubSrc, setScrubSrc] = useState<string | null>(null);

  // Tablet ve üstü: -g 1 yatay kaynak; telefon: -g 1 dikey kırpılmış yüksek çözünürlüklü kaynak
  const sourceUrl = (wide ? desktopSrc : mobileSrc) ?? desktopSrc ?? mobileSrc;
  const poster = mobilePoster ?? desktopPoster;

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const tabletUp = window.matchMedia('(min-width: 768px)');
    const desktopUp = window.matchMedia('(min-width: 1024px)');
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const decide = () => {
      setWide(tabletUp.matches);
      setDecided(true);
      if (reduced.matches || saveData) {
        setMode('poster');
        return;
      }
      setMode('scrub'); // telefon dahil her kırılımda scrub; cihaz kaldırmazsa aşağıda döngüye düşülür
    };
    decide();
    // matchMedia dinleyicisi: kırılım/yön değişince mod yeniden seçilir (elle innerWidth kontrolü yok)
    for (const mq of [reduced, tabletUp, desktopUp]) mq.addEventListener('change', decide);
    return () => {
      for (const mq of [reduced, tabletUp, desktopUp]) mq.removeEventListener('change', decide);
    };
  }, []);

  // Metin ekrandan uzunsa (telefon) önce sonuna kadar kayar, sonra sabitlenir → yol kartları görünmeden kalmaz
  useEffect(() => {
    const section = wrapRef.current?.closest<HTMLElement>('.hero');
    const copy = section?.querySelector<HTMLElement>('.home-hero-grid');
    if (!section || !copy) return;
    const observer = new ResizeObserver(() => section.style.setProperty('--hero-copy-h', `${copy.offsetHeight}px`));
    observer.observe(copy);
    return () => observer.disconnect();
  }, []);

  // Scrub: video TAMAMEN indirilir (blob) → her `currentTime` atlaması bellekten çözülür, ağ beklemez; kare atlamaz.
  // Başarısız olursa (CORS/ağ) doğrudan adrese düşülür; site yine çalışır.
  useEffect(() => {
    if (!decided || mode !== 'scrub' || !sourceUrl) return;
    const controller = new AbortController();
    let objectUrl: string | null = null;
    setScrubSrc(null);
    setReady(false);
    (async () => {
      try {
        const res = await fetch(sourceUrl, { signal: controller.signal, priority: 'low' });
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setScrubSrc(objectUrl);
      } catch {
        if (!controller.signal.aborted) setScrubSrc(sourceUrl);
      }
    })();
    return () => {
      controller.abort();
      // Blob adresi, <video> onu hâlâ kullanırken serbest bırakılmamalı (ERR_FILE_NOT_FOUND → onError → kalıcı poster).
      // Önce kaynak state'ten çıkarılır; adres video öğesi söküldükten sonra bırakılır.
      if (objectUrl) {
        const stale = objectUrl;
        setScrubSrc((cur) => (cur === stale ? null : cur));
        window.setTimeout(() => URL.revokeObjectURL(stale), 2000);
      }
    };
  }, [decided, mode, sourceUrl]);

  useEffect(() => {
    const video = videoRef.current;
    const wrap = wrapRef.current;
    if (!video || !wrap || mode === 'poster') return;
    if (mode === 'loop') {
      video.loop = true;
      void video.play().catch(() => setMode('poster'));
      return;
    }
    // iOS Safari: duraklatılmış video kare çözmeye başlamaz → `currentTime` seek'i boş kalır. Sessiz + playsInline olduğu için
    // kısa bir oynat-duraklat çağrısı kod çözücüyü uyandırır; reddedilirse (düşük güç modu) poster kalır, scrub yine denenir.
    void video
      .play()
      .then(() => video.pause())
      .catch(() => undefined);
    // Scrub: kaydırma ilerlemesi (0..1) → currentTime. rAF'ta yumuşatılır; önceki seek bitmeden yenisi verilmez.
    let target = 0;
    let current = 0;
    let frame = 0;
    let seekStarted = 0;
    let slowSeeks = 0;
    let seeks = 0;
    const onScroll = () => {
      const rect = wrap.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      target = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
    };
    const onSeeked = () => {
      if (!seekStarted) return;
      seeks += 1;
      if (performance.now() - seekStarted > 250) slowSeeks += 1;
      seekStarted = 0;
      // İlk 12 seek'in yarısından fazlası yavaşsa cihaz scrub'ı kaldırmıyor → döngüye düş
      if (seeks === 12 && slowSeeks > 6) setMode('loop');
    };
    const tick = () => {
      current += (target - current) * 0.14;
      if (Math.abs(target - current) < 0.0005) current = target;
      const d = video.duration;
      if (Number.isFinite(d) && d > 0 && !video.seeking) {
        // Son kareye tam oturmasın (bazı tarayıcılar `ended` durumunda siyah kare verir)
        const t = Math.min(d - 0.05, current * d);
        if (Math.abs(video.currentTime - t) > 1 / 50) {
          seekStarted = performance.now();
          video.currentTime = t;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    video.addEventListener('seeked', onSeeked);
    frame = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      video.removeEventListener('seeked', onSeeked);
      cancelAnimationFrame(frame);
    };
  }, [mode, wide, scrubSrc]);


  return (
    <div ref={wrapRef} className="hero-scrub" aria-hidden="true">
      <div className="hero-stage">
        {poster ? (
          <picture>
            {desktopPoster ? <source srcSet={desktopPoster} media="(min-width: 768px)" /> : null}
            { }
            <img src={poster} alt="" fetchPriority="high" decoding="async" className={`hero-media ${ready ? 'hero-media-hidden' : ''}`} />
          </picture>
        ) : null}
        {mode !== 'poster' && sourceUrl && (mode === 'loop' || scrubSrc) ? (
          <video
            key={mode === 'scrub' ? scrubSrc : sourceUrl}
            ref={videoRef}
            src={mode === 'scrub' ? (scrubSrc ?? undefined) : sourceUrl}
            muted
            playsInline
            preload="auto"
            tabIndex={-1}
            onLoadedData={() => setReady(true)}
            onError={() => {
              setReady(false);
              // Bellekteki (blob) kopya okunamadıysa doğrudan adrese düş; o da olmazsa poster kalır (boş/siyah sahne yok)
              if (mode === 'scrub' && scrubSrc?.startsWith('blob:') && sourceUrl) {
                setScrubSrc(sourceUrl);
                return;
              }
              setMode('poster');
            }}
            className={`hero-media ${ready ? '' : 'hero-media-hidden'}`}
          />
        ) : null}
      </div>
    </div>
  );
}
