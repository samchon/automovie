import type { IAutoMovieMotionHumanCare } from "@automovie/interface";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";

/**
 * Kneel on both knees beside the partner and stay down for the care that
 * follows, the right knee coming down at the floor point beside the partner, so
 * the knees end against the side of a lying partner rather than a reverse lunge
 * back from it.
 * Parameter chain: The carer's chain.
 * Parameter params: The `at` floor point beside the partner the right knee comes
 * down on.
 * Returns: The chain with the kneel appended.
 */
export function kneelBeside<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  params: IAutoMovieMotionHumanCare.IKneelBeside,
): Chain {
  return chain.play({
    name: "kneel",
    template: AutoMovieMotionHumanEveryday.kneel,
    params: { kind: "both", hold: 0, rise: false, at: params.at },
  });
}
