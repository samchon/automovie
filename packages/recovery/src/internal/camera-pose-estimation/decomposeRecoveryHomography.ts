import {
  AutoMovieGeometryMatrix3,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapPose } from "../contracts";

import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";

/**
 * Find the camera motions that map a plane by a calibrated homography.
 *
 * `H = R + t n`, where `n` is the normal of the plane over its distance from the
 * first camera. The two directions of the plane whose length `H` keeps fix the
 * rotation, which leaves two motions and their mirror images. Those that put a
 * pair behind the plane are dropped, so one or two remain.
 *
 * @param homography Row-major map of the first camera's rays to the second's.
 * @param first Rays of the first camera on the plane.
 * @param second Paired rays of the second camera.
 * @returns Motions with the baseline as unit length. Empty when `H` is a
 *   rotation, which has no baseline, or when no motion sees the pairs.
 * @see https://doi.org/10.1007/978-0-387-21779-6
 */
export function decomposeRecoveryHomography(
  homography: readonly number[],
  first: readonly Readonly<AutoMovieVector3Tuple>[],
  second: readonly Readonly<AutoMovieVector3Tuple>[],
  maxSweeps: number,
): IAutoMovieRecoveryMapPose[] {
  const { cross, dot, scale } = AutoMovieGeometrySolidVector;
  const factors: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(
    [homography.slice(0, 3), homography.slice(3, 6), homography.slice(6, 9)],
    maxSweeps,
  );
  const [large, middle, small]: readonly number[] = factors.singularValues;
  if (middle! <= factors.relativeNullCutoff * large!) return [];
  // The middle singular value of R + t n is one, and points keep their side.
  const side: number = first.reduce(
    (sum: number, ray: Readonly<AutoMovieVector3Tuple>, i: number): number =>
      sum + Math.sign(dot(AutoMovieGeometryMatrix3.apply(homography, ray), second[i]!)),
    0,
  );
  const map: number[] = homography.map(
    (value: number): number => (value * (side < 0 ? -1 : 1)) / middle!,
  );
  const upper = large! / middle!;
  const lower = small! / middle!;
  const a = upper * upper;
  const c = lower * lower;
  if (a - c <= Math.sqrt(Number.EPSILON)) return [];
  const [v1, v2, v3]: AutoMovieVector3Tuple[] = factors.rightColumns as AutoMovieVector3Tuple[];
  const near: number = Math.sqrt(Math.max(0, 1 - c) / (a - c)),
    far: number = Math.sqrt(Math.max(0, a - 1) / (a - c));
  const found: IAutoMovieRecoveryMapPose[] = [];
  for (const sign of [1, -1]) {
    const u: AutoMovieVector3Tuple = [0, 1, 2].map(
      (k: number): number => near * v1![k]! + sign * far * v3![k]!,
    ) as AutoMovieVector3Tuple;
    const normal: AutoMovieVector3Tuple = cross(v2!, u);
    const kept: AutoMovieVector3Tuple = AutoMovieGeometryMatrix3.apply(
      map,
      v2!,
    ),
      turned: AutoMovieVector3Tuple = AutoMovieGeometryMatrix3.apply(map, u);
    const up: AutoMovieVector3Tuple = cross(kept, turned);
    const rotation: number[] = [];
    for (let row: number = 0; row < 3; row++)
      for (let column: number = 0; column < 3; column++)
        rotation.push(kept[row]! * v2![column]! + turned[row]! * u[column]! + up[row]! * normal[column]!);
    const shift: AutoMovieVector3Tuple = [0, 1, 2].map((row: number): number =>
      [0, 1, 2].reduce(
        (sum: number, k: number): number => sum + (map[3 * row + k]! - rotation[3 * row + k]!) * normal[k]!,
        0,
      ),
    ) as AutoMovieVector3Tuple;
    const length: number = Math.sqrt(dot(shift, shift));
    if (length === 0) continue;
    for (const facing of [1, -1])
      if (
        first.filter((ray: Readonly<AutoMovieVector3Tuple>): boolean => facing * dot(normal, ray) > 0).length * 2 >
        first.length
      )
        found.push({ rotation: rotation.slice(), translation: scale(shift, facing / length) });
  }
  return found;
}
