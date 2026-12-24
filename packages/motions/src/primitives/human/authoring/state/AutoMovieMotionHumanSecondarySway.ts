import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import type { IAttitude } from "../../../../internal/attitude/IAttitude";
import { attitudes } from "../../../../internal/attitude/attitudes";
import type { ICarriage } from "../../../../internal/carriage/ICarriage";
import { carriedAttitude } from "../../../../internal/carriage/carriedAttitude";
import type { handPhrase } from "../../../../internal/gesture/handPhrase";

/**
 * Declares movements of a body that set hair, skirts and coats swinging.
 *
 * `turns` twists and stops short, so what hangs on the body overshoots while the
 * body settles. `gusts` answers a wind. Cloth and hair themselves follow from the
 * declared garments, the scene's wind and the compiler.
 *
 * @example
 *   // Snap the head round, stay, and let the hair fall still.
 *   const { clock, operations } = AutoMovieMotionHumanSecondarySway.turns({
 *     turns: [{
 *       name: "round", approach: 0.3, hold: 1.2, angles: { neck: [0, 0, 25], head: [0, 0, 35] },
 *       settling: { angles: { head: [0, 0, 3] }, count: 2, keep: 0.4 },
 *     }],
 *     retract: 0.6,
 *   });
 */
export namespace AutoMovieMotionHumanSecondarySway {
  /**
   * Turn and stop, once for each way.
   *
   * Every turn arrives at the instant of its `name`, rocks there until it is still
   * and gives way to the next at `<name>Leave`.
   *
   * @param props The turns and the way back.
   * @returns The clock and what the body does on it.
   */
  export function turns(props: ITurns): IStaged {
    return attitudes(props.turns.map(({ settling, ...turn }): IAttitude => ({
      ...turn,
      ...(settling === undefined ? {} : {
        swings: [{ angles: settling.angles, repeat: { count: settling.count, opposite: true, keep: settling.keep } }],
      }),
    })), props.retract);
  }

  /**
   * Answer the gusts of a wind over a length.
   *
   * The body leans into a gust from `<name>Held` to `<name>Leave` and comes back
   * after it.
   *
   * @param props The length, the bearing between the gusts and the gusts.
   * @returns The clock and what the body does on it.
   */
  export function gusts(props: IGusts): IStaged {
    const { length, gusts: moments, ...bearing } = props;
    return carriedAttitude(length, { ...bearing, moments });
  }

  /** The parameters of {@link turns}. */
  export interface ITurns {
    /**
     * The turns in order.
     *
     * @minItems 1
     */
    readonly turns: readonly ITurn[];

    /**
     * Seconds from the last turn back to the entered posture.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;
  }

  /** One turn that stops short. */
  export interface ITurn extends Omit<IAttitude, "swings" | "angles"> {
    /** Clinical degrees the body is turned by; the twist of the head, the trunk or the hips. */
    readonly angles: IAutoMovieMotionHumanPose.Angles;

    /** How the body rocks to a rest through `hold`; it stops dead when absent. */
    readonly settling?: ISettling;
  }

  /** The dying rock of a body that stopped short. */
  export interface ISettling {
    /** Clinical degrees of the first rock, past the turn and back beyond it. */
    readonly angles: IAutoMovieMotionHumanPose.Angles;

    /**
     * How many times it rocks.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /**
     * The share of a rock that the next one keeps.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly keep: number;
  }

  /** The parameters of {@link gusts}. */
  export interface IGusts extends Omit<ICarriage, "moments"> {
    /** How long the whole lasts, with the ways into and out of the bearing. */
    readonly length: IAutoMovieMotionHumanPhases.Length;

    /**
     * The gusts in order.
     *
     * @minItems 1
     */
    readonly gusts: readonly IGust[];
  }

  /**
   * One gust. State the wind's side with the azimuth of `lean`, and with `hands` a
   * palm before the eyes, a hand on the hat or a fist at the collar.
   */
  export interface IGust extends Omit<ICarriage.IMoment, "lean"> {
    /**
     * Degrees the trunk leans against the wind and the azimuth the wind comes from.
     *
     * @todo Waits for a trunk that leans by an angle toward any side. The engine
     *   leans it ahead (0) and back (180) today and refuses every other azimuth.
     */
    readonly lean: { readonly degrees: number; readonly azimuth: number };
  }

  /** The clock and the operations of a sway. */
  export type IStaged = handPhrase.IPhrase;

  /** What a hand does in a gust. The places are authored choices. */
  export const SHELTER = {
    /** The right palm held out before the brow. */
    face: [{
      side: "right", fingers: "eased",
      at: { from: { region: "forehead" }, out: 0.1, ahead: 0.55, fingers: { x: -1, y: 0.4, z: 0 }, palm: { x: 0, y: 0, z: 1 } },
    }],

    /** The right palm on the crown, to keep a hat or the hair down. */
    crown: [{ side: "right", at: { type: "site", site: "crown" }, touch: true }],

    /** The right hand holds the coat together at the chest. */
    coat: [{ side: "right", fingers: "fist", surface: "fist", at: { type: "site", site: "sternum" }, touch: true }],
  } as const satisfies Record<string, readonly ICarriage.Hand[]>;
}
