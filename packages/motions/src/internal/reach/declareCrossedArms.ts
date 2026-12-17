import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

/**
 * Lay each palm on the front of the other upper arm, the right one down at the
 * left elbow and the left one halfway up the right arm, so that the right
 * forearm lies over the left (provisional: no study measures folded arms).
 */
export function declareCrossedArms<Instant extends string>(
  props: IAutoMovieMotionHumanBend.ICrossed<Instant>,
): IAutoMovieMotionHumanPartReachBoth<Instant> {
  return {
    type: "reachBoth",
    props: {
      left: arm("left", "rightUpperArm", 0.5),
      right: {
        ...arm("right", "leftUpperArm", 1),
        rests: [{ part: "lowerArm", on: "leftLowerArm" }],
      },
    },
  };

  function arm(
    side: AutoMovieHumanSide,
    link: string,
    share: number,
  ): Omit<IAutoMovieMotionHumanReach.IArm<Instant>, "phases"> {
    return {
      side,
      elbow: { type: "preset", preset: "folded" },
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "hand", side, surface: "palm" },
            target: { type: "segment", link, share, face: "front" },
            align: "contact",
          },
          start: props.folded,
          ...(props.part === undefined ? {} : { end: props.part }),
        },
      ],
      ...(props.back === undefined ? {} : { back: props.back }),
    };
  }
}
