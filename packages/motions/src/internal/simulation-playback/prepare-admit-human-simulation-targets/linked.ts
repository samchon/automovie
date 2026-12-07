import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

import type { ILink } from "./ILink";
import { boneIndex } from "./boneIndex";

/**
 * The joints below a segment, parent first, each branch to its end.
 */
export function linked(
  profile: IAutoMoviePhysicalProfile,
  bone: string,
): readonly ILink[] {
  return profile.joints
    .filter((joint: IAutoMoviePhysicalJoint): boolean => joint.parent === bone)
    .flatMap((joint: IAutoMoviePhysicalJoint): readonly ILink[] => [
      {
        joint,
        parent: boneIndex(joint.parent),
        child: boneIndex(joint.child),
        anchor: AutoMovieEngineQuaternion.inverse(joint.childFrame.rotation),
        project: AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation(joint),
        parentPoint: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          joint.parentFrame.position,
        ),
      },
      ...linked(profile, joint.child),
    ]);
}
