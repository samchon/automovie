import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPartAdd,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

/**
 * Declares whole-body shapes, angles added over the body, and the path of a
 * body off its feet.
 *
 * Each function returns one operation of a composition. Its instants are those
 * of the clock it is bound on. Prefer the primitive that names the mechanism,
 * since it keeps contacts for you: a planted lean is
 * `AutoMovieMotionHumanTrunk.lean`, a moving hand `AutoMovieMotionHumanReach`.
 */
export namespace AutoMovieMotionHumanPose {
  /**
   * Pass through whole-body postures stated in the world, over the entry or in a
   * moving frame.
   *
   * The body stops at the first and last keys and at keys marked `stop`. With
   * `support`, whatever part is lowest rests on that surface.
   *
   * @param props The postures, the channels they write, the surface they rest
   *   on and the bone they place.
   * @returns The keyed postures.
   */
  export function keys<Instant extends string>(
    props: IAutoMovieMotionHumanPartPoseKeys.IProps<Instant>,
  ): IAutoMovieMotionHumanPartPoseKeys<Instant> {
    return { type: "poseKeys", props };
  }

  /**
   * Pass through body shapes stated over the entry, with or without supports.
   *
   * `support` decides which of the two it is. With it the shapes are what the
   * body strives for over its contacts; declare that as the action's base, and
   * carry a load in the same action with `AutoMovieMotionHumanCustody.carry`.
   * Without it nothing bears the body, so each shape states its joints and its
   * lift over the entry root.
   *
   * @param props The shapes and the contacts that bear the body, if any do.
   * @returns The supported body, or the shapes alone when nothing bears them.
   */
  export function exercise<Instant extends string>(
    props: ISupportedExercise<Instant>,
  ): IAutoMovieMotionHumanPartSupport<Instant>;
  export function exercise<Instant extends string>(
    props: IFreeExercise<Instant>,
  ): IAutoMovieMotionHumanPartPoseKeys<Instant>;
  export function exercise<Instant extends string>(
    props: ISupportedExercise<Instant> | IFreeExercise<Instant>,
  ):
    | IAutoMovieMotionHumanPartSupport<Instant>
    | IAutoMovieMotionHumanPartPoseKeys<Instant> {
    if (props.support !== undefined)
      return { type: "support", props: { ...props.support, keys: props.keys } };
    return {
      type: "poseKeys",
      props: {
        frame: "entry",
        keys: props.keys.map(({ time, posture: { lift, ...shape }, stop }) => ({
          time,
          lift,
          stop,
          posture: { ...shape, root: { x: 0, y: 0, z: 0 }, limbs: {} },
        })),
      },
    };
  }

  /** Shapes a body strives for over the contacts that bear it. */
  export type ISupportedExercise<Instant extends string = IAutoMovieMotionHumanPhases.Instant> =
    IAutoMovieMotionHumanPose.IExercise<Instant> & Required<Pick<IAutoMovieMotionHumanPose.IExercise<Instant>, "support">>;

  /** Shapes a body that nothing bears passes through, each with its lift over the entry. */
  export interface IFreeExercise<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The shapes in increasing time, at least two. */
    keys: readonly (Omit<IAutoMovieMotionHumanPose.IExercise<Instant>["keys"][number], "posture"> & {
      posture: IAutoMovieMotionHumanExerciseKey.IKey;
    })[];

    /** Nothing bears the body. */
    support?: undefined;
  }

  /**
   * Add joint angles over whatever the body already does: a startle, a flinch.
   *
   * @param props The interval and the added clinical angles in degrees, each
   *   fixed or a range read at the performer's skill.
   * @returns The added angles.
   */
  export function add<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPose.IAdd<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartAdd<Instant> {
    return { type: "add", props };
  }

  /**
   * Carry the root through placements with no foot planted: a fall, a tip.
   *
   * Other parts drive the joints. Give a somersault or a twist as the posture's
   * whole-body `rotation`.
   *
   * @param props The postures whose roots are kept, with a velocity where the
   *   body is pushed, and the frame they are stated in.
   * @returns The root's path.
   */
  export function root<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPartPoseKeys.IProps<Instant>, "channels">,
  ): IAutoMovieMotionHumanPartPoseKeys<Instant> {
    return { type: "poseKeys", props: { ...props, channels: ["root"] } };
  }
}
