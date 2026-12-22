import type {
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";
import { filterRecoveryImageGaussian } from "./filterRecoveryImageGaussian";

/**
 * Detect multiscale Harris features in one admitted resident RGB8 chart.
 *
 * Each feature carries an oriented gradient histogram. The Harris derivative
 * sigma 1, integration sigma 1.5 and average-gradient orientation sigma 4.5
 * follow Brown, Szeliski and Winder (2005). The 4 by 4 by 8 trilinear
 * histogram, its unit normalization and its 0.2 clipping follow Lowe's
 * descriptor; the detector stays Harris, not full SIFT. The 35-pixel oriented
 * window, 10-pixel bins and Gaussian sigma 20 are this experiment's declared
 * descriptor chart.
 *
 * @param view The image and its size.
 * @param policy The detector policy.
 * @param budget The feature and work budget.
 * @param budgetPath The budget address on the owning camera input.
 * @returns The features, in original integer-pixel-centre coordinates; no
 *   feature is a verified material identity.
 * @see https://www.microsoft.com/en-us/research/wp-content/uploads/2005/06/cvpr05.pdf
 * @see https://www.cs.ubc.ca/~lowe/papers/ijcv04.pdf
 */
export function extractRecoveryImageFeatures(
  view: IAutoMovieRecoveryCameraPairInput["views"][number],
  policy: IAutoMovieRecoveryCameraPairInput["policy"],
  budget: IAutoMovieRecoveryCameraPairInput["budget"],
  budgetPath: string = "$input.budget",
): IAutoMovieResult<IAutoMovieRecoveryImageFeaturesExtraction.IResult, IAutoMovieRecoveryError.ICameraBudget, null> {
  const pyramid: IExtractRecoveryImageFeaturesPyramidItem[] = [];
  const rgb8 = view.rgb8;
  let gray: Float64Array = new Float64Array(view.width * view.height);
  for (let pixel: number = 0, rgbAt: number = 0; pixel < gray.length; pixel++, rgbAt += 3)
    // Integer BT.601 grayscale, including Pillow's L24 rounding convention:
    // https://github.com/python-pillow/Pillow/blob/main/src/libImaging/Convert.c
    gray[pixel] =
      (19595 * rgb8[rgbAt]! +
        38470 * rgb8[rgbAt + 1]! +
        7471 * rgb8[rgbAt + 2]! +
        32768) >>>
      16;
  let width: number = view.width,
    height: number = view.height;
  const candidates: IExtractRecoveryImageFeaturesCandidate[] = [];
  let rawCorners: number = 0;
  function sample(data: Float64Array, w: number, x: number, y: number): number {
    const x0: number = Math.floor(x),
      y0: number = Math.floor(y);
    const x1: number = Math.min(w - 1, x0 + 1);
    const y1: number = Math.min(data.length / w - 1, y0 + 1);
    const tx: number = x - x0,
      ty: number = y - y0;
    return (
      (1 - ty) * ((1 - tx) * data[y0 * w + x0]! + tx * data[y0 * w + x1]!) +
      ty * ((1 - tx) * data[y1 * w + x0]! + tx * data[y1 * w + x1]!)
    );
  }
  let levelScale: number = 1;
  for (
    let level: number = 0;
    level < budget.maxPyramidLevels && Math.min(width, height) >= 40;
    level++, levelScale *= 2
  ) {
    const dx: Float64Array = filterRecoveryImageGaussian(
      gray,
      width,
      height,
      1,
      "x",
    );
    const dy: Float64Array = filterRecoveryImageGaussian(
      gray,
      width,
      height,
      1,
      "y",
    );
    pyramid.push({ width, height, dx, dy });
    const xx: Float64Array = new Float64Array(gray.length);
    const yy: Float64Array = new Float64Array(gray.length);
    const xy: Float64Array = new Float64Array(gray.length);
    for (let at: number = 0; at < gray.length; at++) {
      xx[at] = dx[at]! * dx[at]!;
      yy[at] = dy[at]! * dy[at]!;
      xy[at] = dx[at]! * dy[at]!;
    }
    const a: Float64Array = filterRecoveryImageGaussian(xx, width, height, 1.5);
    const b: Float64Array = filterRecoveryImageGaussian(yy, width, height, 1.5);
    const c: Float64Array = filterRecoveryImageGaussian(xy, width, height, 1.5);
    const response: Float64Array = new Float64Array(gray.length);
    for (let at: number = 0; at < gray.length; at++) {
      const trace: number = a[at]! + b[at]!;
      response[at] =
        trace > 0 ? (a[at]! * b[at]! - c[at]! * c[at]!) / trace : 0;
    }
    const ox: Float64Array = filterRecoveryImageGaussian(
      gray,
      width,
      height,
      4.5,
      "x",
    );
    const oy: Float64Array = filterRecoveryImageGaussian(
      gray,
      width,
      height,
      4.5,
      "y",
    );
    for (let y: number = 2; y < height - 2; y++) {
      for (let x: number = 2; x < width - 2; x++) {
        const at: number = y * width + x;
        const value: number = response[at]!;
        if (value <= policy.minimumCornerResponse) continue;
        if (
          response[at - width - 1]! > value ||
          response[at - width]! > value ||
          response[at - width + 1]! > value ||
          response[at - 1]! > value ||
          response[at + 1]! > value ||
          response[at + width - 1]! > value ||
          response[at + width]! > value ||
          response[at + width + 1]! > value
        )
          continue;
        rawCorners++;
        const gx: number = (response[at + 1]! - response[at - 1]!) / 2;
        const gy: number = (response[at + width]! - response[at - width]!) / 2;
        const hxx: number = response[at + 1]! - 2 * value + response[at - 1]!;
        const hyy: number =
          response[at + width]! - 2 * value + response[at - width]!;
        const hxy: number =
          (response[at + width + 1]! -
            response[at + width - 1]! -
            response[at - width + 1]! +
            response[at - width - 1]!) /
          4;
        const determinant: number = hxx * hyy - hxy * hxy;
        if (hxx >= 0 || determinant <= 0) continue;
        const rx: number = (hxy * gy - hyy * gx) / determinant;
        const ry: number = (hxy * gx - hxx * gy) / determinant;
        if (Math.max(Math.abs(rx), Math.abs(ry)) > 1) continue;
        const px: number = x + rx,
          py: number = y + ry;
        const orientationX: number = sample(ox, width, px, py);
        const orientationY: number = sample(oy, width, px, py);
        if (Math.hypot(orientationX, orientationY) < 1e-12) continue;
        const angle: number = Math.atan2(orientationY, orientationX);
        const cosine: number = Math.cos(angle),
          sine: number = Math.sin(angle);
        // The rotated square's extreme axis offsets are 17.5*(|cos|+|sin|).
        const extent: number = 17.5 * (Math.abs(cosine) + Math.abs(sine));
        if (
          px - extent < 0 ||
          py - extent < 0 ||
          px + extent > width - 1 ||
          py + extent > height - 1
        )
          continue;
        if (candidates.length === budget.maxCandidates)
          return refuseRecoveryCameraBudget(
            `${budgetPath}.maxCandidates`, candidates.length + 1, budget.maxCandidates,
            "camera-features: valid candidate budget exhausted",
          );
        candidates.push({
          x: px * levelScale,
          y: py * levelScale,
          response: value,
          level,
          scale: levelScale,
          angle,
          radiusSquared: Infinity,
        });
      }
    }
    if (level + 1 < budget.maxPyramidLevels) {
      const blurred: Float64Array = filterRecoveryImageGaussian(
        gray,
        width,
        height,
        1,
      );
      const nextWidth: number = Math.ceil(width / 2),
        nextHeight: number = Math.ceil(height / 2);
      const next: Float64Array = new Float64Array(nextWidth * nextHeight);
      for (let y: number = 0; y < nextHeight; y++)
        for (let x: number = 0; x < nextWidth; x++)
          next[y * nextWidth + x] = blurred[2 * y * width + 2 * x]!;
      gray = next;
      width = nextWidth;
      height = nextHeight;
    }
  }
  const candidateCount: number = candidates.length;
  for (let i: number = 0; i < candidateCount; i++) {
    const candidate = candidates[i]!;
    const cx: number = candidate.x;
    const cy: number = candidate.y;
    const threshold: number = candidate.response / policy.suppressionRobustness;
    let minR2: number = candidate.radiusSquared;
    for (let j: number = 0; j < candidateCount; j++) {
      const other = candidates[j]!;
      if (other.response > threshold) {
        const dxC: number = cx - other.x;
        const dyC: number = cy - other.y;
        const d2: number = dxC * dxC + dyC * dyC;
        if (d2 < minR2) minR2 = d2;
      }
    }
    candidate.radiusSquared = minR2;
  }
  candidates.sort(
    (a: (typeof candidates)[number], b: (typeof candidates)[number]): number =>
      (a.radiusSquared === b.radiusSquared
        ? 0
        : b.radiusSquared - a.radiusSquared) ||
      b.response - a.response ||
      a.level - b.level ||
      a.y - b.y ||
      a.x - b.x,
  );
  const selected: typeof candidates = candidates.slice(0, budget.maxFeatures);
  const points: IAutoMovieRecoveryImageFeaturesExtraction.IResult["points"] =
    [];
  // Precompute the 16x16 descriptor sample coordinates and Gaussian weights
  // once for this call (zero module-level cache).
  const gridU: Float64Array = new Float64Array(256);
  const gridV: Float64Array = new Float64Array(256);
  const gridWeight: Float64Array = new Float64Array(256);
  const gridIx: Int32Array = new Int32Array(256);
  const gridIy: Int32Array = new Int32Array(256);
  const gridFx: Float64Array = new Float64Array(256);
  const gridFy: Float64Array = new Float64Array(256);
  for (let y: number = 0; y < 16; y++) {
    const v: number = (y - 7.5) * (35 / 15);
    const by: number = v / 10 + 1.5;
    const iy: number = Math.floor(by);
    const fy: number = by - iy;
    for (let x: number = 0; x < 16; x++) {
      const idx: number = y * 16 + x;
      const u: number = (x - 7.5) * (35 / 15);
      const bx: number = u / 10 + 1.5;
      const ix: number = Math.floor(bx);
      gridU[idx] = u;
      gridV[idx] = v;
      gridWeight[idx] = Math.exp(-(u * u + v * v) / 800);
      gridIx[idx] = ix;
      gridIy[idx] = iy;
      gridFx[idx] = bx - ix;
      gridFy[idx] = fy;
    }
  }
  const twoPi: number = 2 * Math.PI;
  let zeroDescriptors: number = 0;
  let invalidSupportDescriptors: number = 0;
  for (const candidate of selected) {
    const chart: (typeof pyramid)[number] = pyramid[candidate.level]!;
    const px: number = candidate.x / candidate.scale;
    const py: number = candidate.y / candidate.scale;
    const cosine: number = Math.cos(candidate.angle),
      sine: number = Math.sin(candidate.angle);
    const descriptor: Float64Array = new Float64Array(128);
    const maxSx: number = chart.width - 1;
    const maxSy: number = chart.height - 1;
    const chartW: number = chart.width;
    const chartDx: Float64Array = chart.dx;
    const chartDy: Float64Array = chart.dy;
    let validSupport: boolean = true;
    for (let idx: number = 0; idx < 256; idx++) {
      const u: number = gridU[idx]!;
      const v: number = gridV[idx]!;
      const sx: number = px + cosine * u - sine * v;
      const sy: number = py + sine * u + cosine * v;
      if (sx < 0 || sy < 0 || sx > maxSx || sy > maxSy) {
        validSupport = false;
        break;
      }
      const gx: number = sample(chartDx, chartW, sx, sy);
      const gy: number = sample(chartDy, chartW, sx, sy);
      const magnitude: number = Math.hypot(gx, gy) * gridWeight[idx]!;
      const orientation: number =
        (((((Math.atan2(gy, gx) - candidate.angle) % twoPi) + twoPi) % twoPi) *
          8) /
        twoPi;
      const ix: number = gridIx[idx]!;
      const iy: number = gridIy[idx]!;
      const io: number = Math.floor(orientation);
      const fx: number = gridFx[idx]!;
      const fy: number = gridFy[idx]!;
      const fo: number = orientation - io;
      for (let ax: number = 0; ax <= 1; ax++) {
        const hx: number = ix + ax;
        if (hx < 0 || hx >= 4) continue;
        const wx: number = magnitude * (ax ? fx : 1 - fx);
        for (let ay: number = 0; ay <= 1; ay++) {
          const hy: number = iy + ay;
          if (hy < 0 || hy >= 4) continue;
          const wxy: number = wx * (ay ? fy : 1 - fy);
          const hBase: number = (hy * 4 + hx) * 8;
          const o0: number = hBase + (io % 8);
          const o1: number = hBase + ((io + 1) % 8);
          descriptor[o0] = descriptor[o0]! + wxy * (1 - fo);
          descriptor[o1] = descriptor[o1]! + wxy * fo;
        }
      }
    }
    if (!validSupport) {
      invalidSupportDescriptors++;
      continue;
    }
    let norm: number = 0;
    for (let at: number = 0; at < 128; at++) norm = Math.hypot(norm, descriptor[at]!);
    if (norm <= 1e-12) {
      zeroDescriptors++;
      continue;
    }
    for (let at: number = 0; at < 128; at++)
      descriptor[at] = Math.min(descriptor[at]! / norm, 0.2);
    norm = 0;
    for (let at: number = 0; at < 128; at++) norm = Math.hypot(norm, descriptor[at]!);
    for (let at: number = 0; at < 128; at++)
      descriptor[at] = descriptor[at]! / norm;
    points.push({
      point: [candidate.x, candidate.y],
      scale: candidate.scale,
      orientationRadians: candidate.angle,
      response: candidate.response,
      descriptor,
    });
  }
  return {
    success: true,
    value: {
      points,
      rawCorners,
      validCandidates: candidates.length,
      selectedBeforeDescriptor: selected.length,
      zeroDescriptors,
      invalidSupportDescriptors,
    },
  };
}

interface IExtractRecoveryImageFeaturesPyramidItem {
  width: number;
  height: number;
  dx: Float64Array;
  dy: Float64Array;
}

interface IExtractRecoveryImageFeaturesCandidate {
  x: number;
  y: number;
  response: number;
  level: number;
  scale: number;
  angle: number;
  radiusSquared: number;
}
