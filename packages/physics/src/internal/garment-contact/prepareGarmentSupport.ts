import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMoviePhysicsGarmentContact as Contact } from "../../garment/AutoMoviePhysicsGarmentContact";
import { indexedClothEdgeWeights } from "../soft-body-contact/indexedClothEdgeWeights";
import { indexedClothFaceWeights } from "../soft-body-contact/indexedClothFaceWeights";
import { readIndexedClothPoint } from "../soft-body-contact/readIndexedClothPoint";
import { weightIndexedClothStencil } from "../soft-body-contact/weightIndexedClothStencil";

const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * Bind one cloth face for point-face and edge-edge support queries at
 * the admitted end pose. Only the opposing triangle varies.
 * Keep ties, since a parallel face can carry a moment at several corners.
 * Separation itself is independently certified by the interval checker.
 */
export function prepareGarmentSupport(
  position: Float64Array,
  cloth: readonly number[],
  clothFace: number,
  clearance: number,
  activation: number,
  guard: number,
  out: Contact.ISupport[],
): (wearer: readonly number[], skinFace: number) => void {
  const read = (i: number): Vector => readIndexedClothPoint(position, i);
  const a: Vector[] = cloth.map(read);
  const limit: number = clearance + activation;
  const margin: number = limit + guard;
  const face: Vector = cross(subtract(a[1]!, a[0]!), subtract(a[2]!, a[0]!));
  const faceLimit: number = margin * Math.hypot(face.x, face.y, face.z);
  const resolved: boolean = regular(a, guard);
  const faceWeights: Float64Array = new Float64Array(3);
  // The in-plane normal of each edge is fixed across all opposing
  // triangles at this endpoint. Bound both ends and the opposite corner.
  const strips = a.map((origin, i) => {
    const edge = subtract(a[(i + 1) % 3]!, origin);
    const n = cross(face, edge);
    const size: number = Math.hypot(n.x, n.y, n.z);
    const along: number = dot(n, edge);
    const other: number = dot(n, subtract(a[(i + 2) % 3]!, origin));
    const pad: number = margin * size;
    return {
      n,
      origin,
      size,
      low: Math.min(0, along, other) - pad,
      high: Math.max(0, along, other) + pad,
      left: Math.min(0, along) - pad,
      right: Math.max(0, along) + pad,
    };
  });
  return (wearer: readonly number[], skinFace: number): void => {
    const b: Vector[] = wearer.map(read);
    if (apart(face, a[0]!, b, faceLimit)) return;
    const axis: Vector = cross(subtract(b[1]!, b[0]!), subtract(b[2]!, b[0]!));
    if (apart(axis, b[0]!, a, margin * Math.hypot(axis.x, axis.y, axis.z)))
      return;
    // FCL ae86ecde, KDOP::overlap (BSD-3-Clause). A strict gap
    // eliminates every convex combination in the separated feature.
    // A face can still admit a skin corner even after excluding all
    // three edges. Leave near ties and tiny spans to the exact tests.
    let edges: number = 7;
    if (resolved && regular(b, guard))
      for (let i: number = 0; i < 3; ++i) {
        const { n, origin, size, low, high, left, right } = strips[i]!;
        if (!(size * guard >= Number.MIN_VALUE / Number.EPSILON)) continue;
        const x: number = dot(n, subtract(b[0]!, origin));
        const y: number = dot(n, subtract(b[1]!, origin));
        const z: number = dot(n, subtract(b[2]!, origin));
        const from: number = Math.min(x, y, z);
        const to: number = Math.max(x, y, z);
        if (from > high || to < low) return;
        if (from > right || to < left) edges &= ~(1 << i);
      }
    const first: number = out.length;
    function record(delta: Vector, x: Weights, y: Weights): void {
      const distance: number = Math.hypot(delta.x, delta.y, delta.z);
      if (!(distance > 0 && distance <= limit)) return;
      const normal: Vector = {
        x: delta.x / distance,
        y: delta.y / distance,
        z: delta.z / distance,
      };
      // A closest pair must support both entire triangles on its normal.
      // This excludes a nearby corner whose contact lies inside a face.
      for (const p of a)
        for (const q of b)
          if (dot(normal, subtract(p, q)) < distance - guard) return;
      for (let j: number = first; j < out.length; ++j) {
        const known = out[j]!;
        if (
          x.every((v, k) => v === known.cloth.weights[k] && y[k] === known.wearer.weights[k])
        )
          return;
      }
      out.push({
        cloth: { face: clothFace, weights: x },
        wearer: { face: skinFace, weights: y },
        normal,
        gap: distance - clearance,
      });
    }
    for (let i: number = 0; i < 3; ++i) {
      for (const side of [a, b]) {
        if (
          side === a &&
          (!(edges &
          (1 <<
          i)) ||
          !(edges &
          (1 <<
          ((i +
          2) %
          3))))
        )
          continue;
        const p: Vector = side[i]!;
        const face: Vector[] = side === a ? b : a;
        const weights = indexedClothFaceWeights(
          p,
          face[0]!,
          face[1]!,
          face[2]!,
          faceWeights,
        );
        const delta = weightIndexedClothStencil([p, ...face], weights);
        const corner: Weights = [0, 0, 0];
        corner[i] = 1;
        const barycentric: Weights = [-weights[1], -weights[2], -weights[3]];
        if (side === a) record(delta, corner, barycentric);
        else record({ x: -delta.x, y: -delta.y, z: -delta.z }, barycentric, corner);
      }
      if (!(edges & (1 << i))) continue;
      for (let j: number = 0; j < 3; ++j) {
        const k: number = (i + 1) % 3;
        const l: number = (j + 1) % 3;
        const weights = indexedClothEdgeWeights(a[i]!, a[k]!, b[j]!, b[l]!);
        const x: Weights = [0, 0, 0];
        const y: Weights = [0, 0, 0];
        x[i] = weights[0];
        x[k] = weights[1];
        y[j] = -weights[2];
        y[l] = -weights[3];
        record(
          weightIndexedClothStencil([a[i]!, a[k]!, b[j]!, b[l]!], weights),
          x,
          y,
        );
      }
    }
  };
}

type Weights = [number, number, number];

function apart(
  axis: Vector,
  origin: Vector,
  other: Vector[],
  limit: number,
): boolean {
  return other.every((p) => dot(axis, subtract(p, origin)) > limit) ||
    other.every((p) => dot(axis, subtract(p, origin)) < -limit);
}

function regular(face: Vector[], guard: number): boolean {
  for (let i: number = 0; i < 3; ++i) {
    const { x, y, z } = subtract(face[(i + 1) % 3]!, face[i]!);
    if (!(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) >
      guard))
      return false;
  }
  return true;
}
