import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_RHYTHM } from "../../compose/internal/HUMAN_TRUNK_POSE_RHYTHM";
import { prepareHumanTrunkPoseAddInclination } from "./prepareHumanTrunkPoseAddInclination";
import { prepareHumanTrunkPosePelvisPitch } from "../../compose/internal/prepareHumanTrunkPosePelvisPitch";

/*
 * A trunk inclined forward by an angle shared by the lumbopelvic rhythm: the
 * pelvis pitch it takes and the spine and chest flexion added to the given
 * joints. A backward inclination is the pelvis alone, since leaning back is a
 * pelvic tilt.
 * Returns: The reader of the pelvis pitch, degrees, and the joints with the
 * flexion added, from the posture's joints, the forward inclination of the
 * trunk, degrees, and the most the pelvis may take, degrees (`pelvisLimit`),
 * the spine taking the rest.
 */
export function prepareHumanTrunkPoseIncline(): (
  joints: IAutoMovieMotionHumanPosture["joints"],
  inclination: number,
  pelvisLimit?: number,
) => IAutoMovieMotionHumanTrunk.IInclineResult {
  const pelvisPitch: (inclination: number, pelvisLimit?: number) => number =
    prepareHumanTrunkPosePelvisPitch();
  const lumbar: number = HUMAN_TRUNK_POSE_RHYTHM.lumbar / (HUMAN_TRUNK_POSE_RHYTHM.lumbar + HUMAN_TRUNK_POSE_RHYTHM.thorax);
  const addSpine: ReturnType<typeof prepareHumanTrunkPoseAddInclination> =
    prepareHumanTrunkPoseAddInclination(lumbar);
  const addChest: ReturnType<typeof prepareHumanTrunkPoseAddInclination> =
    prepareHumanTrunkPoseAddInclination(1 - lumbar);
  return (
    joints: IAutoMovieMotionHumanPosture["joints"],
    inclination: number,
    pelvisLimit: number = Infinity,
  ): IAutoMovieMotionHumanTrunk.IInclineResult => {
    if (inclination <= 0) return { pitch: inclination, joints };
    const pelvis: number = pelvisPitch(inclination, pelvisLimit);
    const spine: number = inclination - pelvis;
    return {
      pitch: pelvis,
      joints: {
        ...joints,
        spine: addSpine(joints.spine, spine),
        chest: addChest(joints.chest, spine),
      },
    };
  };
}
