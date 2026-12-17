import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementLeggedPose,
} from "@automovie/interface";

/**
 * Acts of a four-legged animal between postures.
 *
 * Packard and Alvarez's Canid Ethogram, A1, defines the standing and seated
 * supports. Give times for the rig and take being authored.
 */
export namespace AutoMovieMotionQuadruped {
  /** The animal, its feet, its body and its ground. */
  export type ISubject<
    Gait extends string,
    Effector extends string,
    Link extends string,
  > = Omit<IAutoMovieMotionLegged.IPose<Gait, Effector, Link>, "keys" | "shakes">;

  /** A transition between standing and sitting. */
  export interface ITransition<
    Gait extends string,
    Effector extends string,
    Link extends string,
  > extends ISubject<Gait, Effector, Link> {
    /** The film second of the initial posture. */
    start: number;

    /** The film second of the final posture, strictly after `start`. */
    end: number;

    /** Optional local link turns in degrees at the seated endpoint. */
    seatedTurns?: IAutoMovieMotionLegged.IPoseKey<Effector, Link>["turns"];
  }

  /** An axial roll window for a standing shake. */
  export interface IShake<
    Gait extends string,
    Effector extends string,
    Link extends string,
  > extends ISubject<Gait, Effector, Link> {
    /** Roll window in film seconds, cycles per second and degrees. */
    window: IAutoMovieMotionLegged.IPoseShake<Link>;
  }

  /** A planted attention turn with an optional subsequent sit. */
  export interface IAttend<
    Gait extends string,
    Effector extends string,
    Link extends string,
  > extends ISubject<Gait, Effector, Link> {
    /** Film second of the initial square stand. */
    start: number;

    /** Film second when the turn begins, after `start`. */
    cue: number;

    /** Film second when the turn reaches the authored angles, after `cue`. */
    focused: number;

    /** Local spherical joint angles in degrees for the attended pose. */
    turns: NonNullable<IAutoMovieMotionLegged.IPoseKey<Effector, Link>["turns"]>;

    /** Film second to complete a sit, after `focused`, using a pelvis effector. */
    seated?: number;
  }

  /** Lower a square-standing animal to its haunches. */
  export function sit<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(props: ITransition<Gait, Effector, Link>): IAutoMovieMotionMovementLeggedPose {
    const { start, end, seatedTurns, ...subject } = props;
    return {
      type: "leggedPose",
      ...subject,
      keys: [
        { time: start, posture: "stand", stop: true },
        { time: end, posture: "sit", turns: seatedTurns, stop: true },
      ],
    };
  }

  /**
   * Rise from the haunches to a square stand.
   *
   * Give the same ground and seated turns as the preceding sit.
   */
  export function stand<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(props: ITransition<Gait, Effector, Link>): IAutoMovieMotionMovementLeggedPose {
    const { start, end, seatedTurns, ...subject } = props;
    return {
      type: "leggedPose",
      ...subject,
      keys: [
        { time: start, posture: "sit", turns: seatedTurns, stop: true },
        { time: end, posture: "stand", stop: true },
      ],
    };
  }

  /** Turn the head of a square-standing animal on cue and optionally sit. */
  export function attend<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(props: IAttend<Gait, Effector, Link>): IAutoMovieMotionMovementLeggedPose {
    const { start, cue, focused, turns, seated, ...subject } = props;
    return {
      type: "leggedPose",
      ...subject,
      keys: [
        { time: start, posture: "stand", stop: true },
        { time: cue, posture: "stand", stop: true },
        { time: focused, posture: "stand", turns, stop: true },
        ...(seated === undefined
          ? []
          : [{ time: seated, posture: "sit" as const, turns, stop: true }]),
      ],
    };
  }

  /**
   * Roll the selected links about their twist axes while standing square.
   *
   * Dickerson, Mills and Hu (2012), doi:10.1098/rsif.2012.0429, fig. 1b,
   * measures axial roll.
   */
  export function shake<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(props: IShake<Gait, Effector, Link>): IAutoMovieMotionMovementLeggedPose {
    const { window, ...subject } = props;
    return {
      type: "leggedPose",
      ...subject,
      keys: [
        { time: window.start, posture: "stand", stop: true },
        { time: window.end, posture: "stand", stop: true },
      ],
      shakes: [window],
    };
  }
}
