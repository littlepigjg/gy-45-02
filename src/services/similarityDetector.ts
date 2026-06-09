import type { IconItem, IconFeatures, SimilarityAlgorithm, SimilarityPair, SimilarityMatrixData } from '../types';

function createCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('无法创建Canvas上下文');
  return { canvas, ctx };
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

function getImagePixels(img: HTMLImageElement, targetW: number, targetH: number): ImageData {
  const { ctx } = createCanvas(targetW, targetH);
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return ctx.getImageData(0, 0, targetW, targetH);
}

function toGrayscale(data: ImageData): number[] {
  const gray: number[] = [];
  for (let i = 0; i < data.data.length; i += 4) {
    const r = data.data[i];
    const g = data.data[i + 1];
    const b = data.data[i + 2];
    gray.push(Math.round(0.299 * r + 0.587 * g + 0.114 * b));
  }
  return gray;
}

function computePHash(grayPixels: number[], size: number = 32): string {
  const smallSize = 8;
  const dctSize = size;

  const dct = new Float64Array(dctSize * dctSize);
  for (let y = 0; y < dctSize; y++) {
    for (let x = 0; x < dctSize; x++) {
      let sum = 0;
      for (let yy = 0; yy < dctSize; yy++) {
        for (let xx = 0; xx < dctSize; xx++) {
          sum += grayPixels[yy * dctSize + xx] *
            Math.cos(((2 * xx + 1) * x * Math.PI) / (2 * dctSize)) *
            Math.cos(((2 * yy + 1) * y * Math.PI) / (2 * dctSize));
        }
      }
      const cu = x === 0 ? 1 / Math.SQRT2 : 1;
      const cv = y === 0 ? 1 / Math.SQRT2 : 1;
      dct[y * dctSize + x] = sum * cu * cv * 0.25;
    }
  }

  const dctLow: number[] = [];
  for (let y = 0; y < smallSize; y++) {
    for (let x = 0; x < smallSize; x++) {
      dctLow.push(dct[y * dctSize + x]);
    }
  }

  let sum = 0;
  for (let i = 1; i < dctLow.length; i++) {
    sum += dctLow[i];
  }
  const avg = sum / (dctLow.length - 1);

  let hash = '';
  for (let i = 0; i < dctLow.length; i++) {
    hash += dctLow[i] >= avg ? '1' : '0';
  }
  return hash;
}

function computeHistogram(img: HTMLImageElement, bins: number = 16): number[] {
  const { ctx } = createCanvas(64, 64);
  ctx.drawImage(img, 0, 0, 64, 64);
  const data = ctx.getImageData(0, 0, 64, 64).data;

  const histogram = new Array(bins * bins * bins).fill(0);
  const binStep = 256 / bins;

  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha < 128) continue;
    const r = Math.min(Math.floor(data[i] / binStep), bins - 1);
    const g = Math.min(Math.floor(data[i + 1] / binStep), bins - 1);
    const b = Math.min(Math.floor(data[i + 2] / binStep), bins - 1);
    histogram[r * bins * bins + g * bins + b]++;
  }

  let total = 0;
  for (let i = 0; i < histogram.length; i++) total += histogram[i];
  if (total > 0) {
    for (let i = 0; i < histogram.length; i++) histogram[i] /= total;
  }
  return histogram;
}

function hammingDistance(hash1: string, hash2: string): number {
  let dist = 0;
  for (let i = 0; i < hash1.length && i < hash2.length; i++) {
    if (hash1[i] !== hash2[i]) dist++;
  }
  return dist;
}

function phashSimilarity(hash1: string, hash2: string): number {
  const dist = hammingDistance(hash1, hash2);
  return 1 - dist / 64;
}

function histogramSimilarity(h1: number[], h2: number[]): number {
  let bc = 0;
  for (let i = 0; i < h1.length && i < h2.length; i++) {
    bc += Math.sqrt(h1[i] * h2[i]);
  }
  return Math.max(0, Math.min(1, bc));
}

