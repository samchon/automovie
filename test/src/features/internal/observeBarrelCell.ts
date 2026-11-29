import type { IAutoMovieModelPart } from "@automovie/interface";

/**
 * Measure a quadruped's barrel cell from its own vertices, in its part frame:
 * the axis along +Y, the lateral semi-axis along X and the dorsoventral along
 * Z.
 *
 * The barrel is the convex hull of elliptic rings, so its widest vertices on
 * either axis give the two semi-axes, and the vertices at the full lateral
 * semi-axis lie on the two cylinder rims, whose distance is the axis's length.
 * The reading uses only the part's geometry, never the producer's section
 * arithmetic.
 *
 * @param part A trunk or hindquarters part.
 * @returns The measured semi-axes and axis length, metres, or null when the
 *   part draws no mesh.
 * @evidence contracts/development/testing.md#independent-expectations Semi-axes and length come from the drawn vertices, not from the producer's barrel helper.
 */
export function observeBarrelCell(
  part: IAutoMovieModelPart,
): observeBarrelCell.IBarrel | null {
  if (part.geometry.type !== "mesh") return null;
  const positions: readonly number[] = part.geometry.mesh.positions;
  let halfWidth: number = 0;
  let halfDepth: number = 0;
  for (let i: number = 0; i < positions.length; i += 3) {
    halfWidth = Math.max(halfWidth, Math.abs(positions[i]!));
    halfDepth = Math.max(halfDepth, Math.abs(positions[i + 2]!));
  }
  let rim: number = 0;
  for (let i: number = 0; i < positions.length; i += 3)
    if (Math.abs(positions[i]!) === halfWidth)
      rim = Math.max(rim, Math.abs(positions[i + 1]!));
  return { halfWidth, halfDepth, length: 2 * rim };
}

/** The barrel cell's measured shape and the independent girth check. */
export namespace observeBarrelCell {
  /** A barrel measured from its cell. */
  export interface IBarrel {
    /** The lateral semi-axis, metres. */
    halfWidth: number;

    /** The dorsoventral semi-axis, metres. */
    halfDepth: number;

    /** The axis's length between the rounded ends' centres, metres. */
    length: number;
  }

  /**
   * An ellipse's perimeter by the Gauss-Kummer series, summed until its terms
   * vanish: an independent check of a girth, not the producer's approximation.
   *
   * @param a One semi-axis, metres.
   * @param b The other, metres.
   * @returns The perimeter, metres.
   */
  export function perimeter(a: number, b: number): number {
    const h: number = ((a - b) / (a + b)) ** 2;
    let sum: number = 1;
    let coefficient: number = 1;
    let power: number = 1;
    for (let n: number = 1; n < 64; n++) {
      coefficient *= (1.5 - n) / n;
      power *= h;
      sum += coefficient * coefficient * power;
    }
    return Math.PI * (a + b) * sum;
  }
}
