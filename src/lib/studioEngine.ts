import JSZip from "jszip";
import {
  AspectRatioId,
  BackdropId,
  BackdropPresetMeta,
  CutoutRecipe,
  ExportFormat,
  StudioAnalysis,
  StudioPhotoItem,
} from "../types/studio";

export const BACKDROP_PRESETS: BackdropPresetMeta[] = [
  {
    id: "transparent",
    label: "Transparent",
    swatchStyle: "checkerboard",
  },
  {
    id: "pure-white",
    label: "Pure White",
    swatchStyle: "#ffffff",
  },
  {
    id: "studio-gray",
    label: "Studio Gray",
    swatchStyle: "radial-gradient(circle at 50% 35%, #f1f5f9 0%, #cbd5e1 100%)",
  },
  {
    id: "warm-stone",
    label: "Warm Stone",
    swatchStyle: "radial-gradient(circle at 50% 35%, #f6f3ec 0%, #dfd7c8 100%)",
  },
  {
    id: "sage-mist",
    label: "Sage Mist",
    swatchStyle: "radial-gradient(circle at 50% 35%, #eff3ef 0%, #cfd9cf 100%)",
  },
  {
    id: "terracotta-clay",
    label: "Soft Clay",
    swatchStyle: "radial-gradient(circle at 50% 35%, #f3e8e1 0%, #dfc6b7 100%)",
  },
  {
    id: "editorial-dark",
    label: "Obsidian",
    swatchStyle: "radial-gradient(circle at 50% 32%, #282f3b 0%, #0f131a 100%)",
    isDark: true,
  },
  {
    id: "gold-silk",
    label: "Gold Silk",
    imageUrl: "/assets/aistudio/image_ccc643fd.png",
    swatchStyle: "url('/assets/aistudio/image_ccc643fd.png') center / cover no-repeat",
  },
];

export const GOLD_SILK_BACKDROP_URL = "/assets/aistudio/image_ccc643fd.png";

const backdropImageCache = new Map<string, HTMLImageElement>();

export function getCachedBackdropImage(url?: string): HTMLImageElement | null {
  if (!url) return null;
  const img = backdropImageCache.get(url);
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

export async function ensureBackdropImageLoaded(url: string): Promise<HTMLImageElement> {
  const existing = getCachedBackdropImage(url);
  if (existing) return existing;
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to load backdrop image."));
    img.src = url;
  });
  backdropImageCache.set(url, img);
  return img;
}

export const DEFAULT_RECIPE: CutoutRecipe = {
  sensitivity: 32,
  edgeStrength: 55,
  edgeShift: 0,
  feather: 1.5,
  defringe: 65,
  backdrop: "transparent",
  customColor: "#eef2f6",
  aspectRatio: "1:1",
  autoCenter: true,
  padding: 12,
  shadowStyle: "contact",
  shadowOpacity: 28,
  exposure: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
};

interface LabColor {
  l: number;
  a: number;
  b: number;
}

/** Fast sRGB -> CIE Lab conversion for perceptual color distance */
function rgbToLab(r: number, g: number, b: number): LabColor {
  let sr = r / 255;
  let sg = g / 255;
  let sb = b / 255;

  sr = sr > 0.04045 ? Math.pow((sr + 0.055) / 1.055, 2.4) : sr / 12.92;
  sg = sg > 0.04045 ? Math.pow((sg + 0.055) / 1.055, 2.4) : sg / 12.92;
  sb = sb > 0.04045 ? Math.pow((sb + 0.055) / 1.055, 2.4) : sb / 12.92;

  const x = (sr * 0.4124564 + sg * 0.3575761 + sb * 0.1804375) / 0.95047;
  const y = sr * 0.2126729 + sg * 0.7151522 + sb * 0.072175;
  const z = (sr * 0.0193339 + sg * 0.119192 + sb * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

function deltaE(c1: LabColor, c2: LabColor): number {
  const dl = c1.l - c2.l;
  const da = c1.a - c2.a;
  const db = c1.b - c2.b;
  return Math.sqrt(dl * dl + da * da + db * db);
}

/** Compute Sobel gradient magnitude (0..255) on luminance */
function computeEdgeMap(data: Uint8ClampedArray, w: number, h: number): Uint8Array {
  const luma = new Float32Array(w * h);
  for (let i = 0, p = 0; i < luma.length; i++, p += 4) {
    luma[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }
  const edge = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      const gx =
        -luma[idx - w - 1] +
        luma[idx - w + 1] -
        2 * luma[idx - 1] +
        2 * luma[idx + 1] -
        luma[idx + w - 1] +
        luma[idx + w + 1];
      const gy =
        -luma[idx - w - 1] -
        2 * luma[idx - w] -
        luma[idx - w + 1] +
        luma[idx + w - 1] +
        2 * luma[idx + w] +
        luma[idx + w + 1];
      const mag = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 0.35);
      edge[idx] = mag;
    }
  }
  return edge;
}

