import { prepareHumanCurve } from "../prepareHumanCurve";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";

import type { IStepKey as IPrepareStepFootworkStepKey } from "./IStepKey";
import type { ReadVector as PrepareStepFootworkReadVector } from "./ReadVector";
import type { ReadTrack as PrepareStepFootworkReadTrack } from "./ReadTrack";
import { vectorKeys as prepareStepFootworkVectorKeys } from "./vectorKeys";

/** Prepare a vector track through the keys' values. */
export function prepareVector(keys: readonly IPrepareStepFootworkStepKey[], value: PrepareStepFootworkReadVector): PrepareStepFootworkReadTrack {
  return prepareReadPreparedVector(
    prepareHumanCurve({
      type: "vector",
      keys: prepareStepFootworkVectorKeys(keys, value),
    }),
  );
}
