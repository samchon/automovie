/** Where a point lies beside a led solid at one second, in the axes of the solid. */
export interface ILoosePointSide {
  readonly second: number;

  /** Lower bound of its distance, metres. */
  readonly near: number;

  /** Whether that is the distance itself, so that the normal belongs to it. */
  readonly exact: boolean;
  readonly at: readonly [number, number, number];
  readonly normal: readonly [number, number, number];
}
