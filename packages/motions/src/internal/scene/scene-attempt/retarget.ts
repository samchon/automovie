import type { IAutoMovieMotionHumanScene, AutoMovieHumanSide } from "@automovie/interface";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanHandling } from "../../../handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import { pickup } from "./pickup";

/**
 * A reach whose target changes during the approach (Soechting and
 * Lacquaniti 1983; early and late corrections in PMC3435384). The first
 * pickup is cut at `change`, before its grip closes, so it plays no grip,
 * hold or lift and leaves its prop on the support it rests on; the
 * corrected pickup enters from the displayed arm and takes the second prop.
 * Parameter chain: The actor's chain, the hand free.
 * Parameter reach: Both targets, the change share and the hand.
 * Returns: The chain ending in the corrected pickup.
 * When the change share is not strictly inside the first reach.
 */
export function retarget<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  reach: IAutoMovieMotionHumanScene.IRetarget,
): Chain {
  if (reach.change <= 0 || reach.change >= 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "change",
      value: reach.change,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason:
        "the target changes during the first reach, after it starts and before it ends",
      fix: "give a share strictly between 0 and 1, before the first reach's grip closes",
    });
  const hand: AutoMovieHumanSide = reach.hand ?? "right";
  return chain
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: pickup(reach.first, hand),
    })
    .until({ type: "share", ratio: reach.change })
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: pickup(reach.second, hand),
    });
}
