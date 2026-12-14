import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IKey as IPrepareStepOverKey } from "./IKey";

/** Curve keys of a rotation the key postures give. */
export function rotationKeys(
  keys: readonly IPrepareStepOverKey[],
  value: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieQuaternion,
): AutoMovieCoreMotionKeyCurve.IRotationKey[] {
  return keys.map(({ type, time, posture }) => ({
    type,
    time,
    value: value(posture),
  }));
}
