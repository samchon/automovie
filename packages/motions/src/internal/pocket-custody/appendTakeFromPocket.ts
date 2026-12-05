import type { AutoMovieHumanSide } from "@automovie/interface";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanHandling } from "../../handling/AutoMovieMotionHumanHandling";

/**
 * Take a stowed prop out of its pocket into a hand.
 * Parameter chain: The performer's chain.
 * Parameter prop: The stowed prop.
 * Parameter handle: The prop's grip affordance.
 * Parameter hand: The taking hand.
 * Returns: The chain with the pickup appended.
 */
export function appendTakeFromPocket<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  prop: string,
  handle: string,
  hand: AutoMovieHumanSide,
): Chain {
  return chain.play({
    name: "pickUp",
    template: AutoMovieMotionHumanHandling.pickUp,
    params: { prop, handle, hand, lift: 0 },
  });
}
