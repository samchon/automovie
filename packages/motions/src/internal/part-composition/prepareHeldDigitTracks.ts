import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";

/** Carry the entered closure under any later opening or digit articulation. */
export function prepareHeldDigitTracks(
  fingers: IAutoMovieMotionPropHold["fingers"],
  end: number,
): IAutoMovieMotionHumanPreparedJoint[] {
  if (fingers === undefined) return [];
  return (Object.keys(fingers) as AutoMovieHumanoidBone[]).map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => {
      const [x, y, z] = fingers[bone]!;
      return {
        ...prepareHumanJointTrack({
          bone,
          start: 0,
          end,
          angles: [{ type: "stop", time: 0, value: { x, y, z } }],
          blend: "replace",
        }, "generatedStops"),
        entered: true,
      };
    },
  );
}