function ssimSimilarity(gray1: number[], gray2: number[], size: number = 32): number {
  const C1 = (0.01 * 255) ** 2;
  const C2 = (0.03 * 255) ** 2;
  const n = size * size;

  let mean1 = 0, mean2 = 0;
  for (let i = 0; i < n; i++) {
    mean1 += gray1[i];
    mean2 += gray2[i];
  }
  mean1 /= n;
  mean2 /= n;

  let var1 = 0, var2 = 0, cov = 0;
  for (let i = 0; i < n; i++) {
    const d1 = gray1[i] - mean1;
    const d2 = gray2[i] - mean2;
    var1 += d1 * d1;
    var2 += d2 * d2;
    cov += d1 * d2;
  }
  var1 /= n;
  var2 /= n;
  cov /= n;

  const numerator = (2 * mean1 * mean2 + C1) * (2 * cov + C2);
  const denominator = (mean1 ** 2 + mean2 ** 2 + C1) * (var1 + var2 + C2);

  return denominator === 0 ? 0 : Math.max(0, Math.min(1, numerator / denominator));
}

export async function extractFeatures(item: IconItem): Promise<IconFeatures> {
  const img = await loadImage(item.dataUrl);
  const size = 32;
  const pixels = getImagePixels(img, size, size);
  const gray = toGrayscale(pixels);
  const phash = computePHash(gray, size);
  const histogram = computeHistogram(img);

  return {
    iconId: item.id,
    name: item.name,
    width: item.width,
    height: item.height,
    phash,
    histogram,
    grayPixels: gray,
    dataUrl: item.dataUrl,
  };
}

export function computeSimilarity(
  a: IconFeatures,
  b: IconFeatures,
  algorithm: SimilarityAlgorithm
): number {
  switch (algorithm) {
    case 'phash':
      return phashSimilarity(a.phash, b.phash);
    case 'histogram':
      return histogramSimilarity(a.histogram, b.histogram);
    case 'ssim':
      return ssimSimilarity(a.grayPixels, b.grayPixels);
    case 'combined': {
      const s1 = phashSimilarity(a.phash, b.phash) * 0.4;
      const s2 = histogramSimilarity(a.histogram, b.histogram) * 0.3;
      const s3 = ssimSimilarity(a.grayPixels, b.grayPixels) * 0.3;
      return s1 + s2 + s3;
    }
    default:
      return 0;
  }
}

export function computeSimilarityMatrix(
  features: IconFeatures[],
  algorithm: SimilarityAlgorithm,
  onProgress?: (current: number, total: number) => void
): SimilarityMatrixData {
  const n = features.length;
  const matrix: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  const total = (n * (n - 1)) / 2;
  let done = 0;

  for (let i = 0; i < n; i++) {
    matrix[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      const sim = computeSimilarity(features[i], features[j], algorithm);
      matrix[i][j] = sim;
      matrix[j][i] = sim;
      done++;
      if (onProgress && done % 10 === 0) {
        onProgress(done, total);
      }
    }
  }

  if (onProgress) onProgress(total, total);

  return { icons: features, matrix, algorithm };
}

export function getSimilarPairs(
  matrixData: SimilarityMatrixData,
  threshold: number
): SimilarityPair[] {
  const pairs: SimilarityPair[] = [];
  const { icons, matrix, algorithm } = matrixData;
  for (let i = 0; i < icons.length; i++) {
    for (let j = i + 1; j < icons.length; j++) {
      if (matrix[i][j] >= threshold) {
        pairs.push({
          iconAId: icons[i].iconId,
          iconBId: icons[j].iconId,
          similarity: matrix[i][j],
          algorithm,
        });
      }
    }
  }
  return pairs.sort((a, b) => b.similarity - a.similarity);
}

export function getSimilarityColor(similarity: number): string {
  if (similarity >= 0.9) return '#f43f5e';
  if (similarity >= 0.75) return '#f59e0b';
  if (similarity >= 0.6) return '#22d3ee';
  if (similarity >= 0.4) return '#0891b2';
  return '#3b3875';
}

export function getAlgorithmLabel(algo: SimilarityAlgorithm): string {
  const map: Record<SimilarityAlgorithm, string> = {
    phash: '感知哈希 (pHash)',
    histogram: '颜色直方图',
    ssim: '结构相似性 (SSIM)',
    combined: '综合算法',
  };
  return map[algo];
}
