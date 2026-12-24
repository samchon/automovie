import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseSpot } from "./ILooseSpot";

/** What holds back the turn of a body on another one. */
export interface ILooseRoll {
  /** The pair. */
  readonly meet: ILooseMeet;

  /** Newton metres on the first solid. The second one gets the opposite. */
  readonly moment: readonly [number, number, number];

  /** Middle of the push, metres in the world. */
  readonly place: readonly [number, number, number];

  /** What both keep of it: by how much the first has turned without going on. */
  readonly spot: ILooseSpot;

  /** Whether another friction counts from the next step on. */
  readonly turns: boolean;
}
