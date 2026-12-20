import { differentiateGarmentCross } from "./differentiateGarmentCross";
import { garmentPairShapes } from "./garmentPairShapes";

const d: Float64Array = new Float64Array(3);
const e: Float64Array = new Float64Array(3);
const slope: Float64Array = new Float64Array(9);
const height: Float64Array = new Float64Array(9);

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
): number {
  const { separation, edge } =
    (edges ? garmentPairShapes.edges : garmentPairShapes.point)[type]!;
  if (!separation) return differentiateHeight(y, gradient, hessian);
  gradient.fill(0);
  if (hessian) hessian.fill(0);
  for (let axis: number = 0; axis < 3; ++axis) {
    d[axis] = separation[0] * y[axis]! + separation[1] * y[3 + axis]! +
      separation[2] * y[6 + axis]!;
    if (edge)
      e[axis] = edge[0] * y[axis]! + edge[1] * y[3 + axis]! +
        edge[2] * y[6 + axis]!;
  }
  const dd: number = d[0]! * d[0]! + d[1]! * d[1]! + d[2]! * d[2]!;
  if (!edge) {
    for (let k: number = 0; k < 3; ++k) {
      const coefficient: number = 2 * separation[k]!;
      gradient[3 * k] = coefficient * d[0]!;
      gradient[3 * k + 1] = coefficient * d[1]!;
      gradient[3 * k + 2] = coefficient * d[2]!;
    }
    if (hessian)
      for (let k: number = 0; k < 3; ++k)
        for (let axis: number = 0; axis < 3; ++axis)
          for (let l: number = 0; l < 3; ++l)
            hessian[9 * (3 * k + axis) + 3 * l + axis] =
              2 * separation[k]! * separation[l]!;
    return dd;
  }
  const s: number = d[0]! * e[0]! + d[1]! * e[1]! + d[2]! * e[2]!;
  const c: number = e[0]! * e[0]! + e[1]! * e[1]! + e[2]! * e[2]!;
  const r: number = s / c;
  for (let i: number = 0; i < 3; ++i) {
    const alongD: number = 2 * (d[i]! - r * e[i]!);
    const alongE: number = -r * alongD;
    for (let k: number = 0; k < 3; ++k)
      gradient[3 * k + i] = separation[k]! * alongD + edge[k]! * alongE;
  }
  if (hessian) {
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j) {
        const same: number = i === j ? 2 : 0;
        const di: number = d[i]!, dj: number = d[j]!;
        const ei: number = e[i]!, ej: number = e[j]!;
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
  const nx: number = e[1]! * d[2]! - e[2]! * d[1]!;
  const ny: number = e[2]! * d[0]! - e[0]! * d[2]!;
  const nz: number = e[0]! * d[1]! - e[1]! * d[0]!;
  return (nx * nx + ny * ny + nz * nz) / c;
}

function differentiateHeight(
  y: Float64Array,
  gradient: Float64Array,
  hessian: Float64Array | null,
): number {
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
