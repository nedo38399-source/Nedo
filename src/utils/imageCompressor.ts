/**
 * Client-side image compression to optimize bandwidth and fit safely inside
 * Firestore document limits without requiring paid storage buckets.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 1080,
  maxBytes = 140000
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selected file is not an image.');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image file.'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxWidth / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas context unavailable.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.82;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > maxBytes && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > maxBytes * 1.4) {
      // Scale down further if still large
      const smallerCanvas = document.createElement('canvas');
      smallerCanvas.width = Math.round(width * 0.65);
      smallerCanvas.height = Math.round(height * 0.65);
      const sCtx = smallerCanvas.getContext('2d');
      if (sCtx) {
        sCtx.drawImage(canvas, 0, 0, smallerCanvas.width, smallerCanvas.height);
        dataUrl = smallerCanvas.toDataURL('image/jpeg', 0.68);
      }
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function sanitizeExternalUrl(raw?: string): string {
  if (!raw) return '#';
  const trimmed = raw.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}

export function extractHashtags(text: string): string[] {
  const matches = text.match(/#([a-zA-Z0-9_\u0600-\u06FF]{2,32})/g) || [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase()))).slice(0, 15);
}

export function extractMentions(text: string): string[] {
  const matches = text.match(/@([a-zA-Z0-9_.]{2,30})/g) || [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase()))).slice(0, 15);
}

export function formatRelativeTime(ts: any, lang: 'en' | 'ar'): string {
  if (!ts) return lang === 'ar' ? 'الآن' : 'Just now';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return lang === 'ar' ? 'الآن' : 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return lang === 'ar' ? `منذ ${mins} د` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return lang === 'ar' ? `منذ ${hrs} س` : `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return lang === 'ar' ? `منذ ${days} ي` : `${days}d`;
  return date.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}
