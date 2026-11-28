import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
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
 * Parameter displayed: The displayed world segment frames, every segment.
 * Returns: Fresh admissible world segment frames.
 */
export function admitHumanSimulationTargets(
  profile: IAutoMoviePhysicalProfile,
  displayed: Readonly<Record<string, IAutoMovieRigidTransform>>,
): Record<string, IAutoMovieRigidTransform> {
  const children: Map<string, IAutoMoviePhysicalJoint[]> = new Map();
  for (const joint of profile.joints)
    children.set(joint.parent, [...(children.get(joint.parent) ?? []), joint]);
  const root: IAutoMoviePhysicalSegment = profile.segments.find(
    (segment: IAutoMoviePhysicalSegment): boolean =>
      !profile.joints.some(
        (joint: IAutoMoviePhysicalJoint): boolean =>
          joint.child === segment.bone,
      ),
  )!;
  const admitted: Record<string, IAutoMovieRigidTransform> = {
    [root.bone]: structuredClone(displayed[root.bone]!),
  };
  function walk(bone: string): void {
    for (const joint of children.get(bone) ?? []) {
      const parent: IAutoMovieRigidTransform = admitted[joint.parent]!;
      const relative: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            displayed[joint.parent]!.rotation,
            joint.parentFrame.rotation,
          ),
        ),
        AutoMovieEngineQuaternion.multiply(
          displayed[joint.child]!.rotation,
          joint.childFrame.rotation,
        ),
      );
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          parent.rotation,
          joint.parentFrame.rotation,
        ),
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEnginePhysics.projectPhysicalJointRotation(joint, relative),
          AutoMovieEngineQuaternion.inverse(joint.childFrame.rotation),
        ),
      );
      admitted[joint.child] = {
        position: AutoMovieEngineVector3.subtract(
          AutoMovieEnginePhysics.physicalSupportPoint(
            parent,
            joint.parentFrame.position,
          ),
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            joint.childFrame.position,
          ),
        ),
        rotation,
      };
      walk(joint.child);
    }
  }
  walk(root.bone);
  return admitted;
}
