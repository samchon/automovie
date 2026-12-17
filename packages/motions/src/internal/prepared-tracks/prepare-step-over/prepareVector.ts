import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanCurve } from "../prepareHumanCurve";
import type { IKey as IPrepareStepOverKey } from "./IKey";
import type { Vector as PrepareStepOverVector } from "./Vector";
import { vectorKeys as prepareStepOverVectorKeys } from "./vectorKeys";

/** Prepare a vector track through the keys' values. */
export function prepareVector(
  keys: readonly IPrepareStepOverKey[],
  value: PrepareStepOverVector,
): (
  t: number,
) => IAutoMovieVector3 {
  return prepareReadPreparedVector(
    prepareHumanCurve({
      type: "vector",
      keys: prepareStepOverVectorKeys(keys, value),
    }),
  );
}
