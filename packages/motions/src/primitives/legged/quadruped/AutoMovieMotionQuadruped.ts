import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedAttention,
  IAutoMovieMotionMovementGait,
  IAutoMovieMotionMovementLeggedPose,
} from "@automovie/interface";

import type { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";

/**
 * Acts of a four-legged animal between postures.
 *
 * Packard and Alvarez's Canid Ethogram, A1, defines the standing and seated
 * supports. Give times for the rig and take being authored.
 */
export namespace AutoMovieMotionQuadruped {
  /** The animal, its feet and its ground. */
  export type ISubject<
    Gait extends string,
    Effector extends string,
    Link extends string,
  > = Omit<AutoMovieMotionLegged.IPose<Gait, Effector, Link>, "keys" | "shakes">;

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

  /** A planted turn of attention to a target with an optional sit. */
  export interface IAttend<
    Gait extends string,
    Effector extends string,
    Link extends string,
  > extends ISubject<Gait, Effector, Link> {
    /** Film second of the initial square stand. */
    start: number;

    /** Film second of the final posture, not before the attention ends. */
    end: number;

    /** What it turns to, when, and by which links; it follows a target that moves. */
    attention: IAutoMovieMotionLeggedAttention;

    /** A sit under the attention, using a pelvis effector; it stays standing when absent. */
    seated?: {
      /** Film second it starts down, after the act's `start`. */
      start: number;

      /** Film second it sits, before the act's `end`. */
      end: number;
    };
  }

  /** A rest on the chest, with an optional roll onto a side or the back. */
  export interface ILie<
    Gait extends string,
    Effector extends string,
    Link extends string,
  > extends ISubject<Gait, Effector, Link> {
    /** Film second of the initial square stand. */
    start: number;

    /** Film second the chest bears, after `start`. */
    down: number;

    /** A roll from the chest and back to it, within the rest; none when absent. */
    roll?: {
      /** The side or the back it rolls onto. */
      posture: "lieLeft" | "lieRight" | "supine";

      /** Film second the roll starts, not before `down`. */
      start: number;

      /** Film second it lies in the rolled posture. */
      reached: number;

      /** Film second it starts back. */
      leave: number;

      /** Film second it lies on the chest again, not after `up`. */
      end: number;
    };

    /** Film second the rise starts, not before `down`. */
    up: number;

    /** Film second it stands square again, after `up`. */
    end: number;
  }

  /**
   * Lie down on the chest, optionally roll over, and rise to a square stand.
   *
   * Rest on the chest and on a side are distinct observed postures (PMC13491436).
   *
   * @todo Waits for a rest of the trunk on the ground over limbs folded at every
   *   joint. Then the chest bears; today one joint of each leg folds and the
   *   animal rests on its carpi and hocks.
   */
  export function lie<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(props: ILie<Gait, Effector, Link>): IAutoMovieMotionMovementLeggedPose {
    const { start, down, roll, up, end, ...subject } = props;
    return {
      type: "leggedPose",
      ...subject,
      keys: [
        { time: start, posture: "stand", stop: true },
        { time: down, posture: "lie", stop: true },
        ...(roll === undefined
          ? []
          : [
              { time: roll.start, posture: "lie" as const, stop: true },
              { time: roll.reached, posture: roll.posture, stop: true },
              { time: roll.leave, posture: roll.posture, stop: true },
              { time: roll.end, posture: "lie" as const, stop: true },
            ]),
        { time: up, posture: "lie", stop: true },
        { time: end, posture: "stand", stop: true },
      ],
    };
  }

  /** Turn the neck and head to targets over a gait, a sit, a rest or a stand. */
  export function face<
    Movement extends
      | IAutoMovieMotionMovementGait
      | IAutoMovieMotionMovementLeggedPose,
  >(
    movement: Movement,
    attention: readonly IAutoMovieMotionLeggedAttention[],
  ): Movement {
    return { ...movement, attention };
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

  /** Turn the head of a planted animal to a target on cue and optionally sit down. */
  export function attend<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(props: IAttend<Gait, Effector, Link>): IAutoMovieMotionMovementLeggedPose {
    const { start, end, attention, seated, ...subject } = props;
    return face({
      type: "leggedPose",
      ...subject,
      keys: [
        { time: start, posture: "stand", stop: true },
        ...(seated === undefined
          ? []
          : [
              { time: seated.start, posture: "stand" as const, stop: true },
              { time: seated.end, posture: "sit" as const, stop: true },
            ]),
        { time: end, posture: seated === undefined ? "stand" : "sit", stop: true },
      ],
    }, [attention]);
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
