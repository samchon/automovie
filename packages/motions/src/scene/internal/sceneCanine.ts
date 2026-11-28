import type {
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";

/*
 * A human partner's half of a cued dog beat. The dog's own travel, attention
 * (`AutoMovieArchetypeCanineAttention.layer`) and settle run on the dog's
 * ride; the partner answers the shared cue at its own position and tempo,
 * approaching the dog's named site and optionally touching it.
 * Parameter chain: The partner's chain.
 * Parameter partner: The dog, cue, site, hand and whether to touch.
 * Returns: The chain ending at the dog, after the touch when one is asked.
 */
export function sceneCanine<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  partner: IAutoMovieMotionHumanScene.IDogPartner,
): Chain {
  const site: IAutoMovieMotionTarget = {
    kind: "prop",
    subject: partner.dog,
    point: partner.site,
  };
  const near: Chain = chain
    .act("approach", { target: site, at: "handing" })
    .sync({
      of: partner.cue.of,
      ...(partner.cue.event === undefined ? {} : { event: partner.cue.event }),
      ...(partner.cue.offset === undefined
        ? {}
        : { offset: partner.cue.offset }),
    });
  return partner.touch
    ? near.act("touch", {
        target: site,
        hand: partner.hand ?? "right",
        kind: "pat",
      })
    : near;
}
