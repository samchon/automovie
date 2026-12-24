/** Expression sink supplied by imported runtimes such as VRM managers. */
export interface IAutoMovieRenderExpressionTarget {
  /** Set one normalized expression channel or preset to a weight in `[0, 1]`. */
  setExpressionValue: (name: string, weight: number) => void;

  /**
   * The names that change something here. Absent, every name is handed over and no
   * channel of a motion counts as shown by this sink.
   */
  readonly names?: ReadonlySet<string>;
}
