import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePose,
  IAutoMoviePoseJointCodec,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

/*
 * A displayed pose with the solver's bones laid over it: every bone whose
 * segment the solver owns at the instant takes its articulation from the solved
 * state, and every other bone keeps the kinematic pose's own.
 *
 * A rig bone's world rotation is its parent's times its rest rotation times its
 * articulation (`resolvePoseBone`). A bone on a three-axis joint takes the
 * articulation `inverse(rest) * inverse(parent) * world`, lowered to clinical
 * angles by the rig's codec (`AutoMovieEngineKinematics.poseJointCodec`) exactly: the angles compose back
 * to the solved rotation. A joint with fewer axes is read in its reduced
 * coordinates, as a generalized-coordinate model keeps it: a revolute joint's
 * transform is a function of its own coordinates alone (Featherstone 2008,
 * Rigid Body Dynamics Algorithms, ch. 4, joint models; MuJoCo's hinge, whose
 * body frames follow from `qpos`), so the solver's drift off a locked axis is
 * not displayed. One that declares the rig's sequential chart
 * (`IAutoMoviePhysicalJoint.order`) takes its solved joint rotation admitted to
 * its own set by the engine's projection (`projectPhysicalJointRotation`: each
 * chart angle in its free axis's range, a locked one at zero), laid on the
 * displayed parent and lowered by the codec. Any other bone on a joint with
 * fewer axes is read on its own mobile axes: the solver keeps such a joint on
 * the coordinates of its free axes (`projectPhysicalJointRotation`: with
 * positive w each free coordinate is `2 atan(q.axis / w)` and a locked one is
 * held at zero), so each free coordinate is the joint's exact representation,
 * and it maps back to its clinical axis through the axis's channel, sign and
 * the clinical rest frame (`AutoMovieHumanCanonicalProfile.axesOf`); a locked
 * clinical axis reads as rest. The coordinate chart of these axes is not the
 * clinical chart, so the displayed bone can differ from the solved one where
 * both mobile axes turn (a design debt of the profile, whose rig-axis limits
 * differ from the clinical ranges they are read from). Children are read
 * against the displayed parent, so no difference passes down the chain. An
 * owned root keeps its own articulation and moves the pose's root transform
 * instead. A bone welded into a solved carrier has no segment of its own, so it
 * keeps the kinematic pose's articulation laid on the displayed carrier, as
 * Godot's physical bone simulator leaves every bone without a physical bone to
 * the skeleton's own pose under its simulated parent (godotengine/godot
 * `scene/3d/physics/physical_bone_simulator_3d.cpp`, `_process_modification`,
 * lines 365-372 at eabb9a63d4bc70cd87e50d6af152f841ea549972, MIT, "Copyright
 * (c) 2014-present Godot Engine contributors"): the welded bones meet the
 * kinematic pose at both ends of the window with no step, and inside it they
 * may differ from the colliders the solver welded at the neutral pose by the
 * articulation the plan gives them. Positions follow the rotations through the
 * rig's rest translations; the solver's joint drift, within its contact
 * tolerance, is not displayed, so a displayed distal end may lie off its solved
 * collider by the drift the reduced readout drops. A pose with no owned bone is
 * returned as given.
 * Parameter body: The performer's body, the rig the pose articulates.
 * Parameter codec: The rig's joint codec, built with the body's joint axes and the
 * humanoid rest frames.
 * Parameter profile: The profile the window solved, its joints' free axes.
 * Parameter kinematic: The pose the window replaces, at the same instant.
 * Parameter frame: The solver's world states of this performer's segments, by bone.
 * Parameter owned: The bones the solver owns at the instant.
 * Returns: The displayed pose.
 */
