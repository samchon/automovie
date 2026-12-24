import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import type { ICarriage } from "../../../../internal/carriage/ICarriage";
import { carriedAttitude } from "../../../../internal/carriage/carriedAttitude";
import { drawnWait } from "../../../../internal/fidget/drawnWait";
import type { handPhrase } from "../../../../internal/gesture/handPhrase";

/**
 * Declares the small habits of somebody who waits: a shift of weight, a tap, a
 * look around, a sigh.
 *
 * The author chooses the habits and the range of each wait. The compiler draws the
 * waits from the performer's seed, so the same film always fidgets the same way.
 *
 * @example
 *   // Uneasy on the feet for ten seconds.
 *   const { STANDING } = AutoMovieMotionHumanFidget;
 *   const { clock, operations } = AutoMovieMotionHumanFidget.over({
 *     length: 10, settle: 0.5, release: 0.5,
 *     habits: [
 *       { ...STANDING.weightShift, name: "shift", after: { minimum: 0.5, maximum: 1.5 } },
 *       { ...STANDING.lookAround, name: "look", after: { minimum: 0.5, maximum: 2 } },
 *     ],
 *   });
 */
export namespace AutoMovieMotionHumanFidget {
  /**
   * Lay habits over a length, each after its own drawn wait.
   *
   * A habit is there from `<name>Held` to `<name>Leave`. The longest waits with all
   * habits must fit into the length, which is refused otherwise.
   *
   * @param props The length, the bearing and the habits. List only habits of hands
   *   that hold nothing.
   * @returns The clock and what the body does on it.
   */
  export function over(props: IOver): IStaged {
    const { length, habits, ...bearing } = props;
    return carriedAttitude(length, {
      ...bearing,
      moments: habits.map((habit) => ({
        ...habit,
        after: drawnWait(habit.name, habit.after),
        hold: typeof habit.hold === "number"
          ? habit.hold
          : drawnWait(`${habit.name}.hold`, habit.hold),
      })),
    });
  }

  /** The parameters of {@link over}. */
  export interface IOver extends Omit<ICarriage, "moments"> {
    /** How long the whole lasts, with the ways into and out of the bearing. */
    readonly length: IAutoMovieMotionHumanPhases.Length;

    /** The habits in the order they come; the bearing is kept still when empty. */
    readonly habits: readonly IHabit[];
  }

  /** One habitual movement. */
  export interface IHabit extends Omit<ICarriage.IMoment, "after" | "hold"> {
    /** The range of the wait before it. */
    readonly after: IRange;

    /** Seconds it stays, more than 0, or the range they are drawn from. */
    readonly hold: number | IRange;
  }

  /** The shortest and the longest time of something drawn. */
  export type IRange = drawnWait.IRange;

  /** The clock and the operations of a wait full of habits. */
  export type IStaged = handPhrase.IPhrase;

  /** A habit without its name and its wait. */
  type Habit = Omit<IHabit, "name" | "after">;

  const FREE = {
    /** A look to the left and back. */
    lookAround: {
      rise: 0.4, hold: 0.8, fall: 0.5, angles: { neck: [0, 0, 12], head: [0, 0, 18] },
    },

    /** Both shoulders up, back and down. */
    shoulderRoll: {
      rise: 0.5, hold: 0.1, fall: 0.6, angles: { leftShoulder: [-6, 10, 0], rightShoulder: [-6, 10, 0] },
    },

    /** A deep breath let go. */
    sigh: {
      rise: 0.8, hold: 0.1, fall: 0.9,
      angles: { chest: [-5, 0, 0], leftShoulder: [0, 5, 0], rightShoulder: [0, 5, 0] },
    },

    /** The right hand at the left cuff. */
    cuffAdjust: {
      rise: 0.5, hold: 0.7, fall: 0.5,
      hands: [
        {
          side: "left",
          at: {
            from: { region: "abdomen" }, out: 0.2, ahead: 0.7,
            fingers: { x: -1, y: 0, z: 0.2 }, palm: { x: 0, y: -0.3, z: -1 },
          },
        },
        { side: "right", fingers: "eased", at: { type: "site", site: "wristLeft" }, touch: true },
      ],
    },
  } as const satisfies Record<string, Habit>;

  /** Habits of somebody on their feet. The numbers are authored choices. */
  export const STANDING = {
    ...FREE,

    /** The weight over onto the left foot. */
    weightShift: { rise: 0.7, hold: 1, fall: 0.7, shift: { hipHalfWidths: 0.45, azimuth: 90 } },

    /** The fingers of the right hand drum in the air beside the thigh. */
    fingerTaps: {
      rise: 0.2, hold: 1, fall: 0.2,
      swings: [{
        angles: { rightIndexProximal: [22, 0, 0], rightMiddleProximal: [16, 0, 0] }, repeat: { count: 4 },
      }],
    },
  } as const satisfies Record<string, Habit>;

  /** Habits of somebody on a seat, both feet down. The numbers are authored choices. */
  export const SEATED = {
    ...FREE,

    /** The trunk over to the left on a seat that stays put. */
    lean: { rise: 0.7, hold: 1, fall: 0.7, angles: { spine: [0, -5, 0], chest: [0, -3, 0] } },

    /** The right palm on its thigh, the fingers drumming. */
    fingerTaps: {
      rise: 0.4, hold: 1.2, fall: 0.4,
      hands: [{ side: "right", at: { type: "site", site: "thighFrontRight" }, touch: true }],
      swings: [{
        angles: { rightIndexProximal: [-14, 0, 0], rightMiddleProximal: [-10, 0, 0] }, repeat: { count: 5 },
      }],
    },
  } as const satisfies Record<string, Habit>;
}
