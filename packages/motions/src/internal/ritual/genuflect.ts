import type { IAutoMovieMotionHumanRitual } from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";
import { GENUFLECT_HOLD } from "./GENUFLECT_HOLD";
import { signOfCross } from "./signOfCross";

/**
 * Append a genuflection: the right knee to the floor beside the left heel, a
 * brief rest, and the rise, with an optional sign of the cross first. The
 * genuflection bends the right knee to the ground (General Instruction of the
 * Roman Missal 274).
 * Parameter chain: The performer's chain.
 * Parameter params: Whether to sign the `cross` before kneeling; `false` when
 * absent.
 * Returns: The chain with the genuflection appended.
 */
export function genuflect<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  params: IAutoMovieMotionHumanRitual.IGenuflect,
): Chain {
  return ((params.cross ?? false) ? signOfCross(chain, {}) : chain).play({
    name: "kneel",
    template: AutoMovieMotionHumanEveryday.kneel,
    params: {
      kind: "one",
      knee: "right",
      hold: GENUFLECT_HOLD,
      rise: true,
    },
  });
}