/** Load an image URL into a working-resolution ImageData buffer */
export async function loadWorkingImageData(
  url: string,
  maxWorkingSide = 1024
): Promise<{
  imageData: ImageData;
  naturalWidth: number;
  naturalHeight: number;
  workWidth: number;
  workHeight: number;
}> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to decode image file."));
    img.src = url;
  });

  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;
  const scale = Math.min(1, maxWorkingSide / Math.max(naturalWidth, naturalHeight));
  const workWidth = Math.max(1, Math.round(naturalWidth * scale));
  const workHeight = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = workWidth;
  canvas.height = workHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D context unavailable.");
  ctx.drawImage(img, 0, 0, workWidth, workHeight);
  const imageData = ctx.getImageData(0, 0, workWidth, workHeight);

  return { imageData, naturalWidth, naturalHeight, workWidth, workHeight };
}

/**
 * Edge-aware perceptual Lab segmentation engine.
 * Combines border + optional AI background/foreground seeds with a Sobel edge barrier
 * and connected region flood-fill for clean studio cutouts.
 */
export function computeAutoMask(
  source: ImageData,
  recipe: CutoutRecipe,
  analysis?: StudioAnalysis
): Uint8ClampedArray {
  const { width: w, height: h, data } = source;
  const total = w * h;
  const mask = new Uint8ClampedArray(total);
  mask.fill(255);

  const edgeMap = computeEdgeMap(data, w, h);

  // Build Lab cache for fast neighbor comparison
  const labL = new Float32Array(total);
  const labA = new Float32Array(total);
  const labB = new Float32Array(total);
  for (let i = 0, p = 0; i < total; i++, p += 4) {
    const lab = rgbToLab(data[p], data[p + 1], data[p + 2]);
    labL[i] = lab.l;
    labA[i] = lab.a;
    labB[i] = lab.b;
  }

  const getPixelLab = (idx: number): LabColor => ({
    l: labL[idx],
    a: labA[idx],
    b: labB[idx],
  });

  // Collect representative background Lab samples around all 4 borders
  const bgSamples: LabColor[] = [];
  const addBgSampleIfDistinct = (idx: number) => {
    const c = getPixelLab(idx);
    for (let i = 0; i < bgSamples.length; i++) {
      if (deltaE(c, bgSamples[i]) < 4.5) return;
    }
    if (bgSamples.length < 48) bgSamples.push(c);
  };

  const stepX = Math.max(2, Math.floor(w / 40));
  const stepY = Math.max(2, Math.floor(h / 40));
  for (let x = 0; x < w; x += stepX) {
    addBgSampleIfDistinct(x);
    addBgSampleIfDistinct((h - 1) * w + x);
  }
  for (let y = 0; y < h; y += stepY) {
    addBgSampleIfDistinct(y * w);
    addBgSampleIfDistinct(y * w + (w - 1));
  }

  // Add AI-identified background seeds if available
  const seedQueue: number[] = [];
  const visited = new Uint8Array(total);

  const pushSeed = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(w - 1, Math.round(x)));
    const cy = Math.max(0, Math.min(h - 1, Math.round(y)));
    const idx = cy * w + cx;
    if (!visited[idx]) {
      visited[idx] = 1;
      seedQueue.push(idx);
    }
  };

  // Seed outer 1px perimeter
  for (let x = 0; x < w; x++) {
    pushSeed(x, 0);
    pushSeed(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    pushSeed(0, y);
    pushSeed(w - 1, y);
  }

  const fgSamples: LabColor[] = [];
  let boxMinX = 0;
  let boxMaxX = w;
  let boxMinY = 0;
  let boxMaxY = h;

  if (analysis) {
    boxMinX = Math.max(0, Math.floor((analysis.subjectBox.xmin / 1000) * w));
    boxMaxX = Math.min(w - 1, Math.ceil((analysis.subjectBox.xmax / 1000) * w));
    boxMinY = Math.max(0, Math.floor((analysis.subjectBox.ymin / 1000) * h));
    boxMaxY = Math.min(h - 1, Math.ceil((analysis.subjectBox.ymax / 1000) * h));

    for (const pt of analysis.backgroundSeeds) {
      const sx = Math.max(0, Math.min(w - 1, Math.round((pt.x / 1000) * w)));
      const sy = Math.max(0, Math.min(h - 1, Math.round((pt.y / 1000) * h)));
      const idx = sy * w + sx;
      addBgSampleIfDistinct(idx);
      pushSeed(sx, sy);
    }

    for (const pt of analysis.foregroundSeeds) {
      const sx = Math.max(0, Math.min(w - 1, Math.round((pt.x / 1000) * w)));
      const sy = Math.max(0, Math.min(h - 1, Math.round((pt.y / 1000) * h)));
      fgSamples.push(getPixelLab(sy * w + sx));
    }
  }

  const minBgDist = (idx: number): number => {
    const cl = labL[idx];
    const ca = labA[idx];
    const cb = labB[idx];
    let best = 999;
    for (let i = 0; i < bgSamples.length; i++) {
      const s = bgSamples[i];
      const dl = cl - s.l;
      const da = ca - s.a;
      const db = cb - s.b;
      const d = Math.sqrt(dl * dl + da * da + db * db);
      if (d < best) best = d;
    }
    return best;
  };

  const minFgDist = (idx: number): number => {
    if (fgSamples.length === 0) return 999;
    const cl = labL[idx];
    const ca = labA[idx];
    const cb = labB[idx];
    let best = 999;
    for (let i = 0; i < fgSamples.length; i++) {
      const s = fgSamples[i];
      const dl = cl - s.l;
      const da = ca - s.a;
      const db = cb - s.b;
      const d = Math.sqrt(dl * dl + da * da + db * db);
      if (d < best) best = d;
    }
    return best;
  };

  // Threshold calibrated for CIE Lab deltaE
  const threshold = recipe.sensitivity * 0.72 + 4;
  const edgeWeight = (recipe.edgeStrength / 100) * 0.65;

  // Mark seed pixels background immediately if they look like background
  for (let i = 0; i < seedQueue.length; i++) {
    const idx = seedQueue[i];
    if (minBgDist(idx) <= threshold * 1.15) {
      mask[idx] = 0;
    }
  }

  // BFS region growing with edge barrier and local step continuity
  let head = 0;
  const dx = [-1, 1, 0, 0];
  const dy = [0, 0, -1, 1];

  while (head < seedQueue.length) {
    const curr = seedQueue[head++];
    if (mask[curr] > 180) continue; // didn't clear as background

    const cx = curr % w;
    const cy = (curr - cx) / w;
    const cl = labL[curr];
    const ca = labA[curr];
    const cb = labB[curr];

    for (let d = 0; d < 4; d++) {
      const nx = cx + dx[d];
      const ny = cy + dy[d];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const nIdx = ny * w + nx;
      if (visited[nIdx]) continue;
      visited[nIdx] = 1;

      const dBg = minBgDist(nIdx);
      const dl = cl - labL[nIdx];
      const da = ca - labA[nIdx];
      const db = cb - labB[nIdx];
      const dStep = Math.sqrt(dl * dl + da * da + db * db);
      const edgePenalty = edgeMap[nIdx] * edgeWeight;

      // Protect interior pixels inside AI subject box that match foreground colors
      let fgProtect = 0;
      if (
        analysis &&
        nx >= boxMinX &&
        nx <= boxMaxX &&
        ny >= boxMinY &&
        ny <= boxMaxY &&
        fgSamples.length > 0
      ) {
        const dFg = minFgDist(nIdx);
        if (dFg < dBg * 0.78) {
          fgProtect = 26;
        }
      }

      const cost = dBg * 0.75 + dStep * 0.55 + edgePenalty + fgProtect;

      if (cost <= threshold) {
        // Smooth transition near boundary threshold
        const ratio = cost / threshold;
        if (ratio > 0.82) {
          const soft = Math.round(((ratio - 0.82) / 0.18) * 165);
          mask[nIdx] = Math.min(255, Math.max(0, soft));
        } else {
          mask[nIdx] = 0;
        }
        seedQueue.push(nIdx);
      }
    }
  }

  return mask;
}

