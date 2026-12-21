import { differentiateGarmentCross } from "./differentiateGarmentCross";
import { garmentPairShapes } from "./garmentPairShapes";

/**
 * Write the gradient and, when given, the Hessian of a classified squared
 * distance over `u`, `w` and `v`, and return the squared distance.
 *
 * Point and edge features follow Codim-IPC 9c6cbe3a (Apache-2.0),
 * `POINT_POINT.h` and `POINT_EDGE.h`. A plane or two lines use the form of
 * IPC Toolkit e1b30134a6 (MIT), `distance/signed/line_line.cpp` and
 * `point_plane.cpp`: differentiate the signed height through the normal
 * `u x w`, here before dividing by its length, so `d^2 = h^2 / |u x w|^2`.
 * A null Hessian asks for the gradient alone, as the barrier gradient pass does.
 */
export function differentiateGarmentPair(
  edges: boolean,
  type: number,
  y: Float64Array,
  gradient: Float64Array,
  hessian: Float64Array | null,
  scratch?: Float64Array,
): number {
  const { separation, edge } =
    (edges ? garmentPairShapes.edges : garmentPairShapes.point)[type]!;
  if (!separation) return differentiateHeight(y, gradient, hessian, scratch);
  gradient.fill(0);
  if (hessian) hessian.fill(0);
  const s0: number = separation[0];
  const s1: number = separation[1];
  const s2: number = separation[2];
  const d0: number = s0 * y[0]! + s1 * y[3]! + s2 * y[6]!;
  const d1: number = s0 * y[1]! + s1 * y[4]! + s2 * y[7]!;
  const d2: number = s0 * y[2]! + s1 * y[5]! + s2 * y[8]!;
  const dd: number = d0 * d0 + d1 * d1 + d2 * d2;
  if (!edge) {
    for (let k: number = 0; k < 3; ++k) {
      const coefficient: number = 2 * separation[k]!;
      gradient[3 * k] = coefficient * d0;
      gradient[3 * k + 1] = coefficient * d1;
      gradient[3 * k + 2] = coefficient * d2;
    }
    if (hessian)
      for (let k: number = 0; k < 3; ++k)
        for (let axis: number = 0; axis < 3; ++axis)
          for (let l: number = 0; l < 3; ++l)
            hessian[9 * (3 * k + axis) + 3 * l + axis] =
              2 * separation[k]! * separation[l]!;
    return dd;
  }
  const eg0: number = edge[0];
  const eg1: number = edge[1];
  const eg2: number = edge[2];
  const e0: number = eg0 * y[0]! + eg1 * y[3]! + eg2 * y[6]!;
  const e1: number = eg0 * y[1]! + eg1 * y[4]! + eg2 * y[7]!;
  const e2: number = eg0 * y[2]! + eg1 * y[5]! + eg2 * y[8]!;
  const s: number = d0 * e0 + d1 * e1 + d2 * e2;
  const c: number = e0 * e0 + e1 * e1 + e2 * e2;
  const r: number = s / c;
  for (let i: number = 0; i < 3; ++i) {
    const di: number = i === 0 ? d0 : i === 1 ? d1 : d2;
    const ei: number = i === 0 ? e0 : i === 1 ? e1 : e2;
    const alongD: number = 2 * (di - r * ei);
    const alongE: number = -r * alongD;
    for (let k: number = 0; k < 3; ++k)
      gradient[3 * k + i] = separation[k]! * alongD + edge[k]! * alongE;
  }
  if (hessian) {
    for (let i: number = 0; i < 3; ++i) {
      const di: number = i === 0 ? d0 : i === 1 ? d1 : d2;
      const ei: number = i === 0 ? e0 : i === 1 ? e1 : e2;
      for (let j: number = 0; j < 3; ++j) {
        const same: number = i === j ? 2 : 0;
        const dj: number = j === 0 ? d0 : j === 1 ? d1 : d2;
        const ej: number = j === 0 ? e0 : j === 1 ? e1 : e2;
        const ss: number = same - 2 * ei * ej / c;
        const se: number = -2 * ei * dj / c - r * same + 4 * r * ei * ej / c;
        const es: number = -2 * di * ej / c - r * same + 4 * r * ei * ej / c;
        const ee: number = r * r * same +
          (-2 * di * dj + 4 * r * (di * ej + ei * dj) - 8 * r * r * ei * ej) / c;
        for (let k: number = 0; k < 3; ++k)
          for (let l: number = 0; l < 3; ++l)
            hessian[9 * (3 * k + i) + 3 * l + j] =
              separation[k]! * separation[l]! * ss +
              separation[k]! * edge[l]! * se +
              edge[k]! * separation[l]! * es +
              edge[k]! * edge[l]! * ee;
      }
    }
  }
  const nx: number = e1 * d2 - e2 * d1;
  const ny: number = e2 * d0 - e0 * d2;
  const nz: number = e0 * d1 - e1 * d0;
  return (nx * nx + ny * ny + nz * nz) / c;
}

function differentiateHeight(
  y: Float64Array,
  gradient: Float64Array,
  hessian: Float64Array | null,
  scratch?: Float64Array,
): number {
  const buffer: Float64Array = scratch ?? new Float64Array(18);
  const slope: Float64Array = buffer.subarray(0, 9);
  const height: Float64Array = buffer.subarray(9, 18);
  const c: number = differentiateGarmentCross(y, slope, hessian);
  for (let i: number = 0; i < 3; ++i) {
    const j: number = (i + 1) % 3;
    const k: number = (i + 2) % 3;
    height[i] = y[3 + j]! * y[6 + k]! - y[3 + k]! * y[6 + j]!;
    height[3 + i] = y[6 + j]! * y[k]! - y[6 + k]! * y[j]!;
    height[6 + i] = y[j]! * y[3 + k]! - y[k]! * y[3 + j]!;
  }
  const a: number = height[6]! * y[6]! + height[7]! * y[7]! + height[8]! * y[8]!;
  const r: number = a / c;
  for (let i: number = 0; i < 9; ++i)
    gradient[i] = r * (2 * height[i]! - r * slope[i]!);
  if (!hessian) return r * a;
  for (let i: number = 0; i < 9; ++i)
    for (let j: number = 0; j < 9; ++j)
      hessian[9 * i + j] = -r * r * hessian[9 * i + j]! +
        2 * (height[i]! - r * slope[i]!) * (height[j]! - r * slope[j]!) / c;
  // The second derivative of the height is the cross product matrix of
  // the remaining vector between each pair of vectors.
  for (let i: number = 0; i < 3; ++i) {
    const j: number = (i + 1) % 3;
    const k: number = (i + 2) % 3;
    addCross(hessian, 0, 3, j, k, -2 * r * y[6 + i]!);
    addCross(hessian, 0, 6, j, k, 2 * r * y[3 + i]!);
    addCross(hessian, 3, 6, j, k, -2 * r * y[i]!);
  }
  return r * a;
}

/** Add one component of a cross product matrix and its transpose. */
function addCross(
  hessian: Float64Array, row: number, column: number,
  j: number, k: number, value: number,
): void {
  hessian[9 * (row + k) + column + j]! += value;
  hessian[9 * (row + j) + column + k]! -= value;
  hessian[9 * (column + j) + row + k]! += value;
  hessian[9 * (column + k) + row + j]! -= value;
}
