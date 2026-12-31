import { AutoMovieGeometryMath } from "@automovie/geometry";
import type * as THREE from "three";

/** Largest world-space stretch the matrix can apply, by the Frobenius bound on its linear part. */
export function conservativeStretch(matrix: THREE.Matrix4): number {
  const e = matrix.elements;
  const c0: number = AutoMovieGeometryMath.hypot(e[0]!, e[1]!, e[2]!);
  const c1: number = AutoMovieGeometryMath.hypot(e[4]!, e[5]!, e[6]!);
  const c2: number = AutoMovieGeometryMath.hypot(e[8]!, e[9]!, e[10]!);
  return AutoMovieGeometryMath.hypot(c0, c1, c2);
}
