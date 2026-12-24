import type * as THREE from "three";

/**
 * Whether the linear part of a transform cannot be told from a singular one.
 *
 * A 3 x 3 determinant is a sum of six products. Evaluated in floating point it
 * is wrong by at most `5 u P`, where `u` is the unit roundoff and `P` the sum
 * of the absolute values of those products, and an error of `u` in each stored
 * entry adds `3 u P`. At `|det| <= 8 u P` the true determinant may be zero.
 * Both sides grow alike when a row or a column is scaled, so the answer does
 * not depend on the size of the model or on the unit of length.
 *
 * @reference N. J. Higham, Accuracy and Stability of Numerical Algorithms,
 *   2nd ed., SIAM 2002, section 3.1: the forward error of a sum of products.
 */
export function isSingularTransform(
  matrix: THREE.Matrix3 | THREE.Matrix4,
): boolean {
  const e: readonly number[] = matrix.elements;
  // Matrices are stored by columns, with a fourth row only in the larger one.
  const stride: number = e.length === 9 ? 3 : 4;
  const a: number = e[0]!;
  const b: number = e[1]!;
  const c: number = e[2]!;
  const d: number = e[stride]!;
  const f: number = e[stride + 1]!;
  const g: number = e[stride + 2]!;
  const h: number = e[2 * stride]!;
  const i: number = e[2 * stride + 1]!;
  const j: number = e[2 * stride + 2]!;
  const determinant: number =
    a * (f * j - g * i) - b * (d * j - g * h) + c * (d * i - f * h);
  const products: number =
    Math.abs(a) * (Math.abs(f * j) + Math.abs(g * i)) +
    Math.abs(b) * (Math.abs(d * j) + Math.abs(g * h)) +
    Math.abs(c) * (Math.abs(d * i) + Math.abs(f * h));
  // `Number.EPSILON` is 2 u.
  return Math.abs(determinant) <= 4 * Number.EPSILON * products;
}
