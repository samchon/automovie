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
  IAutoMoviePhysicalSegment,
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
 * Returns: Of the pose the window replaces, the solver's world states of this
 * performer's segments, by bone, at the same instant, and by the profile's
 * segment whether the solver owns it there, the displayed pose.
 */
export function prepareReadHumanSimulatedPose(
  body: IAutoMovieMotionHumanBody,
  codec: IAutoMoviePoseJointCodec.ICodec,
  profile: IAutoMoviePhysicalProfile,
): (
  kinematic: IAutoMoviePose,
  frame: IAutoMoviePhysicalFrame["bodies"][string],
  owned: readonly boolean[],
) => IAutoMoviePose {
  const links: readonly ILink[] = body.skeleton.bones
    .filter(({ parent }: IAutoMovieBone): boolean => parent === null)
    .flatMap((bone: IAutoMovieBone): readonly ILink[] =>
      linked(body, profile, bone, undefined),
    );
  const order: readonly number[] = body.skeleton.bones.map(
    ({ bone }: IAutoMovieBone): number => AutoMovieEngineBoneIndex[bone],
  );
  return (
    kinematic: IAutoMoviePose,
    frame: IAutoMoviePhysicalFrame["bodies"][string],
    owned: readonly boolean[],
  ): IAutoMoviePose => {
    if (!owned.includes(true)) return kinematic;
    const joints: (IAutoMovieJointPose | undefined)[] = [];
    for (const joint of kinematic.joints)
      joints[AutoMovieEngineBoneIndex[joint.bone]] = joint;
    const replaced: (IAutoMovieJointPose | undefined)[] = [];
    const world: (IAutoMovieQuaternion | undefined)[] = [];
    let root: IAutoMovieTransform | null = kinematic.root;
    for (const link of links) {
      const { bone, index, above, segment, joint, inverse, neutral }: ILink =
        link;
      const parent: IAutoMovieQuaternion =
        above === undefined
          ? (kinematic.root?.rotation ?? AutoMovieEngineQuaternion.identity())
          : world[above]!;
      const solved:
        | IAutoMoviePhysicalFrame["bodies"][string][string]
        | undefined =
        segment !== undefined && owned[segment] === true
          ? frame[bone.bone]
          : undefined;

      // The articulation a joint record stands for; a null angle reads at the
      // clinical rest, the rig angle zero, as forward kinematics reads it.
      function articulation(
        record: IAutoMovieJointPose | undefined,
      ): IAutoMovieQuaternion {
        return record === undefined
          ? AutoMovieEngineQuaternion.identity()
          : codec.rotation(index, [
              record.flexion ?? neutral[0],
              record.abduction ?? neutral[1],
              record.twist ?? neutral[2],
            ]);
      }
      if (solved !== undefined && bone.parent === null) {
        // The root bone keeps its articulation; the root transform carries
        // the solver's placement: world = rootRotation * rest * articulation.
        const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          bone.rest.rotation,
          articulation(joints[index]),
        );
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.multiply(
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
        joint?.mobile !== undefined &&
        frame[joint.joint.parent] !== undefined
      ) {
        const record: IAutoMovieJointPose = joint.mobile(frame);
        replaced[index] = record;
        world[index] = AutoMovieEngineQuaternion.multiply(
          parent,
          AutoMovieEngineQuaternion.multiply(
            bone.rest.rotation,
            articulation(record),
          ),
        );
      } else if (
        solved !== undefined &&
        joint !== undefined &&
        joint.joint.axes.length < 3 &&
        frame[joint.joint.parent] !== undefined &&
        world[joint.parent] !== undefined
      ) {
        // A fewer-axis joint in its sequential chart, read in reduced
        // coordinates: the solved joint rotation admitted to the joint's own
        // set, its locked angles at rest, and laid on the displayed parent.
        const shown: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            world[joint.parent]!,
            joint.joint.parentFrame.rotation,
          ),
          AutoMovieEngineQuaternion.multiply(
            joint.project(
              joint.relative({
                [joint.joint.parent]: frame[joint.joint.parent]!,
                [joint.joint.child]: solved,
              }),
            ),
            joint.anchor,
          ),
        );
        const [flexion, abduction, twist]: [number, number, number] =
          codec.angles(
            index,
            AutoMovieEngineQuaternion.multiply(
              inverse,
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.inverse(parent),
                shown,
              ),
            ),
          );
        replaced[index] = { bone: bone.bone, flexion, abduction, twist };
        world[index] = shown;
      } else if (solved !== undefined) {
        const relative: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.multiply(
            inverse,
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(parent),
              solved.rotation,
            ),
          );
        const [flexion, abduction, twist]: [number, number, number] =
          codec.angles(index, relative);
        replaced[index] = { bone: bone.bone, flexion, abduction, twist };
        world[index] = solved.rotation;
      } else
        world[index] = AutoMovieEngineQuaternion.multiply(
          parent,
          AutoMovieEngineQuaternion.multiply(
            bone.rest.rotation,
            articulation(joints[index]),
          ),
        );
    }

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
        ...order.flatMap((index: number): readonly IAutoMovieJointPose[] => {
          const joint: IAutoMovieJointPose | undefined = replaced[index];
          return joint === undefined || joints[index] !== undefined
            ? []
            : [joint];
        }),
      ],
    };
  };
}

