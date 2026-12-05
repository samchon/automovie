import type { IAutoMovieMotionHumanCare } from "@automovie/interface";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanTouch } from "../../touch/AutoMovieMotionHumanTouch";

/**
 * Press a wound with both palms and hold.
 * Parameter chain: The carer's chain.
 * Parameter params: The `partner`, the wounded `region` and the seconds `hold` the
 * pressure is held.
 * Returns: The chain with the pressure appended.
 */
export function pressWound<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  params: IAutoMovieMotionHumanCare.IPressWound,
): Chain {
  return chain.play({
    name: "touch",
    template: AutoMovieMotionHumanTouch.touch,
    params: {
      target: { kind: "person", subject: params.partner, region: params.region },
      other: { kind: "person", subject: params.partner, region: params.region },
      kind: "press",
      effector: "palm",
      count: 1,
      hold: params.hold,
    },
  });
}
