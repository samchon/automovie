import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";

import type { IStepKey as IPrepareStepFootworkStepKey } from "./IStepKey";
import type { ReadVector as PrepareStepFootworkReadVector } from "./ReadVector";

/** Curve keys of a vector the key postures give. */
export function vectorKeys(
  keys: readonly IPrepareStepFootworkStepKey[],
  value: PrepareStepFootworkReadVector,
): AutoMovieEngineMotionKeyCurve.IVectorKey[] {
  return keys.map(
    ({ type, time, posture }): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
      type,
      time,
      value: value(posture),
    }),
  );
}
