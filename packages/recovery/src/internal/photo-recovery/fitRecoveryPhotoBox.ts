import { AutoMovieGeometryMath } from "@automovie/geometry";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryPhotoBudget } from "./IRecoveryPhotoBudget";
import type { IRecoveryPhotoFace } from "./IRecoveryPhotoFace";
import type { IRecoveryPhotoRow } from "./IRecoveryPhotoRow";
import type { IRecoveryPhotoSensitivity } from "./IRecoveryPhotoSensitivity";
import { boundRecoveryPhotoSignal } from "./boundRecoveryPhotoSignal";
import { probeRecoveryPhotoDirection } from "./probeRecoveryPhotoDirection";
import { releaseRecoveryPhotoBound } from "./releaseRecoveryPhotoBound";
import { solveRecoveryPhotoFace } from "./solveRecoveryPhotoFace";
import { upperRecoveryPhotoSignal } from "./upperRecoveryPhotoSignal";

/**
 * Find a feasible response and a separating direction by bounded least squares.
 *
 * Follow Stark and Parker's BVLS active set. Begin at feasible zero with
 * all coordinates free. Move toward the current least-squares solution
 * until the first bound blocks the segment. At a feasible truncated solution,
 * release the bound with greatest wrong-sign gradient. Degeneracy and
 * finite budgets can leave a gap. Only the original-row interval bounds
 * decide a screen, independently of convergence or a numerical rank.
 * https://www.stat.berkeley.edu/~stark/Preprints/bvls.pdf
 */
export function fitRecoveryPhotoBox(
  rows: readonly IRecoveryPhotoRow[],
  radii: readonly (number | null)[],
  threshold: number | null,
  budget: IRecoveryPhotoBudget,
): IRecoveryPhotoSensitivity {
  let current: number[] = new Array<number>(radii.length).fill(0);
  const active: boolean[] = new Array<boolean>(radii.length).fill(false);
  const initial: IRecoveryPhotoFace = solveRecoveryPhotoFace(
    rows,
    current,
    active,
    budget,
  );
  let face: IRecoveryPhotoFace = initial;
  let faceSolves: number = 1;
  let limited: boolean = false;
  let released: number = -1;
  let lowerBound: number = 0;
  let unbounded: boolean = false;
  function certify(vector: readonly number[]): number {
    let norm: number = 0;
    for (const value of vector) norm = AutoMovieGeometryMath.hypot(norm, value);
    if (AutoMovieGeometryMath.overflowsBinary64(norm))
      throw new RecoverySolverRefusal("nonfinite", "photo-face: residual norm overflow");
    if (norm > 0) {
      const exponent: number = Math.ceil(
        AutoMovieGeometryMath.log(norm) / Math.LN2,
      );
      const direction: number[] = vector.map((value: number): number =>
        exponent > 0
          ? value * AutoMovieGeometryMath.pow(2, -exponent)
          : value / AutoMovieGeometryMath.pow(2, exponent),
      );
      const floor: number | null = boundRecoveryPhotoSignal(
        rows,
        radii,
        direction,
      );
      if (floor === null) unbounded = true;
      else lowerBound = Math.max(lowerBound, floor);
    }
    return norm;
  }
  const unconstrainedResidual: number = certify(initial.residual);
  while (rows.length > 0) {
    let blocker: number = -1;
    let fraction: number = 1;
    let endpoint: number = 0;
    for (const [k, radius] of radii.entries()) {
      const value: number = face.candidate[k]!;
      if (active[k] || radius === null || Math.abs(value) <= radius) continue;
      const bound: number = Math.sign(value) * radius;
      const distance: number = value - current[k]!;
      if (AutoMovieGeometryMath.overflowsBinary64(distance))
        throw new RecoverySolverRefusal("nonfinite", "photo-face: step overflow");
      const alpha: number = (bound - current[k]!) / distance;
      if (blocker < 0 || alpha < fraction) {
        fraction = alpha;
        blocker = k;
        endpoint = bound;
      }
    }
    for (const [k, radius] of radii.entries()) {
      if (active[k]) continue;
      const value: number = face.candidate[k]!;
      const next: number = blocker < 0
        ? value
        : (1 - fraction) * current[k]! + fraction * value;
      if (AutoMovieGeometryMath.overflowsBinary64(next))
        throw new RecoverySolverRefusal("nonfinite", "photo-face: interpolation overflow");
      current[k] =
        radius === null ? next : Math.max(-radius, Math.min(radius, next));
    }
    if (blocker >= 0) {
      // BVLS can immediately re-block a newly released coordinate
      // on a degenerate face. Keep the feasible state and the gap.
      if (blocker === released && fraction === 0) break;
      released = -1;
      active[blocker] = true;
      current[blocker] = endpoint;
    } else {
      if (face !== initial) certify(face.residual);
      released = releaseRecoveryPhotoBound(rows, current, active);
      if (released < 0) break;
      active[released] = false;
    }
    if (faceSolves >= budget.maxFaceSolves) {
      limited = true;
      break;
    }
    face = solveRecoveryPhotoFace(rows, current, active, budget);
    faceSolves++;
  }
  function evaluate(change: readonly number[]): number[] {
    return rows.map((row: IRecoveryPhotoRow): number => {
      let value: number = row.target;
      for (let k: number = 0; k < change.length; k++) {
        value += row.nuisance[k]! * change[k]!;
        // Detects arithmetic overflow in the linear residual accumulation.
        if (Math.abs(value) === Infinity)
          throw new RecoverySolverRefusal("nonfinite", "photo-face: feasible residual overflow");
      }
      return value;
    });
  }
  let feasible: number[] = evaluate(current);
  let feasibleResidual: number = certify(feasible);
  let upperBound: number = upperRecoveryPhotoSignal(rows, current);
  if (
    threshold !== null &&
    lowerBound <= threshold &&
    upperBound > threshold &&
    !limited
  ) {
    for (const direction of face.omitted) {
      const trial: number[] | null = probeRecoveryPhotoDirection(
        rows,
        radii,
        current,
        feasible,
        direction,
      );
      if (trial === null) continue;
      const upper: number = upperRecoveryPhotoSignal(rows, trial);
      if (upper >= upperBound) continue;
      current = trial;
      upperBound = upper;
      feasible = evaluate(current);
      feasibleResidual = certify(feasible);
      if (upper <= threshold || lowerBound > threshold) break;
    }
  }
  const decision: IRecoveryPhotoSensitivity["decision"] =
    rows.length === 0
      ? "no-measurements"
      : threshold === null
        ? "unknown-precision"
        : lowerBound > threshold
          ? "separated"
          : upperBound <= threshold
            ? "within-threshold"
            : limited
              ? "work-limit"
              : unbounded
                ? "unbounded-direction"
                : face.omitted.length > 0
                  ? "truncated-direction"
                  : "inconclusive";
  return {
    measurements: rows.length,
    nuisanceRank: initial.rank,
    singularValues: initial.singularValues,
    relativeCutoff: initial.relativeCutoff,
    reconstructionError: initial.reconstructionError,
    unconstrainedResidual,
    compensation: current,
    feasibleResidual,
    lowerBound,
    upperBound,
    faceSolves,
    decision,
  };
}
