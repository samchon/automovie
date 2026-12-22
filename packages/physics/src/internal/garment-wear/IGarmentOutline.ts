/** The outline of a section, one corner per lane by `side` and `front`, and the way along it. */
export interface IGarmentOutline {
  readonly corners: readonly (readonly [number, number])[];
  readonly cumulative: Float64Array;
}
