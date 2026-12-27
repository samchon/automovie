import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraPolicy,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
} from "../contracts";

import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";
import type { IRecoveryImageOctave } from "./IRecoveryImageOctave";
import { RECOVERY_SCALE_SPACE_RULES } from "./RECOVERY_SCALE_SPACE_RULES";
import { createRecoveryImageOctaves } from "./createRecoveryImageOctaves";
import { describeRecoveryImageFeature } from "./describeRecoveryImageFeature";
import { findRecoveryScaleExtrema } from "./findRecoveryScaleExtrema";
import { measureRecoveryFeatureOrientations } from "./measureRecoveryFeatureOrientations";

/**
 * Observe the blobs of one picture by the scale-invariant feature transform.
 *
 * Each blob has a place, a size and one or more orientations, and a description
 * of the slopes around it that turns and grows with it. A subject that is
 * larger or turned in another picture therefore keeps its descriptions. The
 * size is that of the Gaussian blob which answers most strongly at that scale.
 *
 * When there are more blobs than the budget allows, those farthest from a
 * stronger one stay, so that the features cover the picture.
 *
 * @reference [Pillow](https://github.com/python-pillow/Pillow): ITU-R BT.601 fixed-point luminance weights
 * @param budgetPath Address of the budget in the input, for its refusal.
 * @returns The features, in original integer-pixel-centre coordinates; no
 *   feature is a verified material identity.
 * @see https://doi.org/10.1023/B:VISI.0000029664.99615.94
 * @see https://www.microsoft.com/en-us/research/wp-content/uploads/2005/06/cvpr05.pdf
 */
