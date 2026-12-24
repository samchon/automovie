/** One point in a cut's plane where the contours of two layers cross. */
export interface ISectionCrossing {
  /** Order of the two layers, the smaller first. */
  readonly layers: readonly [number, number];

  /** The point in the plane's coordinates, metres. */
  readonly point: readonly [number, number];
}
