import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { sameInputsJoints } from "../../locomotion/stationary-seat-admission/sameInputsJoints";
import { sameInputsVector } from "../../locomotion/stationary-seat-admission/sameInputsVector";
import type { IContactKey } from "./IContactKey";

/**
 * A stopped curve holds its final value through release. Keep a release
 * key whenever the support changes during that hold, including a return
 * to the same endpoint. The displayed grip still checks every observation.
 */
export function pushGripStops(
  stops: readonly IContactKey[],
  observations: readonly IContactKey[],
  end: number,
): readonly IContactKey[] {
  if (stops[stops.length - 1]!.time === end) return stops;
  const stop: IContactKey = stops[stops.length - 2]!;
  const initial: IAutoMovieMotionHumanPosture = stop.posture;
  // The underlay writes joints. Separate limb or digit goals can change
  // the fitted posture even when its direct angles coincide.
  for (let i: number = observations.length - 1; i >= 0; --i) {
    const key: IContactKey = observations[i]!;
    if (key.time < end) break;
    const current: IAutoMovieMotionHumanPosture = key.posture;
    if (key.frame !== stop.frame ||
        current.rotation !== undefined || current.digits !== undefined ||
        Object.keys(current.limbs).length !== 0 ||
        !Object.is(current.compression, initial.compression) ||
        !Object.is(current.yaw, initial.yaw) ||
        !Object.is(current.pitch, initial.pitch) ||
        !Object.is(current.roll, initial.roll) ||
        !sameInputsVector(current.root, initial.root) ||
        !sameInputsJoints(current.joints, initial.joints))
      return stops;
  }
  return stops.slice(0, -1);
}
