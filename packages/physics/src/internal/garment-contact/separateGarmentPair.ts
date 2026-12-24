import {
  AutoMovieGeometryVector3,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { indexedClothEdgeWeights } from "../soft-body-contact/indexedClothEdgeWeights";
import { indexedClothFaceWeights } from "../soft-body-contact/indexedClothFaceWeights";
import { weightIndexedClothStencil } from "../soft-body-contact/weightIndexedClothStencil";

const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * FCL conservative advancement, using candidate axes from the indexed cloth
 * contact stencils. A nearest-point approximation only proposes an axis.
 * Certify separation independently on every vertex pair at both time ends.
 * Linear interpolation and convex combinations preserve that lower bound.
 */
export function separateGarmentPair(
  points: readonly Vector[],
  velocity: readonly Vector[],
  halfWidth: number,
  margin: number,
): boolean {
  function separates(axis: Vector): boolean {
    const norm: number = Math.hypot(axis.x, axis.y, axis.z);
    if (norm > 0 && !Math3.overflowsBinary64(norm)) {
      const normal: Vector = {
        x: axis.x / norm,
        y: axis.y / norm,
        z: axis.z / norm,
      };
      for (let i: number = 0; i < 3; ++i)
        for (let j: number = 3; j < 6; ++j) {
          const gap: number = dot(normal, subtract(points[i]!, points[j]!));
          const rate: number = dot(
            normal,
            subtract(velocity[i]!, velocity[j]!),
          );
          if (gap - Math.abs(rate) * halfWidth > margin) continue;
          return false;
        }
      return true;
    }
    return false;
  }
  for (const i of [0, 3]) {
    const axis: Vector = cross(
      subtract(points[i + 1]!, points[i]!),
      subtract(points[i + 2]!, points[i]!),
    );
    if (separates(axis) || separates({ x: -axis.x, y: -axis.y, z: -axis.z }))
      return true;
  }
  const faceWeights: Float64Array = new Float64Array(3);
  for (let i: number = 0; i < 6; ++i) {
    const f: number = i < 3 ? 3 : 0;
    const p: Vector = points[i]!;
    const a: Vector = points[f]!;
    const b: Vector = points[f + 1]!;
    const c: Vector = points[f + 2]!;
    const axis: Vector = weightIndexedClothStencil(
      [p, a, b, c],
      indexedClothFaceWeights(p, a, b, c, faceWeights),
    );
    if (separates(i < 3 ? axis : { x: -axis.x, y: -axis.y, z: -axis.z }))
      return true;
  }
  for (let i: number = 0; i < 3; ++i)
    for (let j: number = 0; j < 3; ++j) {
      const a: Vector = points[i]!;
      const b: Vector = points[(i + 1) % 3]!;
      const c: Vector = points[3 + j]!;
      const d: Vector = points[3 + (j + 1) % 3]!;
      if (
        separates(weightIndexedClothStencil([a, b, c, d], indexedClothEdgeWeights(a, b, c, d)))
      )
        return true;
    }
  return false;
}