export function extractRecoveryImageFeatures(
  view: IAutoMovieRecoveryCameraView,
  policy: IAutoMovieRecoveryCameraPolicy,
  budget: IAutoMovieRecoveryCameraBudget,
  budgetPath: string = "$input.budget",
): IAutoMovieResult<IAutoMovieRecoveryImageFeaturesExtraction.IResult, IAutoMovieRecoveryError.ICameraBudget, null> {
  const { rgb8, width, height } = view;
  const { firstSigma, intervals, contrast, edgeRatio } = RECOVERY_SCALE_SPACE_RULES;
  // ITU-R BT.601 fixed-point luminance weights.
  const pixelCount: number = width * height;
  const grey: Float64Array = new Float64Array(pixelCount);
  const denom: number = 65536 * 255;
  for (let at: number = 0, p: number = 0; at < pixelCount; at++, p += 3)
    grey[at] =
      (19595 * rgb8[p]! + 38470 * rgb8[p + 1]! + 7471 * rgb8[p + 2]!) / denom;
  const candidates: ICandidate[] = [];
  let rawResponses: number = 0;
  for (const octave of createRecoveryImageOctaves(grey, width, height)) {
    const found: ReturnType<typeof findRecoveryScaleExtrema> = findRecoveryScaleExtrema(
      octave,
      policy.minimumFeatureContrast ?? contrast,
      policy.maximumFeatureEdgeRatio ?? edgeRatio,
    );
    rawResponses += found.observed;
    for (const { x, y, layer, contrast: response } of found.extrema) {
      const nearest: number = Math.min(
        intervals,
        Math.max(1, Math.round(layer)),
      );
      // Only the layers that a feature names stay in memory.
      const picture: Float32Array = octave.layers[nearest]!;
      const sigma: number = firstSigma *
        AutoMovieGeometryMath.pow(2, layer / intervals);
      for (
        const angle of
        measureRecoveryFeatureOrientations(
          picture,
          octave.width,
          octave.height,
          x,
          y,
          sigma,
        )
      ) {
        if (candidates.length === budget.maxCandidates)
          return refuseRecoveryCameraBudget(
            `${budgetPath}.maxCandidates`, candidates.length + 1, budget.maxCandidates,
            "camera-features: valid candidate budget exhausted",
          );
        candidates.push({
          x,
          y,
          sigma,
          angle,
          response,
          picture,
          width: octave.width,
          height: octave.height,
          spacing: octave.spacing,
          radiusSquared: Infinity,
        });
      }
    }
  }
  // Adaptive non-maximal suppression of Brown, Szeliski and Winder in O(N log N)
  // via descending-response incremental 2D spatial grid (bit-identical radiusSquared).
  const candidateCount: number = candidates.length;
  const centreScale: number = AutoMovieGeometryMath.pow(2, 1 / (2 * intervals));
  if (candidateCount > 0) {
    const px: Float64Array = new Float64Array(candidateCount);
    const py: Float64Array = new Float64Array(candidateCount);
    const order: Int32Array = new Int32Array(candidateCount);
    let minX: number = Infinity;
    let minY: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    for (let i: number = 0; i < candidateCount; i++) {
      const c: ICandidate = candidates[i]!;
      const x: number = c.x * c.spacing;
      const y: number = c.y * c.spacing;
      px[i] = x;
      py[i] = y;
      order[i] = i;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    order.sort(
      (a: number, b: number): number =>
        candidates[b]!.response - candidates[a]!.response,
    );
    const spanX: number = maxX - minX;
    const spanY: number = maxY - minY;
    const spanMax: number = spanX > spanY ? spanX : spanY;
    const gridDim: number = Math.min(
      64,
      Math.max(4, Math.ceil(Math.sqrt(candidateCount))),
    );
    const cellSize: number = spanMax > 0 ? spanMax / gridDim : 1;
    const invCell: number = 1 / cellSize;
    const gridW: number =
      spanMax > 0
        ? Math.min(64, Math.max(1, Math.floor(spanX * invCell) + 1))
        : 1;
    const gridH: number =
      spanMax > 0
        ? Math.min(64, Math.max(1, Math.floor(spanY * invCell) + 1))
        : 1;
    const head: Int32Array = new Int32Array(gridW * gridH).fill(-1);
    const next: Int32Array = new Int32Array(candidateCount).fill(-1);
    const maxRing: number = gridW > gridH ? gridW : gridH;
    const robustness: number = policy.suppressionRobustness;

    let inserted: number = 0;
    for (let i: number = 0; i < candidateCount; i++) {
      const idx: number = order[i]!;
      const candidate: ICandidate = candidates[idx]!;
      const threshold: number = candidate.response / robustness;
      while (
        inserted < candidateCount &&
        candidates[order[inserted]!]!.response > threshold
      ) {
        const insIdx: number = order[inserted]!;
        const gx: number = Math.min(
          gridW - 1,
          Math.max(0, Math.floor((px[insIdx]! - minX) * invCell)),
        );
        const gy: number = Math.min(
          gridH - 1,
          Math.max(0, Math.floor((py[insIdx]! - minY) * invCell)),
        );
        const cell: number = gy * gridW + gx;
        next[insIdx] = head[cell]!;
        head[cell] = insIdx;
        inserted++;
      }
      if (inserted === 0) continue;
      const qx: number = px[idx]!;
      const qy: number = py[idx]!;
      let bestSq: number = Infinity;
      if (inserted <= 32 || spanMax === 0) {
        for (let j: number = 0; j < inserted; j++) {
          const otherIdx: number = order[j]!;
          const dx: number = qx - px[otherIdx]!;
          const dy: number = qy - py[otherIdx]!;
          const dSq: number = dx * dx + dy * dy;
          if (dSq < bestSq) bestSq = dSq;
        }
      } else {
        const cx: number = Math.min(
          gridW - 1,
          Math.max(0, Math.floor((qx - minX) * invCell)),
        );
        const cy: number = Math.min(
          gridH - 1,
          Math.max(0, Math.floor((qy - minY) * invCell)),
        );
        const scanCell = (gx: number, gy: number): void => {
          let node: number = head[gy * gridW + gx]!;
          while (node !== -1) {
            const dx: number = qx - px[node]!;
            const dy: number = qy - py[node]!;
            const dSq: number = dx * dx + dy * dy;
            if (dSq < bestSq) bestSq = dSq;
            node = next[node]!;
          }
        };
        for (let ring: number = 0; ring <= maxRing; ring++) {
          if (ring === 0) {
            scanCell(cx, cy);
            continue;
          }
          const x0: number = cx - ring;
          const x1: number = cx + ring;
          const y0: number = cy - ring;
          const y1: number = cy + ring;
          if (x0 < 0 && x1 >= gridW && y0 < 0 && y1 >= gridH) break;
          const distLeft: number =
            x0 >= 0 ? Math.max(0, qx - (minX + (x0 + 1) * cellSize)) : Infinity;
          const distRight: number =
            x1 < gridW ? Math.max(0, minX + x1 * cellSize - qx) : Infinity;
          const distBottom: number =
            y0 >= 0 ? Math.max(0, qy - (minY + (y0 + 1) * cellSize)) : Infinity;
          const distTop: number =
            y1 < gridH ? Math.max(0, minY + y1 * cellSize - qy) : Infinity;
          const minEdge: number = Math.min(
            distLeft,
            distRight,
            distBottom,
            distTop,
          );
          if (minEdge * minEdge >= bestSq) break;

          const clampedX0: number = Math.max(0, x0);
          const clampedX1: number = Math.min(gridW - 1, x1);
          if (y0 >= 0)
            for (let gx: number = clampedX0; gx <= clampedX1; gx++)
              scanCell(gx, y0);
          if (y1 < gridH)
            for (let gx: number = clampedX0; gx <= clampedX1; gx++)
              scanCell(gx, y1);
          const innerY0: number = Math.max(0, y0 + 1);
          const innerY1: number = Math.min(gridH - 1, y1 - 1);
          if (x0 >= 0)
            for (let gy: number = innerY0; gy <= innerY1; gy++)
              scanCell(x0, gy);
          if (x1 < gridW)
            for (let gy: number = innerY0; gy <= innerY1; gy++)
              scanCell(x1, gy);
        }
      }
      candidate.radiusSquared = bestSq;
    }
  }
  candidates.sort(
    (a: ICandidate, b: ICandidate): number =>
      (a.radiusSquared === b.radiusSquared ? 0 : b.radiusSquared - a.radiusSquared) ||
      b.response - a.response ||
      a.spacing - b.spacing ||
      a.y - b.y ||
      a.x - b.x ||
      a.angle - b.angle,
  );
  const selected: ICandidate[] = candidates.slice(0, budget.maxFeatures);
  const points: IAutoMovieRecoveryImageFeaturesExtraction.IResultPoint[] = [];
  for (
    const { x, y, sigma, angle, response, picture, spacing, ...size } of
    selected
  ) {
    const descriptor: Float64Array | null = describeRecoveryImageFeature(
      picture,
      size.width,
      size.height,
      x,
      y,
      sigma,
      angle,
    );
    if (descriptor === null) continue;
    points.push({
      point: [x * spacing, y * spacing],
      // The difference of the blurs `s` and `q s` answers most strongly to a
      // blob of their geometric mean.
      scale: sigma * centreScale * spacing,
      orientationRadians: angle,
      response,
      descriptor,
    });
  }
  return {
    success: true,
    value: {
      extractor: RECOVERY_SCALE_SPACE_RULES.id,
      points,
      rawResponses,
      validCandidates: candidates.length,
      selectedBeforeDescriptor: selected.length,
      zeroDescriptors: selected.length - points.length,
    },
  };
}

/** One oriented blob in the samples of its octave. */
interface ICandidate extends Pick<
  IRecoveryImageOctave,
  "width" | "height" | "spacing"
> {
  readonly x: number;
  readonly y: number;
  readonly sigma: number;
  readonly angle: number;
  readonly response: number;
  readonly picture: Float32Array;
  /** Squared distance in pixels to the nearest clearly stronger blob. */
  radiusSquared: number;
}
