import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";

import type { IHumanLimbKey } from "./IHumanLimbKey";

/**
 * A limb key's place as a vector key, with the rates a velocity key declares; a
 * velocity key that declares none passes through.
 */
export function keyHumanLimbPoint(
  key: IHumanLimbKey,
): AutoMovieCoreMotionKeyCurve.IVectorKey {
  if (key.type !== "velocity")
    return { type: key.type, time: key.time, value: key.goal.point };
  if (key.velocity === undefined)
    return { type: "pass", time: key.time, value: key.goal.point };
  return {
    type: "velocity",
    time: key.time,
    value: key.goal.point,
    velocity: key.velocity,
    ...(key.after === undefined ? {} : { after: key.after }),
  };
}
