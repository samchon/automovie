import type { IAutoMovieMotionHumanCare } from "@automovie/interface";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanTouch } from "../../touch/AutoMovieMotionHumanTouch";
import { COMPRESSION_CYCLE } from "./COMPRESSION_CYCLE";

/**
 * One cycle of chest compressions: both palms press the partner's sternum.
 * Parameter chain: The carer's chain.
 * Parameter params: The `partner`, whose subject is pressed.
 * Returns: The chain with the compressions appended.
 */
export function compressions<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  params: IAutoMovieMotionHumanCare.ICompressions,
): Chain {
  return chain.play({
    name: "touch",
    template: AutoMovieMotionHumanTouch.touch,
    params: {
      target: { kind: "person", subject: params.partner, region: "sternum" },
      other: { kind: "person", subject: params.partner, region: "sternum" },
      kind: "press",
      effector: "palm",
      arms: "straight",
      count: COMPRESSION_CYCLE,
      hold: 0,
    },
  });
}
