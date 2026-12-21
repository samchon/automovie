import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanReachForearmLevel,
  IAutoMovieMotionHumanReachLevel,
  IAutoMovieMotionHumanReachPole,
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
   * Place an elbow pole relative to the shoulder in the performer's root axes.
   *
   * @param side The reaching arm.
   * @param height The joint whose height the pole follows.
   * @param outward Upper arm lengths away from the body's midline.
   * @param forward Upper arm lengths ahead of the shoulder.
   * @returns The bend.
   */
  export function arm(
    side: AutoMovieHumanSide,
    height: "hips" | "shoulder",
    outward: number,
    forward: number,
  ): IAutoMovieMotionHumanReachPole {
    const shoulder: IAutoMovieMotionFrameTarget = { type: "link", link: `${side}UpperArm` };
    return toward({
      type: "proportional",
      of: { type: "root" },
      x: { from: shoulder, shares: { upperArm: side === "left" ? outward : -outward } },
      y: { from: height === "hips" ? { type: "link", link: "hips" } : shoulder },
      z: { from: shoulder, shares: { upperArm: forward } },
    });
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
        elbow: AutoMovieMotionHumanBend.arm(side, "hips", 0, 1),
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
