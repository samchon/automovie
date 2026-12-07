import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
} from "@automovie/interface";

import type { ILink } from "./ILink";
import { prepareMobile } from "./prepareMobile";
import { rest } from "./rest";

/**
 * A bone and those below it, parent first, each branch to its end.
 */
export function linked(
  body: IAutoMovieMotionHumanBody,
  profile: IAutoMoviePhysicalProfile,
  bone: IAutoMovieBone,
  above: number | undefined,
): readonly ILink[] {
  const index: number = AutoMovieEngineBoneIndex[bone.bone];
  const segment: number = profile.segments.findIndex(
    (each: IAutoMoviePhysicalSegment): boolean => each.bone === bone.bone,
  );
  const joint: IAutoMoviePhysicalJoint | undefined = profile.joints.find(
    ({ child }: IAutoMoviePhysicalJoint): boolean => child === bone.bone,
  );
  return [
    {
      bone,
      index,
      above,
      segment: segment === -1 ? undefined : segment,
      joint:
        joint === undefined
          ? undefined
          : {
              joint,
              parent:
                AutoMovieEngineBoneIndex[joint.parent as AutoMovieHumanoidBone],
              anchor: AutoMovieEngineQuaternion.inverse(
                joint.childFrame.rotation,
              ),
              project:
                AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation(
                  joint,
                ),
              relative:
                AutoMovieEnginePhysics.preparePhysicalJointRelativeRotation(
                  joint,
                ),
              mobile:
                joint.axes.length < 3 && joint.order === undefined
                  ? prepareMobile(bone.bone, joint)
                  : undefined,
            },
      inverse: AutoMovieEngineQuaternion.inverse(bone.rest.rotation),
      neutral: [
        rest(bone.bone, "flexion"),
        rest(bone.bone, "abduction"),
        rest(bone.bone, "twist"),
      ],
    },
    ...(body.topology.children[index] ?? []).flatMap(
      (child: IAutoMovieBone): readonly ILink[] =>
        linked(body, profile, child, index),
    ),
  ];
}
