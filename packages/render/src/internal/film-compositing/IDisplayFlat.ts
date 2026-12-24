/** A plain colour mixed into a display composite. */
export interface IDisplayFlat {
  /** Straight display bytes, red, green, blue and alpha, each in [0, 255]. */
  readonly bytes: readonly [number, number, number, number];

  /** Contribution to the composite, in [0, 1]. */
  readonly weight: number;
}
