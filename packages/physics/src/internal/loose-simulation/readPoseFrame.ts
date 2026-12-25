import type { IAutoMovieRigJointMotion } from "@automovie/interface";

import { FRAME } from "../influence/FRAME";
import { writeAttitude } from "../influence/writeAttitude";
import { poseJoint } from "./poseJoint";

/** Read the frame of what a joint moves, in the axes of the joint, at rest. The values are radians and metres. */
export function readPoseFrame(
  motion: IAutoMovieRigJointMotion,
  values: readonly number[],
): Float64Array {
  const { place, turn: [x, y, z, w] } = poseJoint(motion, values);
  const out: Float64Array = new Float64Array(FRAME);
  out.set(place, 0);
  writeAttitude(x, y, z, w, out, 3);
  return out;
}
