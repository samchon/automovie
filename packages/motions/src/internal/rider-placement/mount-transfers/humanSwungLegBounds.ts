import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../../body-kinematics/readHumanBone";
import { HUMAN_SWUNG_LEG_AXES } from "./HUMAN_SWUNG_LEG_AXES";
import type { AtAngleAxis } from "./prepareHumanSwungLegAt-operations/AtAngleAxis";

/**
 * Prepare the clinical limits of a swinging leg joint, in degrees.
 *
 * The hip's abduction and twist ceilings depend on the displayed flexion.
 * Use the same range reader as the support fit at both ends of the swing.
 */
export function humanSwungLegBounds(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): (axis: AtAngleAxis, flexion: number) => IAutoMovieAngleRange {
  const constraint: IAutoMovieJointConstraint | null =
    AutoMovieEngineKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    );
  if (constraint === null) {
    const open: IAutoMovieAngleRange = { min: -Infinity, max: Infinity };
    return (): IAutoMovieAngleRange => open;
  }
  const fixed: IAutoMovieAngleRange = { min: 0, max: 0 };
  const bend: IAutoMovieAngleRange = constraint.flexion ?? fixed;
  const away: ReturnType<typeof AutoMovieEngineKinematics.prepareFlexedRange> =
    AutoMovieEngineKinematics.prepareFlexedRange(
      constraint,
      HUMAN_SWUNG_LEG_AXES[1],
    );
  const twist: ReturnType<typeof AutoMovieEngineKinematics.prepareFlexedRange> =
    AutoMovieEngineKinematics.prepareFlexedRange(
      constraint,
      HUMAN_SWUNG_LEG_AXES[2],
    );
  return (axis: AtAngleAxis, flexion: number): IAutoMovieAngleRange =>
    axis === 0 ? bend : ((axis === 1 ? away : twist)(flexion) ?? fixed);
}
