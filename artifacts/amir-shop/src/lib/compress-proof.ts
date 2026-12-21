/**
 * Client-side payment-proof compression (Antigravity idea 3).
 * Mid-range Android screenshots/photos are 3–8 MB; uploading them raw
 * over mobile data fails often. We downscale to at most 1600px on the
 * long edge at JPEG quality 0.85 — receipt text stays legible — and
 * only when the file is large. Any failure falls back to the original.
 */
export function scaledDimensions(width: number, height: number, maxEdge = 1600) {
  const long = Math.max(width, height);
  if (long <= maxEdge) return { width, height };
  const ratio = maxEdge / long;
  return { width: Math.round(width * ratio), height: Math.round(height * ratio) };
}

export async function compressProofImage(file: File): Promise<File> {
  if (file.size <= 800 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = scaledDimensions(bitmap.width, bitmap.height);
    if (width === bitmap.width && height === bitmap.height && file.size <= 2 * 1024 * 1024) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) { bitmap.close(); return file; }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.85),
    );
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
  } catch {
    return file;
  }
}
