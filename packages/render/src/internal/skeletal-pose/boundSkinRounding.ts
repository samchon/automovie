import type { ISkinMatrixReach } from "./ISkinMatrixReach";
import type { ISkinMorphReach } from "./ISkinMorphReach";
import { measureSkinMatrix } from "./measureSkinMatrix";

/**
 * Bound how far the vertex shader may draw a vertex from its pose on the CPU, by counting the
 * roundings of each step.
 *
 * The unit is one binary32 step `u = 2^-23` of the length a rounding acts on. WebGL2 runs GLSL ES
 * 3.00, which rounds a sum or a product correctly in an unknown direction, so by at most `u`. A
 * quotient is off by `2.5 u`, a root by `4.5 u` and an uploaded number by `u / 2`.
 *
 * The language also lets the compiler change the work, and the count holds for each such change:
 *
 * - Sums and products are associative. In any order, `n` terms take `n - 1` sums, each at most as
 *   large as the sum of the absolute terms. So nested sums count as one, with all their terms, and
 *   a chain of matrices counts with the root of squares of each instead of its greatest stretch.
 * - A product with 2 may become a sum, whose terms then count twice.
 * - A quotient may become a product with a reciprocal, which takes `3.5 u`.
 * - A variable may be computed again for each use, so its error counts at each use.
 *
 * It may not multiply out a product with a sum, so the factors keep their place.
 *
 * What the errors follow:
 *
 * - The shader blends in the frame of the joints. The way of a joint and the matrix that leads back
 *   to the mesh therefore round by the distance of the skin from the origin of the world, though
 *   the mesh stands close to its own.
 * - The summed rotation of length `b` is off by the error of its parts and one rounding for each
 *   influence. The division by `b` enlarges both. It enlarges the error of the summed dual part
 *   likewise, but not the way that all joints share: with `A` the way of one joint and `S` the
 *   greatest difference to another, the vertex goes at most `A + S / b`.
 * - A skeleton that states its joints uploads the finished dual quaternions. A plain one leaves the
 *   shader to make them from its matrices, which takes about 25 roundings for a rotation.
 *
 * Products of two errors are left out of the count. One part in 64 covers them while the summed
 * rotation is off by at most 1/256, which `settled` states. Below that length its direction fades
 * and no bound follows.
 *
 * The count takes the weights to sum to one, dual quaternion joints to be rigid with one common
 * scale, and the shader to run in `highp`.
 *
 * @reference The Khronos Group, "The OpenGL ES Shading Language", version 3.00, document revision 6, 2016: section 4.5.1 "Range and Precision", the error of each operation; section 4.6.2 "Invariance Within a Shader", values computed again; section 5.11 "Evaluation of expressions", the permitted changes.
 */
