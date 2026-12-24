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
    const shoulder: IAutoMovieMotionFrameTarget = {
      type: "link",
      link: `${side}UpperArm`,
    };
    return toward({
      type: "proportional",
      of: { type: "root" },
      x: {
        from: shoulder,
        shares: { upperArm: side === "left" ? outward : -outward },
      },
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

  /** The inputs of {@link crossed}. */
  export interface ICrossed<
    Instant extends string,
  > extends IAutoMovieMotionHumanBend.ICrossed<Instant> {
    /** The arm whose forearm lies on the other one. */
    over: AutoMovieHumanSide;

    /**
     * How far above the other elbow each palm lies on the front of that upper arm,
     * in lengths of the performer's hand.
     *
     * @minimum 0
     */
    above: Readonly<Record<AutoMovieHumanSide, number>>;

    /** Where each elbow points, as {@link arm} takes it. */
    elbows: Readonly<Record<AutoMovieHumanSide, {
      readonly height: "hips" | "shoulder";
      readonly outward: number;
      readonly forward: number;
    }>>;
  }

  /**
   * Fold both arms across the chest, one forearm over the other.
   *
   * Each palm lies on the front of the other upper arm.
   *
   * @param props The upper arm, the palms' places, the elbows, and when the arms
   *   are folded, part and are back at rest.
   * @returns The reach of both arms.
   * @todo Waits for a closed loop: two arms of one body whose goals lie on each
   *   other, and a contact of one forearm on the other (`rests`). The engine
   *   refuses both today. Two contacts between surfaces then replace the `rests`
   *   and the elbows.
   */
  export function crossed<Instant extends string>(
    props: ICrossed<Instant>,
  ): IAutoMovieMotionHumanPartReachBoth<Instant> {
    return {
      type: "reachBoth",
      props: { left: arm("left"), right: arm("right") },
    };

    function arm(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanPartReachArm<Instant>["props"] {
      const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
      const { height, outward, forward } = props.elbows[side];
      return {
        side,
        elbow: AutoMovieMotionHumanBend.arm(side, height, outward, forward),
        ...(props.over === side ? { rests: [{ part: "lowerArm", on: `${other}LowerArm` }] } : {}),
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: {
                type: "place",
                name: "segmentSkin",
                bone: `${other}UpperArm`,
                child: `${other}LowerArm`,
                outward: { x: 0, y: 0, z: 1 },
                inset: props.above[side],
              },
              align: "contact",
              track: "live",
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
