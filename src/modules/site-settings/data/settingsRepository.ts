import { cached } from '@/core/cache/cached';
import { CACHE_TAGS } from '@/core/cache/tags';
import { createPublicClient } from '@/core/db/createPublicClient';
import { appError, err, ok, type Result } from '@/core/errors/result';
import { parseSettings, type PublicSettings } from '../domain/settings';

const MODULE = 'site-settings';

async function fetchPublicSettings(): Promise<Result<PublicSettings>> {
  const client = createPublicClient();
  if (!client.ok) return client;
  // RLS zaten is_public=false satırları vermez; filtre niyeti belgeler.
  const { data, error } = await client.data.from('site_settings').select('key, value').eq('is_public', true);
  if (error) return err(appError('external_service', error.message, { module: MODULE }));
  try {
    return ok(parseSettings(data));
  } catch (cause) {
    return err(appError('validation', 'site_settings ayrıştırılamadı', { module: MODULE, cause }));
  }
}

export const getCachedPublicSettings = cached(fetchPublicSettings, ['site-settings', 'public'], { tags: [CACHE_TAGS.siteSettings] });

export interface OgImage {
  readonly path: string;
  readonly width: number | null;
  readonly height: number | null;
}

/** Varsayılan paylaşım görseli (seo.default_og_media_id): görseli olmayan sayfaların og:image'ı. */
async function fetchMediaRef(id: string): Promise<Result<OgImage | null>> {
  const client = createPublicClient();
  if (!client.ok) return client;
  const { data, error } = await client.data.from('media_library').select('storage_path, width, height').eq('id', id).maybeSingle();
  if (error) return err(appError('external_service', error.message, { module: MODULE }));
  return ok(data ? { path: data.storage_path, width: data.width, height: data.height } : null);
}

export const getCachedMediaRef = cached(fetchMediaRef, ['site-settings', 'media-ref'], { tags: [CACHE_TAGS.siteSettings, CACHE_TAGS.media] });
