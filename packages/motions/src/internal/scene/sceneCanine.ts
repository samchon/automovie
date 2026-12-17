import type {
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanTouch } from "../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import { AutoMovieMotionHumanGait } from "../../templates/locomotion/walking/AutoMovieMotionHumanGait";

/**
 * A human partner's half of a cued dog beat.
 *
 *   The dog's own travel, attention
 *   (`AutoMovieArchetypeCanineAttention.layer`) and settle run on the dog's
 *   ride; the partner answers the shared cue at its own position and tempo,
 *   approaching the dog's named site and optionally touching it.
 *
 * @param chain The partner's chain.
 * @param partner The dog, cue, site, hand and whether to touch.
 * @returns The chain ending at the dog, after the touch when one is asked.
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
    .play({
      name: "approach",
      template: AutoMovieMotionHumanGait.approach,
      params: { target: site, at: "handing" },
      reads: [partner.dog],
    })
    .sync(partner.cue);
  return partner.touch
    ? near.play({
        name: "touch",
        template: AutoMovieMotionHumanTouch.touch,
        params: { target: site, hand: partner.hand ?? "right", kind: "pat" },
        reads: [partner.dog],
      })
    : near;
}
