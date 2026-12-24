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

  /** Metres by which both overlap there in all. */
  readonly sinks: number;

  /** Metres of them by which the first gives way. */
  readonly first: number;

  /** Newtons on the first solid. The second one gets the opposite. */
  readonly force: readonly [number, number, number];

  /** Where, metres in the world. */
  readonly place: readonly [number, number, number];

  /** Unit direction from the first to the second. All 0 for what passes. */
  readonly normal: readonly [number, number, number];

  /** Metres per second of the first against the second there at the begin of the step. */
  readonly approach: readonly [number, number, number];

  /** What both keep of the point. */
  readonly spot: ILooseSpot;

  /**
   * Whether both meet here too fast for a push that only holds, so that an impact has to be
   * resolved. Matter that gives way visibly takes up the blow by itself.
   */
  readonly strikes: boolean;

  /** Whether another friction counts there from the next step on, because it let go or holds again. */
  readonly turns: boolean;
}
