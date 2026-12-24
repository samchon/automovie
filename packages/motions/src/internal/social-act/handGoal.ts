import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/**
 * One arm brings one hand surface to a place, stays there over a window and
 * returns to the entered posture, unless it stays to the end of the act.
 */
export function handGoal(
  props: handGoal.IProps,
): IAutoMovieMotionHumanOperand<string> {
  const { side, surface, target, start, end, align, touch, offset, delay, shape, stay } = props;
  return AutoMovieMotionHumanReach.arm({
    side,
    ...(stay ? {} : { back: "end" }),
    ...(shape === undefined ? {} : { shape }),
    stages: [
      {
        type: "goal",
        start,
        end,
        goal: {
          effector: { type: "hand", side, surface },
          target,
          align,
          track: "live",
          ...(offset === undefined ? {} : { offset }),
          ...(delay === undefined ? {} : { delay }),
        },
        ...(touch ? { touch: true } : {}),
      },
    ],
  });
}

/** Companion types of {@link handGoal}. */
export namespace handGoal {
  export interface IProps {
    side: AutoMovieHumanSide;
    surface: IAutoMovieMotionHumanHand.Surface;
    target: IAutoMovieMotionFrameTarget;
    start: string;
    end: string;
    /** `contact` lays the surface on the target, `frame` takes its frame. */
    align: "contact" | "frame";
    /** Require the surface to touch. */
    touch?: boolean;
    offset?: IAutoMovieRigidTransform;
    /** Seconds the hand lags the live target. */
    delay?: number;
    shape?: "point" | "flat";
    /** Keep the arm on the goal to the end of the act. */
    stay?: boolean;
  }
}
