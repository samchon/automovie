import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanScene,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { deposit as deposit2 } from "./deposit";

/**
 * Clear a mug: take it by its grip, carry it when the deposit is out of
 * reach, and set it into a receptacle's socket or on a mark for the next
 * person. The mug stays held until `placed` and rests on the receiving
 * support after `release`, ready for a following pickup. The receptacle
 * must declare the named receiving socket.
 * Parameter chain: The actor's chain, in reach of the mug.
 * Parameter clear: The mug, grip, hand, optional walk and deposit.
 * Parameter anchor: A name for the deposit when one is wanted.
 * Returns: The chain ending with the hand free.
 */
export function clearMug<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  clear: IAutoMovieMotionHumanScene.IClearMug,
  anchor?: string,
): Chain {
  const hand: AutoMovieHumanSide = clear.hand ?? "right";
  const taken: Chain = chain.play({
    name: "pickUp",
    template: AutoMovieMotionHumanHandling.pickUp,
    params: { prop: clear.mug, handle: clear.handle, hand },
  });
  const carried: Chain =
    clear.walk === undefined
      ? taken
      : taken.play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: clear.walk,
        });
  return carried.play({
    ...AutoMovieMotionHumanHandling.putDownPlaying(
      deposit2(clear.mug, hand, clear.deposit),
    ),
    ...(anchor === undefined ? {} : { anchor }),
  });
}
