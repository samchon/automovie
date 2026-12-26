/** Point holds whose ends are drawn together only up to surface contact. */
export interface ILooseContactHolds {
  /** Number of the statement that keeps the surfaces apart. */
  readonly contact: number;

  /** Numbers of the holds that close up to that separation. */
  readonly statements: ReadonlySet<number>;
}
