/** A proposed joint pose at an intermediate knot of one pickup. */
export interface IPickUpDigitSample {
  /** Interpolated thumb and index coordinates in clinical degrees. */
  angles: readonly number[];
  /** Maximum aperture error in metres. Clearance minima still apply in full. */
  tolerance: number;
}
