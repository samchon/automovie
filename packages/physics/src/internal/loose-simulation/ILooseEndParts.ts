import type { ILooseEndReading } from "./ILooseEndReading";
import type { ILoosePass } from "./ILoosePass";

/** What each of the others does for an end that a rule places from them. */
export interface ILooseEndParts {
  /** Where each of the others is. */
  readonly inner: readonly ILooseEndReading[];

  /** Share by which each of the others carries it. They add up to 1. */
  readonly shares: readonly number[];

  /** Where each of the others is held, metres in the world. Their mean by the shares is the end. */
  readonly seats: readonly (readonly [number, number, number])[];

  /**
   * Tell how a push reaches one of the others that has a share.
   *
   * @param ahead From the end to the place of the push, which goes with it, metres.
   */
  readonly passTo: (
    member: number,
    ahead: readonly [number, number, number],
  ) => ILoosePass;
}
