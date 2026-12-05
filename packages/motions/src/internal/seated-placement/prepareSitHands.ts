import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareSeatedFlatHand } from "./prepareSeatedFlatHand";

/**
 * Prepare a body's hands, which straighten each one's digits as it travels to its
 * resting surface in a sit.
 * Each side has its own progress because an armrest is reached before an
 * unassisted hand reaches its thigh. The digits go to the flat hand whose
 * thumb's metacarpal is turned clear of the palmar plane (`seatedFlatHand`),
 * the hand the thigh and armrest goals lay the palm of (`seatedHands`): the
 * plain flat shape holds the thumb past the palm, which drove it into the thigh
 * under the laid palm. This remains a pre-shape blend (Jeannerod 1984), not a
 * digit-to-surface contact solve.
 * Parameter body: The body, whose flat hands are solved once per side.
 * Returns: From the body's posture before hand shaping and each hand's transport
 * progress, in [0, 1], the posture with its digit angles blended toward the
 * seated flat hand.
 */
export function prepareSitHands(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  progress: (side: AutoMovieHumanSide) => number,
) => IAutoMovieMotionHumanPosture {
  const hands: readonly ISitHand[] = SIDES.map(
    (side: AutoMovieHumanSide): ISitHand => ({
      side,
      flat: prepareSeatedFlatHand(body, side),
    }),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    progress: (side: AutoMovieHumanSide) => number,
  ): IAutoMovieMotionHumanPosture => {
    let out: IAutoMovieMotionHumanPosture = posture;
    for (const { side, flat } of hands) out = flat(out, progress(side));
    return out;
  };
}

/**
 * One hand and its seated flat shape.
 */
interface ISitHand {
  side: AutoMovieHumanSide;
  flat: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanPosture;
}

/**
 * Both hands, left first.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
