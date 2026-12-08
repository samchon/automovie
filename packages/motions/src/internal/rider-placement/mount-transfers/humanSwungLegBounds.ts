import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../../body-kinematics/readHumanBone";
import { HUMAN_SWUNG_LEG_AXES } from "./HUMAN_SWUNG_LEG_AXES";

/**
 * A joint axis's range, degrees: the range table's, zero for an immobile
 * axis, open for an unconstrained one.
 */
export function humanSwungLegBounds(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  axis: number,
): readonly [number, number] {
  const constraint: IAutoMovieJointConstraint | null =
    AutoMovieEngineKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    );
  const range: IAutoMovieAngleRange | null | undefined =
    constraint === null ? undefined : constraint[HUMAN_SWUNG_LEG_AXES[axis]!];
  if (range === null) return [0, 0];
  return [range?.min ?? -Infinity, range?.max ?? Infinity];
}
