import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

import { places as placeHumanSimulationImpulsesPlaces } from "./places";

/**
 * The profile segment carrying a rig bone: its own, or its nearest
 * ancestor's.
 * Parameter body: The body, for its rig's parents.
 * Parameter profile: The profile whose segments carry the bone.
 * Returns: Of the rig bone, the segment's bone; the rig's root when no
 * ancestor carries one.
 */
export function prepareCarrier(
  body: IAutoMovieMotionHumanBody,
  profile: IAutoMoviePhysicalProfile,
): (bone: AutoMovieHumanoidBone) => AutoMovieHumanoidBone {
  const segments: readonly (number | undefined)[] = placeHumanSimulationImpulsesPlaces(
    profile,
  );
  return (bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone => {
    let index: number = AutoMovieEngineBoneIndex[bone];
    let at: IAutoMovieBone = body.bones[index]!;
    while (segments[index] === undefined && at.parent !== null) {
      index = AutoMovieEngineBoneIndex[at.parent];
      at = body.bones[index]!;
    }
    return at.bone;
  };
}
