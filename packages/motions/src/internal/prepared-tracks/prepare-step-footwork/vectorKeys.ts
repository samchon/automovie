import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";

import type { IStepKey as IPrepareStepFootworkStepKey } from "./IStepKey";
import type { ReadVector as PrepareStepFootworkReadVector } from "./ReadVector";

/** Curve keys of a vector the key postures give. */
export function vectorKeys(
  keys: readonly IPrepareStepFootworkStepKey[],
  value: PrepareStepFootworkReadVector,
): AutoMovieCoreMotionKeyCurve.IVectorKey[] {
  return keys.map(
    ({ type, time, posture }): AutoMovieCoreMotionKeyCurve.IVectorKey => ({
      type,
      time,
      value: value(posture),
    }),
  );
}
