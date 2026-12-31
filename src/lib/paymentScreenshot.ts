export const ALLOWED_RECEIPT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type ReceiptMimeType = (typeof ALLOWED_RECEIPT_MIME_TYPES)[number];

export const MAX_ORIGINAL_FILE_BYTES = 8 * 1024 * 1024; // 8 MB input cap
export const MAX_COMPRESSED_BYTES = 340_000; // safely below 450,000 rule limit
export const MAX_DATA_URL_LENGTH = 580_000; // safely below 600,000 rule limit

const SAFE_RECEIPT_DATA_URL_REGEX = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;

export interface PreparedPaymentScreenshot {
  mimeType: ReceiptMimeType;
  imageData: string;
  fileName: string;
  sizeBytes: number;
}

export function isSafeReceiptDataUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 40 &&
    value.length <= 600_000 &&
    SAFE_RECEIPT_DATA_URL_REGEX.test(value)
  );
}

export function sanitizeReceiptFileName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? 'payment-receipt.jpg';
  const cleaned = base.replace(/[^a-zA-Z0-9._\-\s]/g, '').trim();
  return (cleaned || 'payment-receipt.jpg').slice(0, 120);
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const b64 = dataUrl.slice(commaIdx + 1);
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(1, Math.floor((b64.length * 3) / 4) - padding);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image file.'));
    img.src = src;
  });
}

/**
 * Validates and re-encodes an uploaded payment screenshot on a clean canvas.
 * Re-encoding guarantees a safe JPEG payload, strips metadata, and keeps
 * screenshots readable yet compact enough for Firestore storage.
 */
export async function preparePaymentScreenshot(file: File): Promise<PreparedPaymentScreenshot> {
  if (!ALLOWED_RECEIPT_MIME_TYPES.includes(file.type as ReceiptMimeType)) {
    throw new Error('Please upload a JPG, PNG, or WebP screenshot image.');
  }
  if (file.size === 0) {
    throw new Error('The selected file is empty.');
  }
  if (file.size > MAX_ORIGINAL_FILE_BYTES) {
    throw new Error('Image is too large. Please choose a screenshot under 8 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (!origW || !origH) {
      throw new Error('Invalid image dimensions.');
    }

    const attempts: Array<{ maxDim: number; quality: number }> = [
      { maxDim: 1200, quality: 0.78 },
      { maxDim: 1024, quality: 0.72 },
      { maxDim: 900, quality: 0.64 },
      { maxDim: 760, quality: 0.56 },
      { maxDim: 640, quality: 0.48 },
    ];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser could not process this image.');
    }

    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.maxDim / Math.max(origW, origH));
      const targetW = Math.max(1, Math.round(origW * scale));
      const targetH = Math.max(1, Math.round(origH * scale));
      canvas.width = targetW;
      canvas.height = targetH;

      // White background prevents transparent PNGs from turning black in JPEG
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
      const sizeBytes = estimateDataUrlBytes(dataUrl);
      if (
        sizeBytes <= MAX_COMPRESSED_BYTES &&
        dataUrl.length <= MAX_DATA_URL_LENGTH &&
        isSafeReceiptDataUrl(dataUrl)
      ) {
        return {
          mimeType: 'image/jpeg',
          imageData: dataUrl,
          fileName: sanitizeReceiptFileName(file.name.replace(/\.[^.]+$/, '') + '.jpg'),
          sizeBytes,
        };
      }
    }

    throw new Error('Screenshot could not be compressed small enough. Try cropping the receipt first.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
