/** Two triangles of a sheet with a side between them. */
export interface ILooseFold {
  /** Both ends of the side, then the corner across from it on either triangle. Numbers in the part. */
  readonly points: readonly [number, number, number, number];

  /** Radians by which both are folded without strain. */
  readonly angle: number;
}
