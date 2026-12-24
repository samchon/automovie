import type { ILooseMeet } from "./ILooseMeet";

/** An impact of two solids at one point. */
export interface ILooseStrike {
  /** The pair. */
  readonly meet: ILooseMeet;

  /** Where, metres in the world. */
  readonly place: readonly [number, number, number];

  /** Newton seconds on the second solid. */
  readonly impulse: readonly [number, number, number];
}
