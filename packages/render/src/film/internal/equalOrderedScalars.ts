/*
 * Compare two ordered lists of scalars by value, such as speaker-label lists
 * `["front-left", "front-right"]`: equal when they have the same length and
 * every position holds the same scalar by `Object.is`, so the scalar's type
 * counts, `NaN` equals `NaN` and `+0` differs from `-0`.
 */
export function equalOrderedScalars(
  left: readonly equalOrderedScalars.Scalar[],
  right: readonly equalOrderedScalars.Scalar[],
): boolean {
  return (
    left.length === right.length &&
    left.every((value: equalOrderedScalars.Scalar, at: number): boolean =>
      Object.is(value, right[at]),
    )
  );
}

/** Named shapes and data of `equalOrderedScalars`. */
export namespace equalOrderedScalars {
  /*
   * One comparable leaf: a WAVE speaker label or a downmix matrix coefficient.
   * Keeping records out of the leaf type keeps them out of the comparison at
   * compile time.
   */
  export type Scalar = number | string;
}
