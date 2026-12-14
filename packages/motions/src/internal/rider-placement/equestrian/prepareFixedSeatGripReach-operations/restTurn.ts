import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieBone } from "@automovie/interface";

import { LEFT } from "../../../reference-frames/LEFT";
import { angle } from "./angle";

/**
 * Rotation of the bone's lateral axis due to its fixed bind transform.
 */
export function restTurn(bone: IAutoMovieBone): number {
  return angle(
    AutoMovieCoreQuaternion.rotateVector(bone.rest.rotation, LEFT).x,
  );
}
