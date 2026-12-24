import type {
  IAutoMovieMotionImprint,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementFootfalls,
  IAutoMovieMotionMovementGait,
  IAutoMovieMotionMovementLegged,
  IAutoMovieMotionMovementLeggedAct,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionMovementSurface,
} from "@automovie/interface";

/** Locomotion and postures of any entity with a gait table. */
export namespace AutoMovieMotionLegged {
  /** A model with an authored entry, working interval and exit. */
  export type IAct = Omit<IAutoMovieMotionMovementLeggedAct, "type" | "program">;

  /** Bind a relative posture program to the animal and the act's own clock. */
  export function act(
    props: IAct,
    program: IAutoMovieMotionMovementLeggedAct.IProgram,
  ): IAutoMovieMotionMovementLeggedAct {
    const { model, table, ground, trajectory, start, entry, hold, exit, attention, breath, twitches } = props;
    return {
      type: "leggedAct",
      model,
      table,
      ground,
      start,
      entry,
      hold,
      exit,
      program,
      ...(trajectory === undefined ? {} : { trajectory }),
      ...(attention === undefined ? {} : { attention }),
      ...(breath === undefined ? {} : { breath }),
      ...(twitches === undefined ? {} : { twitches }),
    };
  }

  /** Name postures at shares of the hold and optionally gather before the hold. */
  export function keyed(
    props: IAct,
    keys: Extract<IAutoMovieMotionMovementLeggedAct.IProgram, { type: "keyed" }>["keys"],
    gather?: Omit<IAutoMovieMotionLegged.IPoseKey, "time">,
  ): IAutoMovieMotionMovementLeggedAct {
    return act(props, {
      type: "keyed",
      keys,
      ...(gather === undefined ? {} : { gather }),
    });
  }

  /** Standalone timing uses measured dimensions and an authored path. */
  export interface IPlan<
    Gait extends string,
    Effector extends string,
  > extends Omit<IAutoMovieMotionLegged.IProps<Gait, Effector, string>, "trajectory"> {
    trajectory: IAutoMovieMotionMovementLegged["trajectory"];
  }

  /** Resolve anatomy and joint limits from the referenced model. */
  export interface IMove<Gait extends string, Effector extends string, Link extends string>
    extends Omit<IAutoMovieMotionLegged.IMove<Gait, Effector, Link, string>,
      "entity" | "body" | "ground" | "trajectory"> {
    model: IAutoMovieMotionMovementLeggedPose["model"];
    trajectory: IAutoMovieMotionMovementLegged["trajectory"];
    ground?: IAutoMovieMotionMovementLegged["ground"];
    tempo?: number;
  }

  /** Keys in the frame of a fixed or moving support. */
  export interface IPose<Gait extends string, Effector extends string, Link extends string>
    extends Omit<IAutoMovieMotionLegged.IPose<Gait, Effector, Link>,
      "entity" | "body" | "ground" | "trajectory">,
      Pick<IAutoMovieMotionMovementLeggedPose, "model" | "ground" | "trajectory"> {}

  /** A movement and the footprints it presses into its ground. */
  export interface IImprint extends Omit<
    IAutoMovieMotionImprint,
    "type" | "contacts"
  > {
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
    props: IPlan<Gait, Effector>,
  ): IAutoMovieMotionMovementFootfalls {
    return { type: "footfalls", ...props };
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
    props: IMove<Gait, Effector, Link>,
  ): IAutoMovieMotionMovementGait {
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
    props: IPose<Gait, Effector, Link>,
  ): IAutoMovieMotionMovementLeggedPose {
    return { type: "leggedPose", ...props };
  }
}
