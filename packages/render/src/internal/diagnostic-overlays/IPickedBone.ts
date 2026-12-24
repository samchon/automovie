/** The bone that moves a picked point most. */
export interface IPickedBone {
  /** The bone's name in its skeleton, or its number there without one. */
  readonly name: string;

  /** Its skin weight at the point, blended across the triangle, in [0, 1]. */
  readonly weight: number;
}
