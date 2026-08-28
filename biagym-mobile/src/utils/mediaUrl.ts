import { API_BASE_URL } from '@/constants';

/** API origin without /api suffix — e.g. http://192.168.0.17:8000 */
function getApiOrigin(): string {
  try {
    const base = API_BASE_URL.replace(/\/api\/?$/, '');
    const url = new URL(base);
    return url.origin;
  } catch {
    return 'http://localhost:8000';
  }
}

/**
 * Fix media URLs saved as localhost when the app runs on another device/IP.
 */
export function resolveMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined;

  const trimmed = url.trim();
  if (!trimmed) return undefined;

  const origin = getApiOrigin();

  if (trimmed.startsWith('/')) {
    return `${origin}${trimmed}`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return `${origin}${parsed.pathname}${parsed.search}`;
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

export function getWorkoutPreviewSource(workout: {
  thumbnail_url?: string | null;
  program_cover?: string | null;
  video_url?: string | null;
}): { type: 'image'; uri: string } | { type: 'video'; uri: string } | null {
  const thumbnail = resolveMediaUrl(workout.thumbnail_url || workout.program_cover);
  if (thumbnail) return { type: 'image', uri: thumbnail };

  const video = resolveMediaUrl(workout.video_url);
  if (video) return { type: 'video', uri: video };

  return null;
}
