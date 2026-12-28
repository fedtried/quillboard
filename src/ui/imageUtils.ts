/** Read an image file/blob as a data URL, shrinking it so IndexedDB and backups stay small.
 *  GIF and SVG are kept as they are. Everything else is scaled to `maxDim` and re-encoded as JPEG/WebP. */
export async function fileToDataUrl(file: Blob, maxDim = 1600, quality = 0.86): Promise<string> {
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return readRaw(file);
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return readRaw(file);
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    // Keep transparency for PNGs by using WebP; otherwise JPEG.
    const type = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    return canvas.toDataURL(type, quality);
  } catch {
    return readRaw(file);
  }
}

function readRaw(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error ?? new Error('Could not read the image'));
    r.readAsDataURL(file);
  });
}

/** Image files found in a paste or drop event, in order. */
export function imagesFromTransfer(dt: DataTransfer | null): File[] {
  if (!dt) return [];
  const out: File[] = [];
  for (const f of Array.from(dt.files ?? [])) if (f.type.startsWith('image/')) out.push(f);
  if (out.length === 0) for (const it of Array.from(dt.items ?? [])) if (it.kind === 'file' && it.type.startsWith('image/')) { const f = it.getAsFile(); if (f) out.push(f); }
  return out;
}

/** Natural size of an image data URL. */
export function imageSize(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
    img.onerror = () => resolve({ w: 1, h: 1 });
    img.src = src;
  });
}
