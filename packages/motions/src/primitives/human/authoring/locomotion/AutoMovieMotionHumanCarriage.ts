import type {
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { CARRIAGE_FACES } from "../../../../internal/carriage/CARRIAGE_FACES";
import type { ICarriage as Carriage } from "../../../../internal/carriage/ICarriage";
import { carriedAttitude } from "../../../../internal/carriage/carriedAttitude";
import type { handPhrase } from "../../../../internal/gesture/handPhrase";
import { AutoMovieMotionHumanStep } from "../foot/AutoMovieMotionHumanStep";

/**
 * Declares how a body carries itself while it walks, stands or sits.
 *
 * A carriage couples the bearing of the trunk and the head, the face, the rest of
 * the hands and what happens in passing to one clock. `over` lays it on any length
 * and `prepareWalk` on the length of a walk, whose steps are part of the same
 * character.
 *
 * @example
 *   // Hands in the pockets, the head low, all the way to the gate.
 *   const { clock, operation, operations } = AutoMovieMotionHumanCarriage.prepareWalk({
 *     to: gate, stride: 0.85,
 *     carriage: {
 *       settle: 0.5, release: 0.5, hands: AutoMovieMotionHumanCarriage.HANDS.pockets,
 *       angles: { neck: [8, 0, 0], head: [8, 0, 0] },
 *     },
 *   });
 */
export namespace AutoMovieMotionHumanCarriage {
  /**
   * Lay a carriage over a length.
   *
   * It is reached at `carried` and left at `carriedEnd`. A moment is there from
   * `<name>Held` to `<name>Leave`.
   *
   * @param props The length and the carriage.
   * @returns The clock and what the body does on it.
   */
  export function over(props: IOver): IStaged {
    const { length, ...carriage } = props;
    return carriedAttitude(length, carriage);
  }

  /**
   * Walk or run to a place on the floor in a carriage.
   *
   * @param props The route, the gait and the carriage.
   * @returns The travel, the clock as long as it takes and what the body does on
   *   that clock.
   */
  export function prepareWalk(props: IWalk): IPreparedWalk {
    const { carriage, ...route } = props;
    const { operation } = AutoMovieMotionHumanStep.prepareWalk(route);
    return {
      operation,
      ...carriedAttitude({ type: "operation", operation }, carriage),
    };
  }

  /** How a body carries itself. */
  export type ICarriage = Carriage;

  /** A hand at rest in a carriage. */
  export type Hand = Carriage.Hand;

  /** Something that happens once in passing. */
  export type IMoment = Carriage.IMoment;

  /** The clock and the operations of a carriage. */
  export type IStaged = handPhrase.IPhrase;

  /** The parameters of {@link over}. */
  export interface IOver extends ICarriage {
    /** How long the whole lasts, with the ways into and out of the carriage. */
    readonly length: IAutoMovieMotionHumanPhases.Length;
  }

  /** The parameters of {@link prepareWalk}. */
  export interface IWalk extends AutoMovieMotionHumanStep.IWalk {
    /** How the walker carries themself. */
    carriage: ICarriage;
  }

  /** A walk in a carriage. */
  export interface IPreparedWalk extends IStaged {
    /** The travel, bound from `start` to `end`. */
    readonly operation: IAutoMovieMotionHumanPartTravel<"start" | "end">;
  }

  /** Whole faces a carriage may keep, at their fullest. The weights are authored choices. */
  export const FACES = CARRIAGE_FACES;

  /** Where both hands rest through a carriage. The places are authored choices. */
  export const HANDS = {
    /** Each palm on its front pocket. */
    pockets: [
      { side: "left", at: { type: "site", site: "pocketFrontLeft" }, touch: true },
      { side: "right", at: { type: "site", site: "pocketFrontRight" }, touch: true },
    ],

    /** The left hand on the small of the back, the right one in its palm. */
    behindBack: [
      { side: "left", surface: "handBack", at: { type: "site", site: "lowerBack" }, touch: true },
      { side: "right", surface: "handBack", at: { type: "site", site: "palmLeft" }, touch: true },
    ],

    /** Folded low before the body, the right palm on the back of the left hand. */
    claspedFront: [
      {
        side: "left", fingers: "clasped",
        at: {
          from: { region: "abdomen" }, out: 0.12, up: -0.15, ahead: 0.35,
          fingers: { x: -1, y: -0.3, z: 0.1 }, palm: { x: 0, y: 0, z: -1 },
        },
      },
      { side: "right", fingers: "clasped", at: { type: "site", site: "handBackLeft" }, touch: true },
    ],

    /** Each palm on the opposite upper arm. */
    crossed: [
      { side: "left", fingers: "eased", at: { type: "site", site: "upperArmRight" }, touch: true },
      { side: "right", fingers: "eased", at: { type: "site", site: "upperArmLeft" }, touch: true },
    ],

    /** Each palm on its hip. */
    hips: [
      { side: "left", fingers: "eased", at: { type: "site", site: "hipLeft" }, touch: true },
      { side: "right", fingers: "eased", at: { type: "site", site: "hipRight" }, touch: true },
    ],

    /** Both palms on the back of the head, one on each side of its middle. */
    behindHead: [
      {
        side: "left", touch: true,
        at: { type: "place", name: "palmSection", side: "left", bone: "head", region: "headBack", lateral: 0.5, face: "back" },
      },
      {
        side: "right", touch: true,
        at: { type: "place", name: "palmSection", side: "right", bone: "head", region: "headBack", lateral: 0.5, face: "back" },
      },
    ],

    /** Each palm on its thigh. */
    thighs: [
      { side: "left", fingers: "eased", at: { type: "site", site: "thighFrontLeft" }, touch: true },
      { side: "right", fingers: "eased", at: { type: "site", site: "thighFrontRight" }, touch: true },
    ],

    /** Open and ready before the body, the palms down. */
    ready: [
      {
        side: "left", fingers: "eased",
        at: { out: 1.3, up: -0.75, ahead: 0.8, fingers: { x: 0.2, y: 0.1, z: 1 }, palm: { x: 0, y: -1, z: 0 } },
      },
      {
        side: "right", fingers: "eased",
        at: { out: 1.3, up: -0.75, ahead: 0.8, fingers: { x: 0.2, y: 0.1, z: 1 }, palm: { x: 0, y: -1, z: 0 } },
      },
    ],
  } as const satisfies Record<string, readonly Hand[]>;
}
