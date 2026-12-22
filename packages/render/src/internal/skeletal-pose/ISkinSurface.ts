/** What one pose did to a skin's rest surface, in source vertex order. */
export interface ISkinSurface {
  /**
   * Six numbers per vertex of the correctives' reach: the rest displacement in
   * `unit`s, then the unit normal in 32,767ths. Empty on a skin without
   * correctives.
   */
  readonly corrected: Int16Array;

  /** Metres of one step of a corrected displacement. */
  readonly unit: number;

  /** Source vertices that the contact or the strain moved. */
  readonly vertices: Int32Array;

  /** Rest displacement of each entry of `vertices`, xyz. */
  readonly shifts: ArrayLike<number>;

  /** Source vertices that the strain shaded anew. */
  readonly shaded: Int32Array;

  /** Change of the rest normal of each entry of `shaded`, xyz. */
  readonly turns: Float32Array;
}
