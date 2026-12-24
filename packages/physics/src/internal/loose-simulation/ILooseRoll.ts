import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseSpot } from "./ILooseSpot";

/** What holds back a body that rolls on another one. */
export interface ILooseRoll {
  /** The pair. */
  readonly meet: ILooseMeet;

  /** Newton metres on the first solid. The second one gets the opposite. */
  readonly moment: readonly [number, number, number];

  /** Middle of the push, metres in the world. */
  readonly place: readonly [number, number, number];

  /** What both keep of it: by how much the first has turned without rolling on. */
  readonly spot: ILooseSpot;
}
