import type {
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanTimedOperation,
} from "@automovie/interface";

import type { ILounge as Lounge } from "../../../../internal/lounge/ILounge";
import { loungeSupport } from "../../../../internal/lounge/loungeSupport";

/**
 * Declares how a body makes itself comfortable: slumped into a backrest, propped on
 * an arm, the legs drawn up, or leaning on a wall.
 *
 * It starts seated or standing and stays on that seat or on those feet. Sit down
 * before it with an operation of `AutoMovieMotionHumanBase` or a seated template.
 *
 * @example
 *   // Slump into the armchair with the left forearm along its arm.
 *   const { clock, operation } = AutoMovieMotionHumanLounge.prepareLounge({
 *     base: "seated", posture: { pitch: -22, joints: {} }, settle: 0.9, hold: 6,
 *     against: [
 *       { effector: { type: "back" }, on: { type: "site", entity: "chair", site: "back" } },
 *       { effector: { type: "forearm", side: "left" }, on: { type: "site", entity: "chair", site: "leftArm" } },
 *     ],
 *   });
 */
export namespace AutoMovieMotionHumanLounge {
  /**
   * Settle against the stated supports and stay there.
   *
   * Every support bears from `lounging`. The body sets out for its entered posture at
   * `leaving` when `leave` is given.
   *
   * @todo A back that bears together with the seat waits for a solve of one body over
   *   several contacts of its trunk. Then this declaration plays as it stands; today
   *   the compiler refuses the second of them.
   *
   * @param props The posture, its supports and the seconds.
   * @returns The support, bound from `start` to `end`, and its clock.
   */
  export function prepareLounge(props: ILounge): IPrepared {
    const { settle, hold, leave, manner, ...bearing } = props;
    return {
      clock: {
        phases: [
          { name: "settling", length: settle, event: false },
          { name: "lounging", length: hold, still: true },
          ...(leave === undefined ? [] : [{ name: "leaving" as const, length: leave }]),
        ],
        ...(manner === undefined ? {} : { manner }),
      },
      operation: loungeSupport(bearing, leave !== undefined),
    };
  }

  /**
   * Settle against the stated supports on a clock of the caller.
   *
   * The clock names `lounging`, where every support bears, and `leaving`, where the
   * body sets out for its entered posture, which it reaches at `end`.
   *
   * @todo A standing body against a wall waits for a balance over a contact that is
   *   no floor. The engine judges a horizontal polygon below the mass alone, so a
   *   back on a wall is refused as unjudged.
   *
   * @param props The posture and its supports.
   * @returns The support from `start` to `end`.
   */
  export function bear(props: IBearing): Operation {
    return loungeSupport(props, true);
  }

  /** How a body makes itself comfortable, and for how long. */
  export type ILounge = Lounge;

  /** What a body at ease bears on, and its posture there. */
  export type IBearing = Lounge.IBearing;

  /** The support of a lounging body. */
  export type Operation = IAutoMovieMotionHumanPartSupport<"start" | "lounging" | "leaving" | "end">;

  /** The support of a lounging body and its clock. */
  export type IPrepared = IAutoMovieMotionHumanTimedOperation<"settling" | "lounging" | "leaving", Operation>;
}