/** Magic Wand: flood-erase or flood-restore a connected region from click point */
export function applyMagicWand(
  source: ImageData,
  currentMask: Uint8ClampedArray,
  clickX: number,
  clickY: number,
  tolerance: number,
  mode: "erase" | "restore"
): Uint8ClampedArray {
  const { width: w, height: h, data } = source;
  const x0 = Math.max(0, Math.min(w - 1, Math.round(clickX)));
  const y0 = Math.max(0, Math.min(h - 1, Math.round(clickY)));
  const startIdx = y0 * w + x0;

  const seedLab = rgbToLab(data[startIdx * 4], data[startIdx * 4 + 1], data[startIdx * 4 + 2]);
  const edgeMap = computeEdgeMap(data, w, h);

  const nextMask = new Uint8ClampedArray(currentMask);
  const visited = new Uint8Array(w * h);
  const queue = [startIdx];
  visited[startIdx] = 1;
  nextMask[startIdx] = mode === "erase" ? 0 : 255;

  const thresh = Math.max(8, tolerance * 0.7);
  let head = 0;
  const dx = [-1, 1, 0, 0];
  const dy = [0, 0, -1, 1];

  while (head < queue.length) {
    const curr = queue[head++];
    const cx = curr % w;
    const cy = (curr - cx) / w;

    for (let d = 0; d < 4; d++) {
      const nx = cx + dx[d];
      const ny = cy + dy[d];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const nIdx = ny * w + nx;
      if (visited[nIdx]) continue;
      visited[nIdx] = 1;

      const p = nIdx * 4;
      const nLab = rgbToLab(data[p], data[p + 1], data[p + 2]);
      const dist = deltaE(seedLab, nLab) + edgeMap[nIdx] * 0.3;

      if (dist <= thresh) {
        nextMask[nIdx] = mode === "erase" ? 0 : 255;
        queue.push(nIdx);
      }
    }
  }

  return nextMask;
}

