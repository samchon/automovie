import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IKey as IPrepareStepOverKey } from "./IKey";

/** Curve keys of a rotation the key postures give. */
export function rotationKeys(
  keys: readonly IPrepareStepOverKey[],
  value: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieQuaternion,
): AutoMovieEngineMotionKeyCurve.IRotationKey[] {
  return keys.map(({ type, time, posture }) => ({
    type,
    time,
    value: value(posture),
  }));
}
