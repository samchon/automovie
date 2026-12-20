import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Bind both alternatives when the entering performer determines the firing hand. */
export function rangedPlay(
  name: string,
  by: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule,
  bind: (hand: AutoMovieHumanSide) => rangedPlay.Binding,
  policy: rangedPlay.Play["law"]["policy"] = {},
): rangedPlay.Play {
  return {
    name,
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", name: "action", over: ["base"] }],
      policy,
    },
    binding: typeof by === "string" ? bind(by) : {
      sided: { by, left: bind("left"), right: bind("right") },
    },
  };
}

/** Companion types and helper builders for {@link rangedPlay}. */
export namespace rangedPlay {
  export type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;
  export type Binding = IAutoMovieMotionHumanBinding<string, string>;

  /** The target's +Y follows the held sight or bore axis. */
  export function sight(
    effector: IAutoMovieMotionHumanEffectorHeld,
    target: IAutoMovieMotionFrameTarget,
    start: string,
    end?: string,
  ): IAutoMovieMotionHumanReachGoalStage<string> {
    return {
      type: "goal", start, ...(end === undefined ? {} : { end }),
      goal: {
        effector, align: "frame", track: "live",
        target: {
          type: "proportional", of: target,
          facing: { z: { x: 0, y: 1, z: 0 }, y: { x: 0, y: 0, z: 1 } },
        },
      },
    };
  }

  export function opposite(hand: AutoMovieHumanSide): AutoMovieHumanSide {
    return hand === "right" ? "left" : "right";
  }

  export function freeArm(hand: AutoMovieHumanSide): Binding["yields"] {
    return hand === "right" ? ["head", "leftArm", "leftHand"] : ["head", "rightArm", "rightHand"];
  }
}