/** Paint circular brush stroke onto alpha mask */
export function paintBrushStroke(
  mask: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number,
  radius: number,
  mode: "erase" | "restore"
): void {
  const minX = Math.max(0, Math.floor(x - radius));
  const maxX = Math.min(w - 1, Math.ceil(x + radius));
  const minY = Math.max(0, Math.floor(y - radius));
  const maxY = Math.min(h - 1, Math.ceil(y + radius));
  const rSq = radius * radius;
  const targetVal = mode === "erase" ? 0 : 255;

  for (let py = minY; py <= maxY; py++) {
    const dy = py - y;
    for (let px = minX; px <= maxX; px++) {
      const dx = px - x;
      const dSq = dx * dx + dy * dy;
      if (dSq > rSq) continue;
      const distRatio = Math.sqrt(dSq) / Math.max(1, radius);
      const strength = distRatio < 0.65 ? 1 : Math.max(0, 1 - (distRatio - 0.65) / 0.35);
      const idx = py * w + px;
      mask[idx] = Math.round(mask[idx] * (1 - strength) + targetVal * strength);
    }
  }
}

/** Apply morphological choke/expand and separable feather blur to alpha mask */
function refineMask(
  baseMask: Uint8ClampedArray,
  w: number,
  h: number,
  edgeShift: number,
  feather: number
): Uint8ClampedArray {
  let current = new Uint8ClampedArray(baseMask);

  // Choke (<0 = erode) or Expand (>0 = dilate)
  const passes = Math.min(4, Math.abs(Math.round(edgeShift)));
  if (passes > 0) {
    const erode = edgeShift < 0;
    for (let p = 0; p < passes; p++) {
      const next = new Uint8ClampedArray(current.length);
      for (let y = 0; y < h; y++) {
        const y0 = Math.max(0, y - 1);
        const y1 = Math.min(h - 1, y + 1);
        for (let x = 0; x < w; x++) {
          const x0 = Math.max(0, x - 1);
          const x1 = Math.min(w - 1, x + 1);
          let val = erode ? 255 : 0;
          for (let ny = y0; ny <= y1; ny++) {
            const row = ny * w;
            for (let nx = x0; nx <= x1; nx++) {
              const v = current[row + nx];
              if (erode ? v < val : v > val) val = v;
            }
          }
          next[y * w + x] = val;
        }
      }
      current = next;
    }
  }

  // Fast separable box blur for natural edge feathering
  const r = Math.min(8, Math.max(0, Math.round(feather)));
  if (r > 0) {
    const horiz = new Uint8ClampedArray(current.length);
    const inv = 1 / (r * 2 + 1);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = 0;
      for (let k = -r; k <= r; k++) {
        sum += current[row + Math.max(0, Math.min(w - 1, k))];
      }
      for (let x = 0; x < w; x++) {
        horiz[row + x] = Math.round(sum * inv);
        const removeIdx = Math.max(0, x - r);
        const addIdx = Math.min(w - 1, x + r + 1);
        sum += current[row + addIdx] - current[row + removeIdx];
      }
    }

    const vert = new Uint8ClampedArray(current.length);
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let k = -r; k <= r; k++) {
        sum += horiz[Math.max(0, Math.min(h - 1, k)) * w + x];
      }
      for (let y = 0; y < h; y++) {
        vert[y * w + x] = Math.round(sum * inv);
        const removeY = Math.max(0, y - r);
        const addY = Math.min(h - 1, y + r + 1);
        sum += horiz[addY * w + x] - horiz[removeY * w + x];
      }
    }
    current = vert;
  }

  return current;
}