export function readHumanSimulatedPose(
  body: IAutoMovieMotionHumanBody,
  codec: IAutoMoviePoseJointCodec.ICodec,
  profile: IAutoMoviePhysicalProfile,
  kinematic: IAutoMoviePose,
  frame: IAutoMoviePhysicalFrame["bodies"][string],
  owned: readonly string[],
): IAutoMoviePose {
  if (owned.length === 0) return kinematic;
  const joints: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of kinematic.joints)
    joints[AutoMovieEngineBoneIndex[joint.bone]] = joint;
  const replaced: (IAutoMovieJointPose | undefined)[] = [];
  const world: (IAutoMovieQuaternion | undefined)[] = [];
  let root: IAutoMovieTransform | null = kinematic.root;

  // The articulation a joint record stands for; a null angle reads at the
  // clinical rest, the rig angle zero, as forward kinematics reads it.
  function articulation(bone: AutoMovieHumanoidBone): IAutoMovieQuaternion {
    const joint: IAutoMovieJointPose | undefined =
      replaced[AutoMovieEngineBoneIndex[bone]] ??
      joints[AutoMovieEngineBoneIndex[bone]];
    return joint === undefined
      ? AutoMovieEngineQuaternion.identity()
      : codec.rotation(bone, [
          joint.flexion ?? rest(bone, "flexion"),
          joint.abduction ?? rest(bone, "abduction"),
          joint.twist ?? rest(bone, "twist"),
        ]);
  }

  function walk(bone: IAutoMovieBone, parent: IAutoMovieQuaternion): void {
    const index: number = AutoMovieEngineBoneIndex[bone.bone];
    const solved:
      | IAutoMoviePhysicalFrame["bodies"][string][string]
      | undefined = owned.includes(bone.bone) ? frame[bone.bone] : undefined;
    const joint: IAutoMoviePhysicalJoint | undefined =
      solved === undefined
        ? undefined
        : profile.joints.find(
            (candidate: IAutoMoviePhysicalJoint): boolean =>
              candidate.child === bone.bone,
          );
    if (solved !== undefined && bone.parent === null) {
      // The root bone keeps its articulation; the root transform carries
      // the solver's placement: world = rootRotation * rest * articulation.
      const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        bone.rest.rotation,
        articulation(bone.bone),
      );
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        solved.rotation,
        AutoMovieEngineQuaternion.inverse(local),
      );
      root = {
        translation: AutoMovieEngineVector3.subtract(
          solved.position,
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            bone.rest.translation,
          ),
        ),
        rotation,
        scale: kinematic.root?.scale ?? { x: 1, y: 1, z: 1 },
      };
      world[index] = solved.rotation;
    } else if (
      solved !== undefined &&
      joint !== undefined &&
      joint.axes.length < 3 &&
      joint.order === undefined &&
      frame[joint.parent] !== undefined
    ) {
      replaced[index] = mobile(bone.bone, joint, frame);
      world[index] = AutoMovieEngineQuaternion.multiply(
          parent,
          AutoMovieEngineQuaternion.multiply(
            bone.rest.rotation,
            articulation(bone.bone),
          ),
        );
    } else if (
      solved !== undefined &&
      joint !== undefined &&
      joint.axes.length < 3 &&
      frame[joint.parent] !== undefined &&
      world[AutoMovieEngineBoneIndex[joint.parent as AutoMovieHumanoidBone]] !==
        undefined
    ) {
      // A fewer-axis joint in its sequential chart, read in reduced
      // coordinates: the solved joint rotation admitted to the joint's own
      // set, its locked angles at rest, and laid on the displayed parent.
      const shown: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          world[
            AutoMovieEngineBoneIndex[joint.parent as AutoMovieHumanoidBone]
          ]!,
          joint.parentFrame.rotation,
        ),
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEnginePhysics.projectPhysicalJointRotation(
            joint,
            AutoMovieEnginePhysics.physicalJointRelativeRotation(
              {
                [joint.parent]: frame[joint.parent]!,
                [joint.child]: solved,
              },
              joint,
            ),
          ),
          AutoMovieEngineQuaternion.inverse(joint.childFrame.rotation),
        ),
      );
      const [flexion, abduction, twist]: [number, number, number] =
        codec.angles(
          bone.bone,
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(bone.rest.rotation),
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(parent),
              shown,
            ),
          ),
        );
      replaced[index] = { bone: bone.bone, flexion, abduction, twist };
      world[index] = shown;
    } else if (solved !== undefined) {
      const relative: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(bone.rest.rotation),
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(parent),
          solved.rotation,
        ),
      );
      const [flexion, abduction, twist]: [number, number, number] =
        codec.angles(bone.bone, relative);
      replaced[index] = { bone: bone.bone, flexion, abduction, twist };
      world[index] = solved.rotation;
    } else
      world[index] = AutoMovieEngineQuaternion.multiply(
          parent,
          AutoMovieEngineQuaternion.multiply(
            bone.rest.rotation,
            articulation(bone.bone),
          ),
        );
    for (const child of body.topology.children[index] ?? [])
      walk(child, world[index]!);
  }
  for (const bone of body.skeleton.bones)
    if (bone.parent === null)
      walk(
        bone,
        kinematic.root?.rotation ?? AutoMovieEngineQuaternion.identity(),
      );

  // Unowned joints keep their records; replaced bones absent from the
  // kinematic pose follow it in rig order.
  return {
    ...kinematic,
    root,
    joints: [
      ...kinematic.joints.map(
        (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
          replaced[AutoMovieEngineBoneIndex[joint.bone]] ?? joint,
      ),
      ...body.skeleton.bones.flatMap(
        ({ bone }: IAutoMovieBone): readonly IAutoMovieJointPose[] => {
          const index: number = AutoMovieEngineBoneIndex[bone];
          const joint: IAutoMovieJointPose | undefined = replaced[index];
          return joint === undefined || joints[index] !== undefined
            ? []
            : [joint];
        },
      ),
    ],
  };
}

