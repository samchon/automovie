import type { ILooseMeet } from "./ILooseMeet";

/** An impact of two solids at one point. */
export interface ILooseStrike {
  /** The pair. */
  readonly meet: ILooseMeet;

  /** Where, metres in the world. */
  readonly place: readonly [number, number, number];

  /** Unit direction from the first to the second. */
  readonly normal: readonly [number, number, number];

  /** Metres per second of the first against the second there before it. */
  readonly approach: readonly [number, number, number];

  /** Newton seconds on the second solid. */
  readonly impulse: readonly [number, number, number];
}
