import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";

/**
 * A hand that takes over its prop at entry no longer rides the previous
 * arm. Place its recorded closure under authored digit keys, as a rest
 * pose under partial animation (ozz-animation 744eb9d,
 * src/animation/runtime/blending_job.cc, BlendRestPose). Placement carries
 * tracks into film time but leaves custody declarations on the action.
 */
export function prepareContinuingGripTracks(
  part: IAutoMovieMotionHumanPreparedPart,
  duration: number,
): IAutoMovieMotionHumanPreparedJoint[] {
  const tracks: IAutoMovieMotionHumanPreparedJoint[] = [];
  for (const hold of part.holds) {
    if (hold.start !== 0 || hold.fingers === undefined) continue;
    const grip: IAutoMovieMotionHumanPreparedContact | undefined = part.contacts.find(
      (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
        contact.part === `${hold.side}Hand` && contact.kind === "grip" &&
        contact.start === 0 && contact.support.kind === "prop" &&
        contact.support.subject === hold.prop && contact.support.carries !== false,
    );
    if (grip === undefined) continue;
    const end: number = grip.end * duration;
    for (const bone of Object.keys(hold.fingers) as AutoMovieHumanoidBone[]) {
      const [x, y, z] = hold.fingers[bone]!;
      tracks.push({
        ...prepareHumanJointTrack({
          bone,
          start: 0,
          end,
          angles: [{ type: "stop", time: 0, value: { x, y, z } }],
          blend: "replace",
        }, "generatedStops"),
        entered: true,
      });
    }
  }
  return tracks;
}