/** Build foreground cutout offscreen canvas with color adjustments & de-fringe */
function buildForegroundCanvas(
  source: ImageData,
  refinedAlpha: Uint8ClampedArray,
  recipe: CutoutRecipe
): { canvas: HTMLCanvasElement; bounds: { minX: number; minY: number; maxX: number; maxY: number } | null } {
  const { width: w, height: h, data } = source;
  const out = new ImageData(w, h);
  const dst = out.data;

  // Estimate average border background color for spill decontamination
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let bgCount = 0;
  for (let x = 0; x < w; x += 4) {
    bgR += data[x * 4];
    bgG += data[x * 4 + 1];
    bgB += data[x * 4 + 2];
    bgCount++;
  }
  const avgBgR = bgCount ? bgR / bgCount : 240;
  const avgBgG = bgCount ? bgG / bgCount : 240;
  const avgBgB = bgCount ? bgB / bgCount : 240;

  const defringeFactor = recipe.defringe / 100;
  const expOffset = recipe.exposure * 1.4;
  const contrastFactor = (259 * (recipe.contrast * 1.8 + 255)) / (255 * (259 - recipe.contrast * 1.8));
  const satFactor = 1 + recipe.saturation / 100;
  const warmOffset = recipe.warmth * 0.9;

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let i = 0; i < w * h; i++) {
    const a = refinedAlpha[i];
    const p = i * 4;
    if (a <= 4) {
      dst[p + 3] = 0;
      continue;
    }

    const px = i % w;
    const py = (i - px) / w;
    if (a > 24) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }

    let r = data[p];
    let g = data[p + 1];
    let b = data[p + 2];

    // Spill decontamination on semi-transparent fringe pixels
    if (defringeFactor > 0 && a < 245) {
      const edgeMix = ((245 - a) / 245) * defringeFactor * 0.55;
      r = Math.max(0, Math.min(255, (r - avgBgR * edgeMix) / Math.max(0.35, 1 - edgeMix)));
      g = Math.max(0, Math.min(255, (g - avgBgG * edgeMix) / Math.max(0.35, 1 - edgeMix)));
      b = Math.max(0, Math.min(255, (b - avgBgB * edgeMix) / Math.max(0.35, 1 - edgeMix)));
    }

    // Exposure & Contrast
    if (recipe.exposure !== 0 || recipe.contrast !== 0) {
      r = contrastFactor * (r + expOffset - 128) + 128;
      g = contrastFactor * (g + expOffset - 128) + 128;
      b = contrastFactor * (b + expOffset - 128) + 128;
    }

    // Saturation
    if (recipe.saturation !== 0) {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      r = gray + (r - gray) * satFactor;
      g = gray + (g - gray) * satFactor;
      b = gray + (b - gray) * satFactor;
    }

    // Warmth
    if (recipe.warmth !== 0) {
      r += warmOffset;
      b -= warmOffset;
    }

    dst[p] = Math.max(0, Math.min(255, r));
    dst[p + 1] = Math.max(0, Math.min(255, g));
    dst[p + 2] = Math.max(0, Math.min(255, b));
    dst[p + 3] = a;
  }

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.putImageData(out, 0, 0);

  const bounds = maxX >= minX && maxY >= minY ? { minX, minY, maxX, maxY } : null;
  return { canvas, bounds };
}

