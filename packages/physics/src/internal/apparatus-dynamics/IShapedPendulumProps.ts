import type { IHangingShape } from "./IHangingShape";

/** A body that changes its shape while it swings from a fixed level axis. */
export interface IShapedPendulumProps {
  /** Seconds of the entered state. */
  readonly start: number;

  /** Seconds of the last state wanted, after `start`. */
  readonly end: number;

  /** Radians of the body's own downward axis from straight below, at `start`. */
  readonly angle: number;

  /** Radians per second of that axis at `start`, with the shape's speed at that instant. */
  readonly rate: number;

  /** Seconds between `start` and `end`, ascending, where the shape's speed jumps. */
  readonly knots: readonly number[];

  /**
   * The body's mass in its shape at a time.
   *
   * @param second A second within `start` and `end`.
   * @param left Whether to read the limit from before, at a knot.
   */
  shape(second: number, left: boolean): IHangingShape;
}
