import type { IAutoMovieMotionHumanScene, AutoMovieHumanSide } from "@automovie/interface";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanHandling } from "../../../handling/AutoMovieMotionHumanHandling";
import { wipe as wipeSurface } from "../../tasks/wipe";

import { deposit } from "./deposit";

/**
 * Wipe a surface with a held cleaning item and set the item down: the
 * cleanup contrast to clearing a mug, from the same reusable phases.
 * Parameter chain: The actor's chain, in reach of the item and the surface.
 * Parameter wipe: The item, grip, surface, circles, hand and stow.
 * Returns: The chain ending with the hand free.
 */
export function wipeAndStow<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  wipe: IAutoMovieMotionHumanScene.IWipeAndStow,
): Chain {
  const hand: AutoMovieHumanSide = wipe.hand ?? "right";
  return chain
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: wipe.item, handle: wipe.handle, hand },
    })
    .play({
      name: "wipe",
      template: wipeSurface,
      params: {
        on: wipe.on,
        hand,
        ...(wipe.count === undefined ? {} : { count: wipe.count }),
      },
    })
    .play(
      AutoMovieMotionHumanHandling.putDownPlaying(
        deposit(wipe.item, hand, wipe.stow),
      ),
    );
}
