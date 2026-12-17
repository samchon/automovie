import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_RHYTHM } from "../compose/HUMAN_TRUNK_POSE_RHYTHM";
import { prepareHumanTrunkPoseAddInclination } from "./prepareHumanTrunkPoseAddInclination";
import { prepareHumanTrunkPoseIncline } from "./prepareHumanTrunkPoseIncline";

/**
 * A forward trunk inclination whose pelvis keeps its own time: the pelvis
 * takes the rhythm's share of the whole inclination by its own share of the
 * movement, within the room the legs leave it, and the spine takes the rest
 * by the movement's share, plus whatever the pelvis's room turns away. With
 * equal shares it is `incline` of the inclination at that share. A backward
 * inclination is the pelvis alone, by the movement's share.
 * Returns: The reader of the pelvis pitch, degrees, and the joints with the
 * flexion added, from the posture's joints, the trunk's forward inclination at
 * the movement's end, degrees, the pelvis's ratio of its own movement, 0 to 1,
 * the movement's ratio, 0 to 1, which the spine keeps, and the most the pelvis
 * may take now, degrees.
 */
export function prepareHumanTrunkPoseInclineLed(): (
  joints: IAutoMovieMotionHumanPosture["joints"],
  inclination: number,
  pelvisRatio: number,
  spineRatio: number,
  pelvisLimit: number,
) => IAutoMovieMotionHumanTrunk.IInclineResult {
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const lumbar: number = HUMAN_TRUNK_POSE_RHYTHM.lumbar /
    (HUMAN_TRUNK_POSE_RHYTHM.lumbar +
    HUMAN_TRUNK_POSE_RHYTHM.thorax);
  const addSpine: ReturnType<typeof prepareHumanTrunkPoseAddInclination> =
    prepareHumanTrunkPoseAddInclination(lumbar);
  const addChest: ReturnType<typeof prepareHumanTrunkPoseAddInclination> =
    prepareHumanTrunkPoseAddInclination(1 - lumbar);
  return (
    joints: IAutoMovieMotionHumanPosture["joints"],
    inclination: number,
    pelvisRatio: number,
    spineRatio: number,
    pelvisLimit: number,
  ): IAutoMovieMotionHumanTrunk.IInclineResult => {
    if (inclination <= 0)
      return incline(joints, inclination * spineRatio, pelvisLimit);
    const whole: number = HUMAN_TRUNK_POSE_RHYTHM.pelvis * inclination;
    const wanted: number = whole * pelvisRatio;
    const pelvis: number = Math.max(0, Math.min(wanted, pelvisLimit));
    const spine: number =
      (inclination - whole) * spineRatio + (wanted - pelvis);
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
