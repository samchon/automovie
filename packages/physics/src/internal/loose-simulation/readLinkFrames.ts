import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { writeStillFrame } from "../influence/writeStillFrame";
import { listJointCoordinates } from "./listJointCoordinates";
import { readPoseFrame } from "./readPoseFrame";

/**
 * Read where each link stands against the root at values of the coordinates.
 *
 * @param values Degrees and metres of each coordinate.
 */
export function readLinkFrames(
  resolved: IAutoMovieResolvedRig,
  values: ArrayLike<number>,
): readonly Float64Array[] {
  const { rig, links, coordinates } = resolved;
  const frames: Float64Array[] = [];
  for (const [link, { parent, joint }] of links.entries()) {
    const out: Float64Array = new Float64Array(FRAME);
    frames.push(out);
    if (parent < 0) {
      // The root in its own axes.
      for (const at of [3, 7, 11]) out[at] = 1;
      continue;
    }
    const { frame, motion } = rig.joints![joint];
    const [own, base]: readonly Float64Array[] = [
      new Float64Array(FRAME),
      new Float64Array(FRAME),
    ];
    writeStillFrame(frame, own, 0);
    carryFrame(frames[parent], 0, own, 0, base, 0);
    const pose: readonly number[] = listJointCoordinates(resolved, link).map(
      (one) => (coordinates[one].motion === "slide"
        ? values[one]
        : AutoMovieGeometryMath.radians(values[one])),
    );
    carryFrame(base, 0, readPoseFrame(motion, pose), 0, out, 0);
  }
  return frames;
}
