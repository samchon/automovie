import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { FRAME } from "./FRAME";
import { writeAttitude } from "./writeAttitude";

/** Write a placement as a frame that rests. */
export function writeStillFrame(
  { position, rotation }: IAutoMovieRigidTransform,
  out: Float64Array,
  at: number,
): void {
  out.fill(0, at, at + FRAME);
  out[at] = position.x;
  out[at + 1] = position.y;
  out[at + 2] = position.z;
  writeAttitude(rotation.x, rotation.y, rotation.z, rotation.w, out, at + 3);
}
