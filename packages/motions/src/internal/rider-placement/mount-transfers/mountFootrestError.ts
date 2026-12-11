import type { AutoMovieHumanSide, IAutoMovieMotionError } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";

/** Identify the observed mounting site that failed to bear the rider. */
export function mountFootrestError(
  support: IPrepareMountMaterialSeatContext,
  reason: string,
  side?: AutoMovieHumanSide,
): IAutoMovieMotionError {
  const site = side === undefined ? support.seat : support.treads[side];
  return toHumanMotionError(
    new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: side === undefined ? "footrests" : `footrests.${side}`,
      value: site.affordance.id,
      feasible: null,
      reason,
      fix: side === undefined
        ? "use a seat and treads whose physical bearing areas fit this rider"
        : `fit the ${side} tread's bearing area and position to this rider's foot`,
    }),
    undefined,
    site.frame.position,
  );
}
