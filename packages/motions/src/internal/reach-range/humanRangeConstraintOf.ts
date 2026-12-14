import { AutoMovieCoreDefaultHumanoidRom } from "@automovie/core";
import type {
  IAutoMovieBone,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

/** Read a rig constraint or the default humanoid constraint for the bone. */
export function humanRangeConstraintOf(
  bone: Pick<IAutoMovieBone, "bone" | "constraint">,
): IAutoMovieJointConstraint | null {
  return bone.constraint ?? AutoMovieCoreDefaultHumanoidRom[bone.bone] ?? null;
}
