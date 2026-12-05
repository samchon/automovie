import type { IAutoMovieMotionHumanRitual } from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanTouch } from "../../touch/AutoMovieMotionHumanTouch";
import { SITE } from "./SITE";
import { TOUCH_HOLD } from "./TOUCH_HOLD";

/**
 * Append the sign of the cross: forehead, sternum, then both shoulders in the
 * rite's order, with one hand's fingertips. The Latin rite crosses from the
 * left shoulder to the right; the Byzantine rite, Orthodox and Eastern
 * Catholic, from the right to the left (Encyclopaedia Britannica, "sign of the
 * cross"; OrthodoxWiki, "Sign of the Cross").
 * Parameter chain: The performer's chain.
 * Parameter params: The signing `hand` (the right when absent) and the `rite` (the
 * Latin rite when absent).
 * Returns: The chain with four touches appended.
 */
export function signOfCross<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  params: IAutoMovieMotionHumanRitual.ISignOfCross,
): Chain {
  const hand = params.hand ?? "right";
  const order: readonly IAutoMovieMotionHumanRitual.ICrossRegion[] =
    (params.rite ?? "latin") === "latin"
      ? ["forehead", "sternum", "shoulderLeft", "shoulderRight"]
      : ["forehead", "sternum", "shoulderRight", "shoulderLeft"];
  return order.reduce(
    (current: Chain, region: IAutoMovieMotionHumanRitual.ICrossRegion): Chain =>
      current.play({
        name: "touch",
        template: AutoMovieMotionHumanTouch.touch,
        params: {
          target: { kind: "self", region },
          hand,
          kind: "hold",
          effector: "fingertips",
          hold: TOUCH_HOLD,
          // The patch of each region nearest the signing shoulder: the front
          // of the shoulder a hand reaches across the chest, not its top.
          site: { rule: "reach", within: SITE },
        },
      }),
    chain,
  );
}
