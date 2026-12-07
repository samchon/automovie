import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ILink } from "./prepare-admit-human-simulation-targets/ILink";
import { boneIndex } from "./prepare-admit-human-simulation-targets/boneIndex";
import { linked } from "./prepare-admit-human-simulation-targets/linked";

/**
 * A displayed pose's segment frames as the solver can hold them: every joint's
 * relative rotation projected into the profile's own joint limits, and every
 * segment placed from its parent through the joint's anchors.
 *
 * The rig's range of motion and the profile's joint limits are two descriptions
 * of one body, and a displayed pose that satisfies the first can pass the
 * second by a fraction of a milliradian (a thumb's), or carry an anchor offset
 * where the rig articulates a bone the profile does not carry. The solver
 * returns a subtree to its targets exactly and refuses a target outside its
 * joints (`assertPhysicalReturnPath`), so the window hands it targets inside
 * them: the root's frame as displayed, each child at its displayed relative
 * rotation projected by the engine's own projection
 * (`projectPhysicalJointRotation`), parent first.
 * Parameter profile: The performer's physical profile.
 * Returns: Of the displayed bones, every segment among them, fresh admissible
 * world segment frames.
 */
export function prepareAdmitHumanSimulationTargets(
  profile: IAutoMoviePhysicalProfile,
): (
  displayed: IAutoMovieResolvedBones,
) => Record<string, IAutoMovieRigidTransform> {
  const root: IAutoMoviePhysicalSegment = profile.segments.find(
    (segment: IAutoMoviePhysicalSegment): boolean =>
      !profile.joints.some(
        (joint: IAutoMoviePhysicalJoint): boolean =>
          joint.child === segment.bone,
      ),
  )!;
  const first: number = boneIndex(root.bone);
  const links: readonly ILink[] = linked(profile, root.bone);
  return (
    displayed: IAutoMovieResolvedBones,
  ): Record<string, IAutoMovieRigidTransform> => {
    const base: IAutoMovieResolvedBone = displayed[first]!;
    const frames: IAutoMovieRigidTransform[] = [];
    frames[first] = {
      position: { ...base.worldPosition },
      rotation: { ...base.worldRotation },
    };
    const admitted: Record<string, IAutoMovieRigidTransform> = {
      [root.bone]: frames[first]!,
    };
    for (const { joint, parent, child, anchor, project, parentPoint } of links) {
      const above: IAutoMovieRigidTransform = frames[parent]!;
      const relative: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            displayed[parent]!.worldRotation,
            joint.parentFrame.rotation,
          ),
        ),
        AutoMovieEngineQuaternion.multiply(
          displayed[child]!.worldRotation,
          joint.childFrame.rotation,
        ),
      );
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          above.rotation,
          joint.parentFrame.rotation,
        ),
        AutoMovieEngineQuaternion.multiply(project(relative), anchor),
      );
      frames[child] = {
        position: AutoMovieEngineVector3.subtract(
          parentPoint(above),
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            joint.childFrame.position,
          ),
        ),
        rotation,
      };
      admitted[joint.child] = frames[child]!;
    }
    return admitted;
  };
}
