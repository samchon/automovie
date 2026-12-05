import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanStageBladeFootwork,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";

/**
 * One performer's preparation, marks, blade and target.
 */
export interface IHumanStagePisteActor {
  /**
   * Chain that prepares the performer on its opening mark, the blade taken in
   * hand.
   */
  chain: AutoMovieMotionHumanChainCore;

  /**
   * Direction of the mark shift from the performer's heading on its opening
   * mark.
   */
  direction: IAutoMovieMotionHumanStageBladeFootwork.Direction;

  /**
   * Forward lead, or the lead read by the footwork law when omitted.
   */
  lead?: AutoMovieHumanSide;

  /**
   * Positive horizontal distance the performer's approach covers to its
   * lunging mark, in metres, in advances of at most `ADVANCE`.
   */
  distance: number;

  /**
   * The held blade's prop subject.
   */
  blade: string;

  /**
   * Where this performer's attack or reply lands on the other: a body region
   * for fencing, a struck point of the worn armour for kendo.
   */
  target: IAutoMovieMotionTarget;
}
