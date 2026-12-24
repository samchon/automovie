import type { IBedState } from "./IBedState";

/** A solved bout of bounces. Every time is in seconds from the first dip. */
export interface IBedBout {
  /** Seconds until the body stands still again. */
  readonly duration: number;

  /** The flights in order. */
  readonly flights: readonly {
    readonly takeoff: number;
    readonly apex: number;
    readonly touchdown: number;

    /** Metres of the feet above the bed at rest at the apex, with straight legs. */
    readonly height: number;
  }[];

  /** The greatest crouch of the first dip, of each contact between flights and of the landing, metres. */
  readonly crouches: readonly number[];

  /**
   * The body at a time: how far its mass centre is nearer the bed at rest than
   * when it stands straight at that level, negative above; how much of that the
   * legs make; and the bed. In flight the legs bend for the next contact, and
   * the bed is at rest.
   */
  at(
    second: number,
  ): { drop: number; fall: number; crouch: number; bed: IBedState };
}
