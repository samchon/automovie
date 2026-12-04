import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanPathKey } from "./IHumanPathKey";
import { placeHumanKeys } from "./placeHumanKeys";
import { prepareHumanPathError } from "../action-preparation/prepareHumanPathError";
import { prepareKeyHumanPath } from "./prepareKeyHumanPath";

/**
 * Refine a rigid path from its sorted stop and required pass seconds.
 *
 * Use the evaluator's stop tangents when testing its combined curves.
 */
export function prepareHumanPathKeys(
  path: (t: number) => IAutoMovieRigidTransform,
  stops: readonly number[],
  required: readonly number[] = stops,
): IHumanPathKey[] {
  return prepareKeyHumanPath(path, stops)(
    placeHumanKeys({
      times: required,
      error: prepareHumanPathError(path, stops),
    }),
  );
}
