import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanReachForearmLevel,
  IAutoMovieMotionHumanReachLevel,
  IAutoMovieMotionHumanReachPole,
  IAutoMovieMotionHumanReachPreset,
  IAutoMovieMotionHumanReachStrain,
} from "@automovie/interface";

/**
 * States where an elbow or a knee bends.
 *
 * A goal places the hand or the foot and leaves the middle joint free to turn
 * about the limb. Give one of these as the `elbow` or the `knee` of a reach. The
 * compiler keeps the joint within its range and the limb off the body.
 */
export namespace AutoMovieMotionHumanBend {
  /**
   * Bend the elbow as a named pose holds it, such as `akimbo` for a hand on the
   * hip.
   *
   * @param preset The elbow's place beside the trunk.
   * @returns The bend.
   */
  export function arm(
    preset: IAutoMovieMotionHumanBend.Arm,
  ): IAutoMovieMotionHumanReachPreset {
    return { type: "preset", preset };
  }

  /**
   * Bend the joint toward a frame, read as the action goes on.
   *
   * @param target The frame whose origin the joint bends toward.
   * @returns The bend.
   */
  export function toward(
    target: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionHumanReachPole {
    return { type: "pole", target };
  }

  /**
   * Bend the elbow where the hand's goal strains the arm least.
   *
   * @returns The bend.
   */
  export function solve(): IAutoMovieMotionHumanReachStrain {
    return { type: "strain" };
  }

  /**
   * Hold the upper arm level, as a salute and a toast do.
   *
   * @returns The bend.
   */
  export function level(): IAutoMovieMotionHumanReachLevel {
    return { type: "level" };
  }

  /**
   * Hold the forearm level with the elbow out, as a sculler draws the handles
   * past the trunk (Nolte, Rowing Faster, 2nd ed., 2011).
   *
   * @returns The bend.
   */
  export function forearmLevel(): IAutoMovieMotionHumanReachForearmLevel {
    return { type: "forearmLevel" };
  }

  /**
   * Fold both arms across the chest, the right forearm over the left.
   *
   * @param props When the arms are folded, when they part and when they are
   *   back at rest.
   * @returns The reach of both arms.
   */
  export function crossed<Instant extends string>(
    props: IAutoMovieMotionHumanBend.ICrossed<Instant> & {
      /** Each palm's contact along the opposing upper arm, shoulder to elbow. */
      shares: Readonly<Record<AutoMovieHumanSide, number>>;
    },
  ): IAutoMovieMotionHumanPartReachBoth<Instant> {
    return {
      type: "reachBoth",
      props: {
        left: arm("left", "rightUpperArm", props.shares.left),
        right: {
          ...arm("right", "leftUpperArm", props.shares.right),
          rests: [{ part: "lowerArm", on: "leftLowerArm" }],
        },
      },
    };
  
    function arm(
      side: AutoMovieHumanSide,
      link: string,
      share: number,
    ): IAutoMovieMotionHumanPartReachArm<Instant>["props"] {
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
}
