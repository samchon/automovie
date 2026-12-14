import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { type ISupportContactPlaced } from "./ISupportContactPlaced";
import type { SupportFloorLaid } from "./SupportFloorLaid";
import type { SupportStepLocated } from "./SupportStepLocated";
import type { SupportStepPreferred } from "./SupportStepPreferred";

/**
 * One step of the support sequence.
 */
export interface ISupportStepProps {
  /**
   * The stance's index.
   */
  index: number;

  /**
   * The posture of the key before, the step's start.
   */
  before: IAutoMovieMotionHumanPosture;

  /**
   * The floor places laid so far.
   */
  laid: SupportFloorLaid;

  /**
   * The contacts that set down anew.
   */
  moved: readonly ISupportContactPlaced[];

  /**
   * The contact a moved one leaves.
   */
  from: (contact: ISupportContactPlaced) => ISupportContactPlaced;

  /**
   * The contacts that bear through the step.
   */
  kept: readonly ISupportContactPlaced[];

  /**
   * The stance's new contacts.
   */
  added: readonly ISupportContactPlaced[];

  /**
   * The stance it arrives at.
   */
  stance: IAutoMovieMotionHumanSupport.IStance;

  /**
   * The places of the key before.
   */
  old: SupportStepLocated;

  /**
   * The places of the arriving stance.
   */
  located: SupportStepLocated;

  /**
   * The preferred posture over a key of the stance the step leaves, and of the
   * one it arrives at, by their places.
   */
  leaving: SupportStepPreferred;
  arriving: SupportStepPreferred;

  /**
   * Seconds since the start at the step's start.
   */
  time: number;

  /**
   * The move's seconds.
   */
  move: number;

  /**
   * An earlier solved posture of the arriving stance's named preference,
   * when this stance re-enters a posture already closed in the same plan.
   */
  repeated?: IAutoMovieMotionHumanPosture;

  /**
   * Within-plan lift-key deduplication table scoped to the owning
   * `planSupport` call frame and discarded before returning.
   */
  solvedLifts?: Map<string, IAutoMovieMotionHumanPosture>;
}
