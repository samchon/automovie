/** One face of a cloth against its flat pattern. */
export interface IGarmentFaceLimit {
  /** Particles of the corners. */
  readonly corners: readonly [number, number, number];

  /** Inverse of the flat edges from the first corner, by rows. */
  readonly inverse: readonly [number, number, number, number];

  /** Flat edges from the first corner: `x` of both, then `y` of both. */
  readonly flat: readonly [number, number, number, number];

  /** Greatest length of a material direction over its flat length. */
  readonly limit: number;
}