/**
 * A bone and those below it, parent first, each branch to its end.
 */
function linked(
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

/**
 * One bone of the rig, as a solved pose is read on it.
 */
interface ILink {
  /** The bone. */
  bone: IAutoMovieBone;

  /** Its index. */
  index: number;

  /** Its parent's index; none for a root. */
  above: number | undefined;

  /** The place of its segment in the profile; none for a welded bone. */
  segment: number | undefined;

  /** The joint its segment hangs on; none for the profile's root. */
  joint: IJoint | undefined;

  /** Its rest rotation, inverted. */
  inverse: IAutoMovieQuaternion;

  /** Its clinical rests: flexion, abduction and twist, degrees. */
  neutral: readonly [number, number, number];
}

/**
 * One joint of the profile.
 */
interface IJoint {
  /** The joint. */
  joint: IAutoMoviePhysicalJoint;

  /** The index of its parent segment's bone. */
  parent: number;

  /** Its child frame's rotation, inverted. */
  anchor: IAutoMovieQuaternion;

  /** Its rotation admitted to the joint's own set. */
  project: ReturnType<
    typeof AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation
  >;

  /** Its rotation from the parent frame to the child frame, in a pose record. */
  relative: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalJointRelativeRotation
  >;

  /** Its record on its own free axes; none for one read otherwise. */
  mobile: ReturnType<typeof prepareMobile> | undefined;
}

/**
 * A clinical axis's rest, degrees: the angle whose rig angle is zero.
 */
function rest(
  bone: AutoMovieHumanoidBone,
  axis: AutoMovieClinicalAxis,
): number {
  return AutoMovieEngineHumanoidRestFrame[bone]?.[axis]?.neutral ?? 0;
}

/**
 * A fewer-axis joint's clinical record from the solver's free coordinates: each
 * free axis's coordinate `2 atan(q.axis / w)` in degrees, mapped to its
 * clinical axis as `rest + coordinateSign * angle`, the inverse of the
 * profile's `sign * (clinical - rest) / restSign` reading; a clinical axis with
 * no free axis reads null, its rest.
 */
function prepareMobile(
  bone: AutoMovieHumanoidBone,
  joint: IAutoMoviePhysicalJoint,
): (frame: IAutoMoviePhysicalFrame["bodies"][string]) => IAutoMovieJointPose {
  // The free axis each clinical axis is read on, the last one that names it.
  function free(
    clinical: AutoMovieClinicalAxis,
  ): (q: IAutoMovieQuaternion) => number | null {
    const axis: IAutoMoviePhysicalJoint["axes"][number] | undefined =
      [...joint.axes].reverse().find(
        ({ channel }: IAutoMoviePhysicalJoint["axes"][number]): boolean =>
          channel.slice(channel.lastIndexOf(".") + 1) === clinical,
      );
    if (axis === undefined) return (): null => null;
    const neutral: number = rest(bone, clinical);
    const sign: number = axis.coordinateSign ?? 1;
    const component: (q: IAutoMovieQuaternion) => number = prepareComponent(
      axis.axis,
    );
    return (q: IAutoMovieQuaternion): number =>
      neutral +
      sign *
        ((2 *
          Math.atan2(component(q) * (q.w < 0 ? -1 : 1), Math.abs(q.w)) *
          180) /
          Math.PI);
  }
  const flexion: ReturnType<typeof free> = free("flexion");
  const abduction: ReturnType<typeof free> = free("abduction");
  const twist: ReturnType<typeof free> = free("twist");
  return (
    frame: IAutoMoviePhysicalFrame["bodies"][string],
  ): IAutoMovieJointPose => {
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
    return {
      bone,
      flexion: flexion(q),
      abduction: abduction(q),
      twist: twist(q),
    };
  };
}

/**
 * A quaternion's component along an axis.
 */
function prepareComponent(
  axis: IAutoMoviePhysicalJoint["axes"][number]["axis"],
): (q: IAutoMovieQuaternion) => number {
  switch (axis) {
    case "x":
      return ({ x }: IAutoMovieQuaternion): number => x;
    case "y":
      return ({ y }: IAutoMovieQuaternion): number => y;
    case "z":
      return ({ z }: IAutoMovieQuaternion): number => z;
  }
}
