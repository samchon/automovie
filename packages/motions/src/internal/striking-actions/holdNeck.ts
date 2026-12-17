import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/** Take a partner's neck between both palms and let it go. */
export function holdNeck<Instant extends string>(props: {
  partner: string;
  start: Instant;
  time: Instant;
  holdEnd: Instant;
  end: Instant;
}): IAutoMovieMotionHumanOperand<Instant> {
  function arm(
    side: AutoMovieHumanSide,
  ): Omit<IAutoMovieMotionHumanReach.IArm<Instant>, "phases"> {
    return {
      side,
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "hand", side, surface: "palm" },
            target: {
              type: "site",
              entity: props.partner,
              site: side === "left" ? "neckRight" : "neckLeft",
            },
            align: "contact",
            track: "live",
          },
          start: props.time,
          end: props.holdEnd,
        },
      ],
      start: props.start,
      back: props.end,
    };
  }
  return AutoMovieMotionHumanReach.both({
    left: arm("left"),
    right: arm("right"),
  });
}
