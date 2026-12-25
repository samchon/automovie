/** How a triangle is strained, and how its corners change that. */
export interface ILooseStrained {
  /** Where both threads lead, as `drawFacet` tells it. */
  readonly ways: Float64Array;

  /** Strain along the first thread, across it, and shear, without the part that stays. */
  readonly values: Float64Array;

  /** By how much each of the three grows with each metre of each corner, nine numbers each. */
  readonly moves: Float64Array;
}
