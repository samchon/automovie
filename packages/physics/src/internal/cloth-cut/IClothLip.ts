/** A side of the cloth along a cut that has just come apart at one of its ends or both. */
export interface IClothLip {
  /** Particles of the face behind the lip. The lip runs from the first to the second. */
  readonly face: readonly [number, number, number];
  /** Whether each end of the lip has just come apart. */
  readonly parted: readonly [boolean, boolean];
}
