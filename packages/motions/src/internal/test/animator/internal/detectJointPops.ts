import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Independent 4th-order finite-difference pop detector modeled on `ajian-motion/movement/check.py`.
 *
 * For uniform-step position samples `p[0..N-1]`, computes:
 * `d4(i) = (1/6) * ||-p[i-2] + 4*p[i-1] - 6*p[i] + 4*p[i+1] - p[i+2]||`
 * and flags any sample exceeding both `minPopMeters` and `ratioThreshold * localMedian`.
 */
export function detectJointPops(
  samples: readonly IAutoMovieVector3[],
  options?: detectJointPops.IOptions,
): detectJointPops.IResult {
  const minPopMeters: number = options?.minPopMeters ?? 0.01;
  const ratioThreshold: number = options?.ratioThreshold ?? 4;
  const windowHalf: number = options?.windowHalf ?? 7;

  const scores: number[] = [];
  let maxPop: number = 0;
  let worstIndex: number = -1;
  for (let i: number = 2; i < samples.length - 2; ++i) {
    const p0: IAutoMovieVector3 = samples[i - 2]!;
    const p1: IAutoMovieVector3 = samples[i - 1]!;
    const p2: IAutoMovieVector3 = samples[i]!;
    const p3: IAutoMovieVector3 = samples[i + 1]!;
    const p4: IAutoMovieVector3 = samples[i + 2]!;
    const dx: number = (-p0.x + 4 * p1.x - 6 * p2.x + 4 * p3.x - p4.x) / 6;
    const dy: number = (-p0.y + 4 * p1.y - 6 * p2.y + 4 * p3.y - p4.y) / 6;
    const dz: number = (-p0.z + 4 * p1.z - 6 * p2.z + 4 * p3.z - p4.z) / 6;
    const magnitude: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    scores.push(magnitude);
    if (magnitude > maxPop) {
      maxPop = magnitude;
      worstIndex = i;
    }
  }

  let popCount: number = 0;
  for (let k: number = 0; k < scores.length; ++k) {
    const val: number = scores[k]!;
    if (val < minPopMeters) continue;
    const start: number = Math.max(0, k - windowHalf);
    const end: number = Math.min(scores.length, k + windowHalf + 1);
    const local: number[] = scores.slice(start, end).sort((a, b) => a - b);
    const median: number = local[Math.floor(local.length / 2)]!;
    if (val >= ratioThreshold * median) ++popCount;
  }

  return { maxPop, popCount, worstIndex };
}

/** Companion options and result contracts for {@link detectJointPops}. */
export declare namespace detectJointPops {
  /** Thresholds controlling pop sensitivity and local baseline window size. */
  export interface IOptions {
    readonly minPopMeters?: number;
    readonly ratioThreshold?: number;
    readonly windowHalf?: number;
  }

  /** Summary of detected fourth-order position discontinuities. */
  export interface IResult {
    readonly maxPop: number;
    readonly popCount: number;
    readonly worstIndex: number;
  }
}
