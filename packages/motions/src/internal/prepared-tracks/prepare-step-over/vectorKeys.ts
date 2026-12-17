import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";

import type { IKey as IPrepareStepOverKey } from "./IKey";
import type { Vector as PrepareStepOverVector } from "./Vector";

/** Curve keys of a vector the key postures give. */
export function vectorKeys(
  keys: readonly IPrepareStepOverKey[],
  value: PrepareStepOverVector,
): AutoMovieCoreMotionKeyCurve.IVectorKey[] {
  return keys.map(({ type, time, posture }) => ({
    type,
    time,
    value: value(posture),
  }));
}