export function resolveOutputDimensions(
  sourceW: number,
  sourceH: number,
  aspectRatio: AspectRatioId,
  maxDimension = 0
): { width: number; height: number } {
  const base = maxDimension > 0 ? maxDimension : Math.max(sourceW, sourceH);
  switch (aspectRatio) {
    case "1:1":
      return { width: base, height: base };
    case "4:5":
      return { width: Math.round(base * 0.8), height: base };
    case "3:4":
      return { width: Math.round(base * 0.75), height: base };
    case "16:9":
      return { width: base, height: Math.round((base * 9) / 16) };
    case "9:16":
      return { width: Math.round((base * 9) / 16), height: base };
    case "original":
    default: {
      if (maxDimension <= 0) return { width: sourceW, height: sourceH };
      const scale = Math.min(1, maxDimension / Math.max(sourceW, sourceH));
      return {
        width: Math.max(1, Math.round(sourceW * scale)),
        height: Math.max(1, Math.round(sourceH * scale)),
      };
    }
  }
}

function drawStudioBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  backdrop: BackdropId,
  customColor: string,
  customImageUrl?: string
) {
  if (backdrop === "transparent") {
    return;
  }
  if (backdrop === "gold-silk" || backdrop === "custom-image") {
    const targetUrl =
      backdrop === "gold-silk" ? GOLD_SILK_BACKDROP_URL : customImageUrl;
    const img = getCachedBackdropImage(targetUrl);
    if (img) {
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
      return;
    }
    ctx.fillStyle = "#faf3d7";
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (backdrop === "pure-white") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (backdrop === "custom") {
    ctx.fillStyle = customColor || "#eef2f6";
    ctx.fillRect(0, 0, w, h);
    return;
  }

  const grad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.36,
    Math.min(w, h) * 0.05,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.75
  );

  switch (backdrop) {
    case "studio-gray":
      grad.addColorStop(0, "#f8fafc");
      grad.addColorStop(0.55, "#e2e8f0");
      grad.addColorStop(1, "#cbd5e1");
      break;
    case "warm-stone":
      grad.addColorStop(0, "#faf8f3");
      grad.addColorStop(0.6, "#ebe5d8");
      grad.addColorStop(1, "#d8cfbe");
      break;
    case "sage-mist":
      grad.addColorStop(0, "#f3f6f3");
      grad.addColorStop(0.6, "#dfe7df");
      grad.addColorStop(1, "#c7d3c7");
      break;
    case "terracotta-clay":
      grad.addColorStop(0, "#f6ede8");
      grad.addColorStop(0.6, "#e8d5c9");
      grad.addColorStop(1, "#d5b9a8");
      break;
    case "editorial-dark":
      grad.addColorStop(0, "#2b3340");
      grad.addColorStop(0.55, "#171c24");
      grad.addColorStop(1, "#0b0e13");
      break;
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

/**
 * Render the complete studio composition (backdrop + shadow + centered/scaled foreground)
 * into a target canvas and return subject transform info for coordinate mapping.
 */
export function renderStudioComposition(
  targetCanvas: HTMLCanvasElement,
  source: ImageData,
  baseMask: Uint8ClampedArray,
  recipe: CutoutRecipe,
  maxDimension = 0
): {
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
} {
  const refined = refineMask(baseMask, source.width, source.height, recipe.edgeShift, recipe.feather);
  const { canvas: fgCanvas, bounds } = buildForegroundCanvas(source, refined, recipe);

  const { width: outW, height: outH } = resolveOutputDimensions(
    source.width,
    source.height,
    recipe.aspectRatio,
    maxDimension
  );

  if (targetCanvas.width !== outW) targetCanvas.width = outW;
  if (targetCanvas.height !== outH) targetCanvas.height = outH;

  const ctx = targetCanvas.getContext("2d")!;
  ctx.clearRect(0, 0, outW, outH);

  // 1. Studio Backdrop
  drawStudioBackdrop(
    ctx,
    outW,
    outH,
    recipe.backdrop,
    recipe.customColor,
    recipe.customImageUrl
  );

  // 2. Subject framing math
  const useBounds = recipe.autoCenter && bounds !== null;
  const cropX = useBounds ? bounds.minX : 0;
  const cropY = useBounds ? bounds.minY : 0;
  const cropW = useBounds ? Math.max(1, bounds.maxX - bounds.minX + 1) : source.width;
  const cropH = useBounds ? Math.max(1, bounds.maxY - bounds.minY + 1) : source.height;

  const padFrac = recipe.autoCenter ? recipe.padding / 100 : 0;
  const availW = outW * (1 - padFrac * 2);
  const availH = outH * (1 - padFrac * 2);
  const scale = Math.min(availW / cropW, availH / cropH);
  const drawW = cropW * scale;
  const drawH = cropH * scale;
  const drawX = (outW - drawW) / 2;
  const drawY = (outH - drawH) / 2;

  // 3. Studio Shadow
  const shadowAlpha = Math.max(0, Math.min(1, recipe.shadowOpacity / 100));
  if (recipe.shadowStyle !== "none" && shadowAlpha > 0 && bounds) {
    ctx.save();
    if (recipe.shadowStyle === "contact") {
      const cx = drawX + drawW / 2;
      const cy = drawY + drawH - Math.max(2, drawH * 0.015);
      const rx = drawW * 0.44;
      const ry = Math.max(6, Math.min(34, drawH * 0.06));
      ctx.translate(cx, cy);
      ctx.scale(1, ry / Math.max(1, rx));
      const eg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      eg.addColorStop(0, `rgba(15, 23, 42, ${shadowAlpha * 0.85})`);
      eg.addColorStop(0.5, `rgba(15, 23, 42, ${shadowAlpha * 0.35})`);
      eg.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (recipe.shadowStyle === "float") {
      const cx = drawX + drawW / 2;
      const cy = Math.min(outH - 8, drawY + drawH + drawH * 0.075);
      const rx = drawW * 0.4;
      const ry = Math.max(8, drawH * 0.055);
      ctx.translate(cx, cy);
      ctx.scale(1, ry / Math.max(1, rx));
      const eg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      eg.addColorStop(0, `rgba(15, 23, 42, ${shadowAlpha * 0.7})`);
      eg.addColorStop(0.6, `rgba(15, 23, 42, ${shadowAlpha * 0.22})`);
      eg.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (recipe.shadowStyle === "drop") {
      ctx.filter = `blur(${Math.max(6, Math.round(outW * 0.018))}px)`;
      ctx.globalAlpha = shadowAlpha * 0.75;
      // Draw silhouette tint via composite buffer
      const silCanvas = document.createElement("canvas");
      silCanvas.width = cropW;
      silCanvas.height = cropH;
      const sCtx = silCanvas.getContext("2d")!;
      sCtx.drawImage(fgCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
      sCtx.globalCompositeOperation = "source-in";
      sCtx.fillStyle = "#0f172a";
      sCtx.fillRect(0, 0, cropW, cropH);
      const offsetY = Math.max(6, Math.round(outH * 0.02));
      const offsetX = Math.round(outW * 0.008);
      ctx.drawImage(silCanvas, drawX + offsetX, drawY + offsetY, drawW, drawH);
      ctx.restore();
    }
  }

  // 4. Composite Foreground
  ctx.drawImage(fgCanvas, cropX, cropY, cropW, cropH, drawX, drawY, drawW, drawH);

  return { drawX, drawY, drawW, drawH, cropX, cropY, cropW, cropH };
}

/** Generate a compact preview thumbnail data URL for the queue & batch grid */
export function renderThumbDataUrl(
  source: ImageData,
  baseMask: Uint8ClampedArray,
  recipe: CutoutRecipe,
  maxSide = 280
): string {
  const canvas = document.createElement("canvas");
  renderStudioComposition(canvas, source, baseMask, recipe, maxSide);
  return canvas.toDataURL("image/png");
}

/** Render a full-resolution or target-resolution export Blob */
export async function exportStudioBlob(
  photoUrl: string,
  baseMask: Uint8ClampedArray,
  workW: number,
  workH: number,
  recipe: CutoutRecipe,
  format: "image/png" | "image/jpeg" | "image/webp",
  quality: number,
  maxDimension: number
): Promise<Blob> {
  // Load full resolution image for crisp export
  const { imageData: fullImg } = await loadWorkingImageData(
    photoUrl,
    maxDimension > 0 ? maxDimension : 4096
  );

  // Upscale working alpha mask smoothly onto full-res dimensions if needed
  let exportMask = baseMask;
  if (fullImg.width !== workW || fullImg.height !== workH) {
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = workW;
    maskCanvas.height = workH;
    const mCtx = maskCanvas.getContext("2d")!;
    const mData = mCtx.createImageData(workW, workH);
    for (let i = 0; i < baseMask.length; i++) {
      const p = i * 4;
      mData.data[p] = 255;
      mData.data[p + 1] = 255;
      mData.data[p + 2] = 255;
      mData.data[p + 3] = baseMask[i];
    }
    mCtx.putImageData(mData, 0, 0);

    const upCanvas = document.createElement("canvas");
    upCanvas.width = fullImg.width;
    upCanvas.height = fullImg.height;
    const uCtx = upCanvas.getContext("2d")!;
    uCtx.imageSmoothingEnabled = true;
    uCtx.imageSmoothingQuality = "high";
    uCtx.drawImage(maskCanvas, 0, 0, fullImg.width, fullImg.height);
    const upData = uCtx.getImageData(0, 0, fullImg.width, fullImg.height).data;
    exportMask = new Uint8ClampedArray(fullImg.width * fullImg.height);
    for (let i = 0; i < exportMask.length; i++) {
      exportMask[i] = upData[i * 4 + 3];
    }
  }

  // If JPEG is selected with transparent backdrop, composite onto pure white automatically
  const effectiveRecipe: CutoutRecipe =
    format === "image/jpeg" && recipe.backdrop === "transparent"
      ? { ...recipe, backdrop: "pure-white" }
      : recipe;

  if (effectiveRecipe.backdrop === "gold-silk") {
    await ensureBackdropImageLoaded(GOLD_SILK_BACKDROP_URL);
  } else if (effectiveRecipe.backdrop === "custom-image" && effectiveRecipe.customImageUrl) {
    await ensureBackdropImageLoaded(effectiveRecipe.customImageUrl);
  }

  const outCanvas = document.createElement("canvas");
  renderStudioComposition(outCanvas, fullImg, exportMask, effectiveRecipe, maxDimension);

  return await new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas export failed."));
      },
      format,
      quality
    );
  });
}

export function sanitizeExportFilename(raw: string): string {
  return (
    raw
      .replace(/\.[^/.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "") || "photo"
  );
}

export async function downloadPhotosAsZip(
  items: StudioPhotoItem[],
  options: {
    format?: ExportFormat;
    quality?: number;
    maxDimension?: number;
    filenameSuffix?: string;
    archiveName?: string;
  } = {},
  onProgress?: (current: number, total: number) => void
): Promise<number> {
  const ready = items.filter((p) => p.status === "ready" && p.baseMask);
  if (ready.length === 0) return 0;

  const format = options.format ?? "image/png";
  const quality = options.quality ?? 0.92;
  const maxDimension = options.maxDimension ?? 0;
  const suffix = options.filenameSuffix ?? "-studio";
  const ext = format === "image/png" ? "png" : format === "image/jpeg" ? "jpg" : "webp";

  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (let i = 0; i < ready.length; i++) {
    const item = ready[i];
    if (!item.baseMask) continue;

    const blob = await exportStudioBlob(
      item.originalUrl,
      item.baseMask,
      item.workWidth,
      item.workHeight,
      item.recipe,
      format,
      quality,
      maxDimension
    );

    const baseName = sanitizeExportFilename(item.analysis?.subjectLabel || item.name);
    let candidate = `${baseName}${suffix}.${ext}`;
    let n = 2;
    while (usedNames.has(candidate)) {
      candidate = `${baseName}${suffix}-${n}.${ext}`;
      n++;
    }
    usedNames.add(candidate);

    zip.file(candidate, blob);
    onProgress?.(i + 1, ready.length);
  }

  const zipBlob = await zip.generateAsync({
    type: "blob",
    mimeType: "application/zip",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement("a");
  a.href = url;
  a.download = options.archiveName || `ez-remove-batch-${ready.length}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);

  return ready.length;
}
