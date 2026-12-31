/** The way from the origin of a root to the place of a push, in two states of the root. */
export interface ILeverGap {
  /** Its greatest length, metres. */
  readonly arm: number;

  /** How far it differs, metres. */
  readonly shift: number;
}
