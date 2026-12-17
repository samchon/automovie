import type {
  IAutoMovieMotionHumanPartTrunkCrouch,
  IAutoMovieMotionHumanPartTrunkHead,
  IAutoMovieMotionHumanPartTrunkLean,
  IAutoMovieMotionHumanPartTrunkTurn,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

/**
 * Declares how the trunk moves over planted feet.
 *
 * Each function returns one operation of a composition. Its instants are those
 * of the clock it is bound on. The planted legs keep their feet throughout, and
 * a part's `prepares` instant opens it early by the performer's postural lead.
 *
 * Hold the centre of mass over the feet under a limb held out with
 * `AutoMovieMotionHumanBalance.keep`. Carry a body off its feet with
 * `AutoMovieMotionHumanPose.root`.
 */
export namespace AutoMovieMotionHumanTrunk {
  /**
   * Lean the trunk along a direction, or as little as keeps goals within reach.
   *
   * Give `toward` with `angle` for a stated lean, `toward` with `shift` for a
   * weight shift with the trunk upright, and `within` for the goals the lean
   * must keep within reach.
   *
   * @param props The interval, the direction and angle, how pelvis and spine
   *   share the lean, and the goals kept within reach.
   * @returns The lean.
   */
  export function lean<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrunk.ILean<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTrunkLean<Instant> {
    return { type: "trunkLean", props };
  }

  /**
   * Bow from the hips with the legs and the spine held.
   *
   * @param props The interval, the forward pitch in degrees and the hips'
   *   travel back in metres.
   * @returns The bow, a forward lean about the hip joints alone.
   */
  export function bow<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrunk.IBow<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTrunkLean<Instant> {
    const { back, ...lean }: typeof props = props;
    return {
      type: "trunkLean",
      props: {
        ...lean,
        toward: { type: "heading", azimuth: 0 },
        share: "hips",
        ...(back === undefined ? {} : { shift: -back }),
      },
    };
  }

  /**
   * Turn the trunk about the vertical by a yaw, or toward a target.
   *
   * @param props The interval, the yaw or target, and whether the head keeps
   *   facing where it did.
   * @returns The turn.
   */
  export function turn<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrunk.ITurn<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTrunkTurn<Instant> {
    return { type: "trunkTurn", props };
  }

  /**
   * Sink the hips into the knees with the trunk inclined over them.
   *
   * Give the depth as a knee flexion so one depth fits every body (about 100
   * degrees for a parallel squat and 150 for a deep one, Escamilla 2001), or in
   * metres when the height matters.
   *
   * @param props The interval, the depth, the inclination in degrees and the
   *   planted legs.
   * @returns The crouch.
   */
  export function crouch<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrunk.ICrouch<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTrunkCrouch<Instant> {
    return { type: "trunkCrouch", props };
  }

  /**
   * Bring a point of the head onto a goal: a kiss, a chin on a shoulder.
   *
   * @param props The head point and its goal, the instants it leaves, meets,
   *   holds and returns, and what else of the body may help.
   * @returns The head's contact.
   */
  export function head<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrunk.IHead<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTrunkHead<Instant> {
    return { type: "trunkHead", props };
  }
}
