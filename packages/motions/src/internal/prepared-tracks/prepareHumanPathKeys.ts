import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanPathKey } from "./IHumanPathKey";
import { placeHumanKeys } from "./placeHumanKeys";
import { prepareHumanPathError } from "../action-preparation/prepareHumanPathError";
import { prepareKeyHumanPath } from "./prepareKeyHumanPath";

/*
 * A rigid path's keys over its sorted stop and required pass seconds.
 * Refine the combined curves using the same stop tangents as the evaluator.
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
