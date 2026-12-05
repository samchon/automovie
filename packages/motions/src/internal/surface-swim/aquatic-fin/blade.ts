import type { IAutoMovieAffordance } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";

/**
 * The two worn fins' blade area, square metres, from the named fin's `blade`.
 */
export function blade(context: AquaticPostureContext): number {
  const id: string | undefined = context.params.prop;
  const face: IAutoMovieAffordance | undefined =
    id === undefined
      ? undefined
      : (context.prop(id).prop.affordances ?? []).find(
          (a: IAutoMovieAffordance): boolean => a.id === "blade",
        );
  if (face?.width === undefined || face.depth === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: id ?? null,
      reason: "fin swimming reads the worn fin's blade",
      fix: "name a worn fin with a `blade` contact in prop",
    });
  return face.width * face.depth;
}
