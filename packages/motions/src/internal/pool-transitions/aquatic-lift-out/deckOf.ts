import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { AquaticEdge } from "../AquaticEdge";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { IEdge as IAquaticEdgeEdge } from "../aquatic-edge/IEdge";
import { FREEBOARD } from "./FREEBOARD";

/**
 * The named edge, or a refusal when its deck is too high to lift onto.
 */
export function deckOf(
  context: AquaticPostureContext,
  water: number,
): IAquaticEdgeEdge {
  const edge: IAquaticEdgeEdge = AquaticEdge(context);
  const freeboard: number = edge.lip.y - water;
  if (freeboard > FREEBOARD)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "support",
      value: freeboard,
      feasible: { kind: "range", minimum: 0, maximum: FREEBOARD, unit: "m" },
      reason: `the deck is ${freeboard.toFixed(2)} m above the water, too high to lift a victim onto`,
      fix: "lift out at a lower edge, or use a ladder or a backboard",
    });
  return edge;
}
