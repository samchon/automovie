import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanCurve } from "../prepareHumanCurve";
import type { IStepKey as IPrepareStepFootworkStepKey } from "./IStepKey";
import type { ReadTrack as PrepareStepFootworkReadTrack } from "./ReadTrack";
import type { ReadVector as PrepareStepFootworkReadVector } from "./ReadVector";
import { vectorKeys as prepareStepFootworkVectorKeys } from "./vectorKeys";

/** Prepare a vector track through the keys' values. */
export function prepareVector(
  keys: readonly IPrepareStepFootworkStepKey[],
  value: PrepareStepFootworkReadVector,
): PrepareStepFootworkReadTrack {
  return prepareReadPreparedVector(
    prepareHumanCurve({
      type: "vector",
      keys: prepareStepFootworkVectorKeys(keys, value),
    }),
  );
}
