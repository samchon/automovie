import type {
  IAutoMovieMotionImprint,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementLegged,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionMovementSurface,
} from "@automovie/interface";

/** Locomotion and postures of any entity with a gait table. */
export namespace AutoMovieMotionLegged {
  /** A movement and the footprints it presses into its ground. */
  export interface IImprint extends Omit<IAutoMovieMotionImprint, "type" | "contacts"> {
    /** The movement whose feet press. */
    source: IAutoMovieMotionMovementLegged;

    /** Patches for stances in strictly increasing index order. */
    contacts: readonly IAutoMovieMotionImprint.IStance[];
  }

  /**
   * Plan the footfalls of a legged entity along a trajectory.
   *
   * Each stride takes the gait a cue commands, or the one the speed calls for
   * at the table's change points. A leaded gait takes the cue's lead or the
   * inside lead of the current or next turn. Where the trajectory backs, the
   * stride takes the table's backward gait. It publishes the `stride` cycle and
   * every touchdown and lift-off, so a rider or walker can time to them.
   */
  export function plan<Gait extends string, Effector extends string>(
    props: IAutoMovieMotionLegged.IProps<Gait, Effector, string>,
  ): IAutoMovieMotionMovementLegged {
    return { type: "legged", ...props };
  }

  /**
   * Move a legged entity along a trajectory with its feet planted through every
   * stance and its body fitted to the ground over them.
   *
   * The head nods about `neck`, the tail trails from `tail` and the body may
   * lean into a turn.
   */
  export function move<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(
    props: IAutoMovieMotionLegged.IMove<Gait, Effector, Link, string>,
  ): IAutoMovieMotionMovementLegged {
    return { type: "legged", ...props };
  }

  /**
   * Press lasting footprints from selected stances of a movement.
   *
   * A load acts from touchdown until lift-off and its mark stays.
   */
  export function imprint(props: IImprint): IAutoMovieMotionMovementSurface {
    return { type: "surface", displacement: { type: "imprint", ...props } };
  }

  /**
   * Pass a legged entity through keyed postures over its planted feet.
   *
   * Links can take authored turns at keys, feet and other effectors can be
   * brought to points, and a shake can be laid over the postures.
   */
  export function pose<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(
    props: IAutoMovieMotionLegged.IPose<Gait, Effector, Link>,
  ): IAutoMovieMotionMovementLeggedPose {
    return { type: "leggedPose", ...props };
  }
}