export function boundSkinRounding(
  props: boundSkinRounding.IProps,
): boundSkinRounding.IResult {
  const { matrices, joints, dual, stated, widest, shortest, rest, morph, stored }: boundSkinRounding.IProps = props;
  if (joints === 0) return { padding: 0, settled: true };
  const bind: ISkinMatrixReach = measureSkinMatrix(matrices, 0);
  const back: ISkinMatrixReach = measureSkinMatrix(matrices, 16);
  const joint: Float64Array = new Float64Array(16);
  let norm: number = 0;
  let size: number = 0;
  let shift: number = 0;
  // The way of the first joint, and the greatest difference of another to it.
  let common: number = 0;
  let spread: number = 0;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (let i: number = 0; i < joints; ++i) {
    writeProduct(matrices, 32 + 32 * i, 48 + 32 * i, joint);
    const reach: ISkinMatrixReach = measureSkinMatrix(joint, 0);
    norm = Math.max(norm, reach.norm);
    size = Math.max(size, reach.size);
    shift = Math.max(shift, reach.shift);
    if (i === 0) {
      common = reach.shift;
      x = joint[12]!;
      y = joint[13]!;
      z = joint[14]!;
    } else {
      const dx: number = joint[12]! - x;
      const dy: number = joint[13]! - y;
      const dz: number = joint[14]! - z;
      spread = Math.max(spread, Math.sqrt(dx * dx + dy * dy + dz * dz));
    }
  }

  // The vertex at rest in the frame of the joints, without and with its morph targets: how far it
  // stands from the origin there, and the absolute terms of the sums that give its place.
  const far: number = rest + morph.way;
  const home: number = bind.norm * far + bind.shift;
  const terms: number = bind.size * far + bind.shift;

  let total: number;
  let settled: boolean = true;
  if (!dual) {
    // On its way a term meets three matrix products, its weight and one sum for each further
    // influence. Those of the texture also take a quotient of weights and its product. The way back
    // alone meets no bind and no joint.
    const steps: number = 3 * PRODUCT + widest + (widest > 4 ? QUOTIENT + 1 : 0);
    const morphError: number =
      morph.count === 0 ? 0 : (morph.count + 2) * (morph.terms + far);
    total =
      steps * back.size * (size * terms + shift) +
      (steps - 2 * PRODUCT) * back.shift +
      back.norm * norm * bind.norm * morphError;
  } else {
    const scale: number = size / Math.sqrt(3);
    const length: number = Math.max(shortest, LEAST_LENGTH);
    const turnPart: number = stated ? 0.5 : 25;
    const dualPart: number = stated ? 1.5 : 42;
    const scalePart: number = stated ? 1 : 6.5;
    const way: number = (common + spread / length) / scale;
    const homeError: number = PRODUCT * terms;

    // The direction of the unit rotation. Its length takes 6.5 roundings.
    const direction: number = (turnPart + widest) / length + 6.5 + QUOTIENT;
    settled = direction * STEP <= 1 / 256;
    const dualError: number =
      (((common + spread) / scale) * (dualPart + widest)) / (2 * length) +
      (way / 2) * direction;

    // The dual part about the place at rest: `cross(r, p)` joins it in one sum of three terms.
    const lever: number = way / 2 + home;
    const leverError: number =
      dualError + direction * home + homeError + 3 * Math.SQRT2 * home + way;

    // Twice the shift that both parts make, without its sums.
    const shiftError: number =
      2 * (direction * lever + leverError + Math.sqrt(3) * lever);

    // The way of the morph targets, turned by the blend, without its last sums.
    const moved: number = bind.norm * morph.way;
    const movedTerms: number = bind.size * morph.way;
    let turnError: number = 0;
    if (morph.count !== 0) {
      const movedError: number =
        bind.norm * (morph.count + 2.5) * (morph.terms + 2 * far) + 3.5 * movedTerms;
      turnError =
        3 * movedError +
        (4 * direction + 6 * Math.sqrt(3) + 2 * Math.SQRT2) * moved;
    }

    // One sum takes the four terms of the place at rest, twice the four of the shift and, with
    // morph targets, the three of their way and twice the two of its turn.
    const sums: number = morph.count === 0 ? 11 : 18;
    const sumError: number =
      sums *
      (terms + 2 * Math.sqrt(3) * lever + movedTerms + 2 * Math.SQRT2 * moved);
    const image: number = way + home + moved;
    total =
      scale *
        (back.norm *
          (1.5 * terms + shiftError + turnError + sumError + scalePart * image) +
          back.size * (PRODUCT + 1) * image) +
      PRODUCT * back.shift;
  }

  // The cache of the CPU is stored in binary32 too.
  const padding: number = (total + stored / 2) * STEP * (65 / 64);
  return { padding: padding < GREATEST ? padding : GREATEST, settled };
}
export namespace boundSkinRounding {
  /** The blends of one pose. */
  export interface IProps {
    /** The matrices of the pose: bind, its inverse, then the world and inverse rest of each joint. */
    readonly matrices: Float64Array;

    /** How many joints have a weight. */
    readonly joints: number;

    /** Whether the skin blends dual quaternions. */
    readonly dual: boolean;

    /** Whether the skeleton uploads finished dual quaternions. */
    readonly stated: boolean;

    /** The most influences of one vertex. */
    readonly widest: number;

    /** The least length of a blended rotation, 1 for a linear blend. */
    readonly shortest: number;

    /** Greatest distance of a vertex at rest from the origin of the mesh, metres. */
    readonly rest: number;

    /** What the live morph targets add. */
    readonly morph: ISkinMorphReach;

    /** Greatest posed coordinate that the CPU keeps in binary32, metres. */
    readonly stored: number;
  }

  /** The bound and whether it holds. */
  export interface IResult {
    /**
     * Farthest that the shader may draw a vertex from the pose, metres in the frame of the mesh. It
     * is always finite, so that a matrix can place a box grown by it.
     */
    readonly padding: number;

    /** Whether every blended rotation is long enough to keep its direction, so that the padding holds. */
    readonly settled: boolean;
  }
}

/** Multiply the affine matrices at `a` and `b` into `out`. */
function writeProduct(
  e: Float64Array,
  a: number,
  b: number,
  out: Float64Array,
): void {
  for (let column: number = 0; column < 4; ++column) {
    const x: number = e[b + 4 * column]!;
    const y: number = e[b + 4 * column + 1]!;
    const z: number = e[b + 4 * column + 2]!;
    const w: number = column === 3 ? 1 : 0;
    for (let row: number = 0; row < 3; ++row)
      out[4 * column + row] =
        e[a + row]! * x + e[a + 4 + row]! * y + e[a + 8 + row]! * z + e[a + 12 + row]! * w;
  }
}

/** One step of binary32 beside 1. */
const STEP: number = 1 / 8_388_608;

/** Steps of one row of a matrix with a point: a product, three sums, and the upload of the matrix. */
const PRODUCT: number = 4.5;

/** Steps of a quotient that the compiler makes from a reciprocal and a product. */
const QUOTIENT: number = 3.5;

/** A length below every limit of cancellation. */
const LEAST_LENGTH: number = 1 / 16_777_216;

/** A padding that stays finite under any matrix of a scene, 2^64 m. */
const GREATEST: number = 18_446_744_073_709_551_616;
