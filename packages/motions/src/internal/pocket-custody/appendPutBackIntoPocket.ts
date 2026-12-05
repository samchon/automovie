import type { AutoMovieHumanSide, IAutoMovieMotionHumanBody } from "@automovie/interface";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import type { PocketSite } from "./PocketSite";
import { AutoMovieMotionHumanHandling } from "../../handling/AutoMovieMotionHumanHandling";
import { readPocketMount } from "./readPocketMount";

/**
 * Put a held prop back into a pocket.
 * Parameter chain: The performer's chain.
 * Parameter prop: The held prop.
 * Parameter body: The performer's body.
 * Parameter site: The pocket.
 * Parameter hand: The holding hand.
 * Returns: The chain with the put-down onto the pocket appended.
 */
export function appendPutBackIntoPocket<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  prop: string,
  body: IAutoMovieMotionHumanBody,
  site: PocketSite,
  hand: AutoMovieHumanSide,
): Chain {
  return chain.play(
    AutoMovieMotionHumanHandling.putDownPlaying({
      prop,
      on: readPocketMount(body, site),
      hand,
    }),
  );
}
