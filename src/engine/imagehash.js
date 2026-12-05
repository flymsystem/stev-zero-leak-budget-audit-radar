// Perceptual "difference hash" for payment screenshots. Each image is shrunk
// to a 9x8 grey grid and every pixel is compared with its right neighbour,
// giving a 64-bit fingerprint. Re-saving, WhatsApp compression, brightness
// changes and small crops barely move it, so a forwarded copy still matches.

/** Box-average an RGBA buffer down to outW x outH greyscale values. */
export function downsampleGray(rgba, width, height, outW = 9, outH = 8) {
  const out = new Array(outW * outH).fill(0);
  for (let oy = 0; oy < outH; oy++) {
    const y0 = Math.floor((oy * height) / outH);
    const y1 = Math.max(y0 + 1, Math.floor(((oy + 1) * height) / outH));
    for (let ox = 0; ox < outW; ox++) {
      const x0 = Math.floor((ox * width) / outW);
      const x1 = Math.max(x0 + 1, Math.floor(((ox + 1) * width) / outW));
      let sum = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * width + x) * 4;
          sum += 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
        }
      }
      out[oy * outW + ox] = sum / ((y1 - y0) * (x1 - x0));
    }
  }
  return out;
}

/** 9x8 grey grid -> 16-char hex fingerprint. */
export function dHash(gray9x8) {
  let bits = 0n;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      bits = (bits << 1n) | (gray9x8[y * 9 + x] > gray9x8[y * 9 + x + 1] ? 1n : 0n);
    }
  }
  return bits.toString(16).padStart(16, '0');
}

export function hamming(hexA, hexB) {
  let x = BigInt('0x' + hexA) ^ BigInt('0x' + hexB);
  let n = 0;
  while (x) { n += Number(x & 1n); x >>= 1n; }
  return n;
}

export function similarityPct(hexA, hexB) {
  return Math.round(((64 - hamming(hexA, hexB)) / 64) * 100);
}

/** Browser only: fingerprint an uploaded File or an image URL. */
export async function hashImage(source) {
  const url = typeof source === 'string' ? source : URL.createObjectURL(source);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image'));
      el.src = url;
    });
    const w = 144, h = 128; // fixed working size so every image is sampled the same way
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    return dHash(downsampleGray(ctx.getImageData(0, 0, w, h).data, w, h));
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url);
  }
}
