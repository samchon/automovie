import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { upperSum } from "../clearance/upperSum";
import type { ITightInclusionTolerances } from "./ITightInclusionTolerances";

/** Upper bound on the change of the signed difference a - b. */
function rate(a0: number, a1: number, b0: number, b1: number): number {
  return upperSum(upperSum(a1, -a0), upperSum(b0, -b1));
}

/** Include both signs before choosing the infinity norm. */
function relative(a0: number, a1: number, b0: number, b1: number): number {
  return Math.max(rate(a0, a1, b0, b1), rate(b0, b1, a0, a1));
}

/** Measure the edge directly, before subtracting a possibly distant other feature. */
function width(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.max(
    upperSum(Math.max(a.x, b.x), -Math.min(a.x, b.x)),
    upperSum(Math.max(a.y, b.y), -Math.min(a.y, b.y)),
    upperSum(Math.max(a.z, b.z), -Math.min(a.z, b.z)),
  );
}

/** Reserve a third of the distance for each of time, u and v. */
function limit(distance: number, speed: number, cap: number): number {
  if (speed === 0) return cap;
  const divisor: number = upperSum(upperSum(speed, speed), speed);
  // Three times a finite speed may overflow even when the tolerance
  // is comparable. Round down both divisions in that case.
  let ratio: number;
  if (divisor === Infinity) {
    const share = distance / speed;
    if (share <= 0) return 0;
    ratio = AutoMovieGeometryMath.adjacentFloat64(share, false) / 3;
  } else ratio = distance / divisor;
  if (ratio > cap) return cap;
  return ratio > 0 ? AutoMovieGeometryMath.adjacentFloat64(ratio, false) : 0;
}

const AXES = ["x", "y", "z"] as const;

function computeVertexFaceTolerances(
  v0: IAutoMovieVector3,
  f00: IAutoMovieVector3,
  f10: IAutoMovieVector3,
  f20: IAutoMovieVector3,
  v1: IAutoMovieVector3,
  f01: IAutoMovieVector3,
  f11: IAutoMovieVector3,
  f21: IAutoMovieVector3,
  distanceTolerance: number,
  maxTimeTolerance: number = 1,
  maxCoordTolerance: number = 1,
): ITightInclusionTolerances {
  let speed: number = 0;
  for (const k of AXES) {
    const forward: number = rate(v0[k], v1[k], f10[k], f11[k]);
    const backward: number = rate(f10[k], f11[k], v0[k], v1[k]);
    // Include the fourth corner of the rectangular enclosure, u = v = 1.
    // Its relative position is (v - f1) + (f0 - f2).
    speed = Math.max(
      speed,
      relative(v0[k], v1[k], f00[k], f01[k]),
      relative(v0[k], v1[k], f20[k], f21[k]),
      forward,
      backward,
      upperSum(forward, rate(f00[k], f01[k], f20[k], f21[k])),
      upperSum(backward, rate(f20[k], f21[k], f00[k], f01[k])),
    );
  }
  return {
    time: limit(distanceTolerance, speed, maxTimeTolerance),
    u: limit(distanceTolerance, Math.max(width(f00, f10), width(f01, f11)), maxCoordTolerance),
    v: limit(distanceTolerance, Math.max(width(f00, f20), width(f01, f21)), maxCoordTolerance),
  };
}

function computeEdgeEdgeTolerances(
  ea00: IAutoMovieVector3,
  ea10: IAutoMovieVector3,
  eb00: IAutoMovieVector3,
  eb10: IAutoMovieVector3,
  ea01: IAutoMovieVector3,
  ea11: IAutoMovieVector3,
  eb01: IAutoMovieVector3,
  eb11: IAutoMovieVector3,
  distanceTolerance: number,
  maxTimeTolerance: number = 1,
  maxCoordTolerance: number = 1,
): ITightInclusionTolerances {
  let speed: number = 0;
  for (const k of AXES)
    speed = Math.max(
      speed,
      relative(ea00[k], ea01[k], eb00[k], eb01[k]),
      relative(ea00[k], ea01[k], eb10[k], eb11[k]),
      relative(ea10[k], ea11[k], eb00[k], eb01[k]),
      relative(ea10[k], ea11[k], eb10[k], eb11[k]),
    );
  return {
    time: limit(distanceTolerance, speed, maxTimeTolerance),
    u: limit(distanceTolerance, Math.max(width(ea00, ea10), width(ea01, ea11)), maxCoordTolerance),
    v: limit(distanceTolerance, Math.max(width(eb00, eb10), width(eb01, eb11)), maxCoordTolerance),
  };
}

/**
 * Scale-normalized vertex-face and edge-edge tolerances for Tight-Inclusion
 * interval CCD.
 *
 * @reference [Tight-Inclusion](https://github.com/Continuous-Collision-Detection/Tight-Inclusion):
 *   the tolerances of its interval search
 */
export const tightInclusionTolerances = {
  vertexFace: computeVertexFaceTolerances,
  edgeEdge: computeEdgeEdgeTolerances,
} as const;
