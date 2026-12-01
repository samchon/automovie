import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSearch,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { RUMMAGE } from "./RUMMAGE";

/*
 * Search the bag floor. A found-item request adds a pickup.
 * Parameter chain: The searcher's chain, standing within reach of the bag's
 * opening.
 * Parameter params: The bag, hand and authored outcome.
 * Returns: The chain with the search appended.
 */
export function searchBag<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  params: IAutoMovieMotionHumanSearch.IBagSearch,
): Chain {
  const hand: AutoMovieHumanSide = params.hand ?? "right";
  const searched: Chain = chain.act("touch", {
    target: { kind: "prop", subject: params.bag, point: "inside" },
    hand,
    kind: "rub",
    effector: "fingertips",
    count: RUMMAGE,
  });
  // The author decides the outcome: a miss leaves the hand empty and every
  // item at its actual support, so no pickup or transfer event is planned.
  if (params.type === "no-find") return searched;
  return searched.act("pickUp", {
    prop: params.item,
    handle: params.handle,
    hand,
    lift: params.depth,
  });
}
