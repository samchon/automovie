/*
 * A prepared segment.
 */
export interface IHumanQuinticSegmentSegment {
  /*
   * The segment's end on its local clock, positive seconds from zero.
   */
  end: number;

  /*
   * Each coordinate's coefficients b0 to b5 on the normalised time τ = t / T,
   * in the coordinate's units.
   */
  coefficients: readonly (readonly number[])[];
}
