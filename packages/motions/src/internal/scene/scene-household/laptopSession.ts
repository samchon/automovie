import type { IAutoMovieMotionHumanScene } from "@automovie/interface";
import { AutoMovieMotionHumanAffordance } from "../../../affordance/AutoMovieMotionHumanAffordance";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../everyday/AutoMovieMotionHumanEveryday";

/*
 * Household activity templates over the shipped seat, operate, typing,
 * handling and wipe laws, after the concurrent body, hand and object phases
 * of ParaHome (Kim et al. 2025, figure 1) and BEHAVIOR-1K's desk and coffee
 * clearing tasks. Each keeps its hand, its articulated part and its retained
 * object state explicit, and ends where a following action can start.
 */

/**
 * Sit, open a closed laptop by its lid grasp through the lid's own hinge,
 * let go and type on the fixed deck. An open lid skips the opening.
 * Parameter chain: The actor's chain, standing at the chair.
 * Parameter session: The seat, laptop, staged closing travel, text, hand and
 * settle.
 * Returns: The chain ending seated after the last key.
 */
export function laptopSession<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  session: IAutoMovieMotionHumanScene.ILaptopSession,
): Chain {
  const seated: Chain = chain.play({
    name: "sit",
    template: AutoMovieMotionHumanEveryday.sit,
    params: { seat: session.seat, hold: session.settle ?? 0.3 },
  });
  const opened: Chain =
    session.closed === 0
      ? seated
      : seated.play({
          name: "operate",
          template: AutoMovieMotionHumanAffordance.operate,
          params: {
            kind: {
              kind: "hinge",
              at: { kind: "prop", subject: session.laptop, point: "lid" },
              swing: -session.closed,
            },
            hand: session.hand ?? "right",
          },
        });
  return opened.play({
    name: "typeText",
    template: AutoMovieMotionHumanEveryday.typeText,
    params: { keyboard: session.laptop, text: session.text },
  });
}