/*
 * A clinical axis's rest, degrees: the angle whose rig angle is zero.
 */
function rest(
  bone: AutoMovieHumanoidBone,
  axis: AutoMovieClinicalAxis,
): number {
  return AutoMovieEngineHumanoidRestFrame[bone]?.[axis]?.neutral ?? 0;
}

/*
 * A fewer-axis joint's clinical record from the solver's free coordinates: each
 * free axis's coordinate `2 atan(q.axis / w)` in degrees, mapped to its
 * clinical axis as `rest + coordinateSign * angle`, the inverse of the
 * profile's `sign * (clinical - rest) / restSign` reading; a clinical axis with
 * no free axis reads null, its rest.
 */
function mobile(
  bone: AutoMovieHumanoidBone,
  joint: IAutoMoviePhysicalJoint,
  frame: IAutoMoviePhysicalFrame["bodies"][string],
): IAutoMovieJointPose {
  const q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(
      AutoMovieEngineQuaternion.multiply(
        frame[joint.parent]!.rotation,
        joint.parentFrame.rotation,
      ),
    ),
    AutoMovieEngineQuaternion.multiply(
      frame[bone]!.rotation,
      joint.childFrame.rotation,
    ),
  );
  const sign: number = q.w < 0 ? -1 : 1;
  const record: IAutoMovieJointPose = {
    bone,
    flexion: null,
    abduction: null,
    twist: null,
  };
  for (const axis of joint.axes) {
    const clinical: string = axis.channel.slice(
      axis.channel.lastIndexOf(".") + 1,
    );
    if (
      clinical !== "flexion" &&
      clinical !== "abduction" &&
      clinical !== "twist"
    )
      continue;
    const coordinate: number =
      (2 * Math.atan2(q[axis.axis] * sign, Math.abs(q.w)) * 180) / Math.PI;
    record[clinical] =
      rest(bone, clinical) + (axis.coordinateSign ?? 1) * coordinate;
  }
  return record;
}
