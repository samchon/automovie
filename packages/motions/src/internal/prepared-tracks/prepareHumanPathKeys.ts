import type { IAutoMovieMotionError, IAutoMovieResult, IAutoMovieRigidTransform } from "@automovie/interface";

import { prepareHumanPathError } from "../action-preparation/prepareHumanPathError";
import type { IHumanPathKey } from "./IHumanPathKey";
import { placeHumanKeys } from "./placeHumanKeys";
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
): IAutoMovieResult<IHumanPathKey[], IAutoMovieMotionError, IHumanPathKey[] | null> {
  const placed = placeHumanKeys({
    times: required,
    error: prepareHumanPathError(path, stops),
  });
  const read = prepareKeyHumanPath(path, stops);
  return placed.success
    ? { ...placed, value: read(placed.value) }
    : { ...placed, value: placed.value === null ? null : read(placed.value) };
}
