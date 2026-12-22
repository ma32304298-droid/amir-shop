/**
 * Client-side OCR for payment-proof screenshots.
 *
 * Privacy: the image NEVER leaves the customer's device. Tesseract.js
 * (Apache-2.0) runs in a Web Worker in the browser. Library, WASM core
 * is self-hosted under /ocr and ara/fra/eng language data in the store's
 * own Supabase Storage bucket ocr-assets (vendored
 * tesseract.js 6.0.1 + tesseract.js-core 6.0.0 + tessdata_fast) and
 * loaded lazily only when a proof is uploaded, so the store bundle stays
 * light and no third-party CDN is involved. If loading fails the
 * customer can still fill the fields manually — checkout never blocks
 * on OCR. See docs/payment-proof-ocr-research.md.
 */
import { parseProofText, type BankKey } from '@/lib/payment-audit';

const OCR_BASE = `${import.meta.env.BASE_URL}ocr`;
const TESSERACT_ESM = `${OCR_BASE}/tesseract.esm.min.js`;
const WORKER_PATH = `${OCR_BASE}/worker.min.js`;
const CORE_PATH = OCR_BASE;
const LANG_PATH = 'https://tzgahaybykspmmieaxpa.supabase.co/storage/v1/object/public/ocr-assets/lang';

export type ProofOcrResult = {
  bank: BankKey;
  amount: number | null;
  reference: string | null;
  /** ISO yyyy-mm-dd */
  date: string | null;
  /** Mean word confidence 0–100. */
  confidence: number;
  rawText: string;
};

type TesseractWorker = {
  recognize: (image: Blob) => Promise<{ data: { text: string; confidence: number } }>;
  terminate: () => Promise<unknown>;
};

let workerPromise: Promise<TesseractWorker> | null = null;

async function getWorker(onProgress?: (percent: number) => void): Promise<TesseractWorker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      // @vite-ignore — self-hosted module, loaded only on proof upload.
      type CreateWorker = (
        langs: string[],
        oem: number,
        options: Record<string, unknown>,
      ) => Promise<TesseractWorker>;
      const mod = await import(/* @vite-ignore */ TESSERACT_ESM) as {
        createWorker?: CreateWorker;
        default?: { createWorker: CreateWorker };
      };
      const createWorker = mod.createWorker ?? mod.default?.createWorker;
      if (!createWorker) throw new Error('OCR module unavailable');
      return createWorker(['ara', 'fra', 'eng'], 1, {
        workerPath: WORKER_PATH,
        corePath: CORE_PATH,
        langPath: LANG_PATH,
        logger: (message: { status?: string; progress?: number }) => {
          if (message.status === 'recognizing text' && typeof message.progress === 'number') {
            onProgress?.(Math.round(message.progress * 100));
          }
        },
      });
    })();
    workerPromise.catch(() => { workerPromise = null; });
  }
  return workerPromise;
}

/**
 * Upscale + grayscale + contrast stretch. Bank screenshots are small and
 * low-contrast; Tesseract accuracy on Arabic/French digits improves a lot
 * with a ≥1600px-wide binarized-ish image.
 */
async function preprocessProofImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(3, Math.max(1, 1600 / bitmap.width));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) { bitmap.close(); return file; }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    // Soft contrast stretch around mid-gray; keep anti-aliasing.
    const stretched = Math.max(0, Math.min(255, (gray - 128) * 1.35 + 128));
    data[i] = data[i + 1] = data[i + 2] = stretched;
  }
  ctx.putImageData(image, 0, 0);
  return new Promise(resolve => canvas.toBlob(blob => resolve(blob ?? file), 'image/png'));
}

export async function extractProofData(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<ProofOcrResult> {
  const [worker, prepared] = await Promise.all([getWorker(onProgress), preprocessProofImage(file)]);
  const { data } = await worker.recognize(prepared);
  const parsed = parseProofText(data.text ?? '');
  return {
    ...parsed,
    confidence: Math.round(data.confidence ?? 0),
    rawText: data.text ?? '',
  };
}
