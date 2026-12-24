import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { reachLength } from "../play/reachLength";

/**
 * The phase of a hand on its way to a place.
 *
 * It lasts the authored seconds, or as long as the performer takes for the way the
 * compiler measures.
 */
export function handWay(
  props: handWay.IProps,
): IAutoMovieMotionHumanPhases.IPhase<string> {
  const { name, side, to, surface = "grip", seconds } = props;
  return {
    name,
    event: false,
    ...(seconds === undefined ? {} : { fixed: true }),
    length: reachLength(seconds, {
      type: "transport",
      reach: AutoMovieMotionHumanReach.travel({
        limb: side === "left" ? "leftArm" : "rightArm",
        side,
        target: to,
        effector: { type: "hand", side, surface },
      }),
    }),
  };
}

/** Companion types of {@link handWay}. */
export namespace handWay {
  export interface IProps {
    /** The instant the hand leaves. */
    readonly name: string;

    readonly side: AutoMovieHumanSide;

    /** Where it goes. */
    readonly to: IAutoMovieMotionFrameTarget;

    /** What of the hand arrives there; the grip when absent. */
    readonly surface?: IAutoMovieMotionHumanEffectorHand["surface"];

    /**
     * Seconds on the way; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds?: number;
  }
}
