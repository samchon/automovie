import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseSpot } from "./ILooseSpot";

/** What two solids do to each other at one point at the end of a step. */
export interface ILooseHit {
  /** The pair. */
  readonly meet: ILooseMeet;

  /**
   * Metres by which both overlap there beyond what pushes nothing, or by which a stuck place gave
   * way. Behind a measured layer it is what the firm part gives.
   */
  readonly depth: number;

  /** Newtons on the first solid. The second one gets the opposite. */
  readonly force: readonly [number, number, number];

  /** Where, metres in the world. */
  readonly place: readonly [number, number, number];

  /** Unit direction from the first to the second. */
  readonly normal: readonly [number, number, number];

  /** What both keep of the point. */
  readonly spot: ILooseSpot;

  /**
   * Whether both meet here too fast for a push that only holds, so that an impact has to be
   * resolved.
   */
  readonly strikes: boolean;
}
