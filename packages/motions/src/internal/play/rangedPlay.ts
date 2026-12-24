import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Bind both alternatives when the entering performer determines the firing hand. */
export function rangedPlay(
  name: string,
  by: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule,
  bind: (hand: AutoMovieHumanSide) => rangedPlay.Binding,
  policy: IAutoMovieMotionHumanPlay["law"]["policy"] = {},
): IAutoMovieMotionHumanPlay {
  return {
    name,
    law: {
      type: "human",
      timing: { type: "input" },
      base: AutoMovieMotionHumanBase.entered(),
      parts: [{ type: "inputs", name: "action", over: ["base"] }],
      policy,
    },
    binding: typeof by === "string"
      ? bind(by)
      : {
          sided: { by, left: bind("left"), right: bind("right") },
        },
  };
}

/** Companion types and helper builders for {@link rangedPlay}. */
export namespace rangedPlay {
  export type Binding = IAutoMovieMotionHumanBinding<string, string>;

  /** The target's +Y follows the held sight or bore axis. */
  export function sight(
    effector: IAutoMovieMotionHumanEffectorHeld,
    target: IAutoMovieMotionFrameTarget,
    start: string,
    end?: string,
  ): IAutoMovieMotionHumanReachGoalStage<string> {
    return {
      type: "goal",
      start,
      ...(end === undefined ? {} : { end }),
      goal: {
        effector,
        align: "frame",
        track: "live",
        target: {
          type: "proportional",
          of: target,
          facing: { z: { x: 0, y: 1, z: 0 }, y: { x: 0, y: 0, z: 1 } },
        },
      },
    };
  }

  /**
   * The frame of a sight or a bore that looks from a place at a mark: +Y goes to the mark
   * and +Z stands up from that line, both raised by `rise` degrees.
   */
  export function levelled(
    at: IAutoMovieMotionFrameTarget,
    mark: IAutoMovieMotionFrameTarget,
    rise: number,
    along?: IAutoMovieMotionFrameTargetProportional.ILength,
    above?: IAutoMovieMotionFrameTargetProportional.ILength,
  ): IAutoMovieMotionFrameTargetProportional {
    return {
      type: "proportional",
      of: { type: "aimed", at, toward: mark, roll: UPWARD },
      axes: "of",
      ...(along === undefined ? {} : { y: along }),
      ...(above === undefined ? {} : { z: above }),
      pitch: rise,
    };
  }

  /** A length as a share of the acting performer's arm from the shoulder to the wrist. */
  export function arm(
    share: number,
  ): IAutoMovieMotionFrameTargetProportional.ILength {
    return { shares: { upperArm: share, forearm: share } };
  }

  /**
   * The index finger of the holding hand pulls a trigger from the start of the action until
   * `time`, keeps it back to `holdEnd` and lets it out until `end`.
   *
   * @param trigger The site of the trigger; `null` pulls none.
   */
  export function pull(
    prop: string,
    side: AutoMovieHumanSide,
    trigger: string | null,
    time: string,
    holdEnd: string,
    end: string,
  ): readonly IAutoMovieMotionHumanOperand<string>[] {
    return trigger === null
      ? []
      : [
          AutoMovieMotionHumanHand.driveHeld<string>({
            prop,
            side,
            by: { digit: "index", site: trigger },
            start: "start",
            time,
            holdEnd,
            end,
          }),
        ];
  }

  export function freeArm(hand: AutoMovieHumanSide): Binding["yields"] {
    return hand === "right"
      ? ["head", "leftArm", "leftHand"]
      : ["head", "rightArm", "rightHand"];
  }

  /** A frame whose +Z is the world's up, which rolls a line level. */
  const UPWARD: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
  };
}
