import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { RIFLE_REQUIRED_AFFORDANCES } from "./RIFLE_REQUIRED_AFFORDANCES";

/**
 * Verify that the named rifle prop exists and declares the two-handed
 * percussion-rifle affordances (`butt`, `muzzle`, `grip`, `foreEnd`,
 * `trigger`).
 *
 * @param context The action context providing the prop reader.
 * @param rifle The rifle prop subject id.
 * @returns The prop reader or an `affordance` finding listing the missing site.
 */
export function validateRifleAffordances(
  context: IAutoMovieMotionHumanActionContext,
  rifle: string,
): IAutoMovieResult<IAutoMovieMotionHumanPropReader, IAutoMovieMotionError, null> {
  const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    rifle,
  );
  if (!bound.success) return bound;
  const affordances: readonly string[] = (
    bound.value.prop.affordances ?? []
  ).map((item): string => item.id);
  for (const required of RIFLE_REQUIRED_AFFORDANCES) {
    if (!affordances.includes(required))
      return refuseHumanMotion(
        {
          kind: "affordance",
          axis: "rifle",
          value: required,
          feasible: { kind: "alternatives", values: [...affordances] },
          reason: `rifle "${rifle}" lacks the "${required}" affordance required for two-handed rifle drill`,
          fix: "use a percussion rifle archetype declaring butt, muzzle, grip, foreEnd and trigger",
        },
        context.offset,
      );
  }
  return bound;
}
