/** A loose part that comes apart. */
export interface ILooseSevering {
  /** Second. */
  readonly second: number;

  /** Number of the matter. */
  readonly matter: number;

  /** Number of the statement, or -1 for a tear. */
  readonly statement: number;

  /** Where, metres in the world. */
  readonly place: readonly [number, number, number];
}
