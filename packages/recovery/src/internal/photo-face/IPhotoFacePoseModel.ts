/** A pose basis prepared for the weighted affine camera fit. */
export interface IPhotoFacePoseModel {
  /** Face Mesh landmark ids in basis order. */
  ids: number[];

  /**
   * One coefficient vector per id: its weight times the inverse weighted Gram
   * matrix times its centred canonical point, in reciprocal centimetres.
   */
  coefficients: [number, number, number][];
}
