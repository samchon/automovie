/** The planes that the samples of a cloth are pushed off, one for each sample. */
export interface IGarmentWall {
  /** Unit normal out of the surface, and the distance of the plane along it from the origin. */
  readonly planes: Float64Array;

  /** Whether the sample is near enough to the surface to touch it. */
  readonly on: Uint8Array;

  /** Distance in metres that the sample keeps from its plane. */
  readonly gaps: Float64Array;
}
