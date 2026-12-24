/** Chords by name in one length unit, beside the chord that carries the scale. */
export interface IProjection {
  unit: number;
  spans: Record<string, number>;
}
