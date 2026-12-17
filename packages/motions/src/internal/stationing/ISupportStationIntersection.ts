/** A crossing or a fixture contact within one refinement step of the bound. */
export interface ISupportStationIntersection {
  /** The body segment. */
  a: string;

  /** The other body segment, or the fixture's subject. */
  b: string;

  /** How deep they pass into each other, metres. */
  depth: number;

  /** The sample passes but has little room for interpolation error. */
  near?: true;
}
