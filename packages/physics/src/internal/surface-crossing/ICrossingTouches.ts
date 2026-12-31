/** Where the errors of a pair can add or remove a crossing that changes the sides of a cut. */
export interface ICrossingTouches {
  /** The vertices of the measured surface that lie on the other one within the errors. */
  readonly touching: ReadonlySet<number>;

  /** The edges of the measured surface that pass a rim of the other one within the errors. */
  readonly passing: ReadonlySet<number>;
}
