import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieJointPose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFixture } from "./fixtures/IHumanFixture";

/**
 * The straight body of a layout: both arms lowered 80 degrees from the rig's
 * T-pose to the sides, and each arm raised sideways by a further angle.
 *
 * The sign of upper-arm abduction that lowers the left hand, and the sign that
 * mirrors the right arm across the sagittal plane, are read from the posed
 * hands rather than assumed, so a test does not rest on a sign convention.
 *
 * @param person The stored person whose rig is posed.
 * @returns The posed bones for an extra raise of the left and right arm,
 *   degrees.
 */
export function airborneHumanLayout(
  person: IHumanFixture,
): (
  left: number,
  right: number,
) => IAutoMovieResolvedBones {
  const pose: ReturnType<typeof AutoMovieEngineKinematics.prepareResolvePose> =
    AutoMovieEngineKinematics.prepareResolvePose(person.skeleton);
  const skeleton: string = person.skeleton.id;
  const rest: IAutoMovieResolvedBone[] = pose({
    skeleton,
    root: null,
    joints: [],
  });
  const slots: readonly number[] = rest.map(
    (bone: IAutoMovieResolvedBone): number =>
      AutoMovieEngineBoneIndex[bone.bone],
  );
  const leftHand: number = AutoMovieEngineBoneIndex.leftHand;
  const rightHand: number = AutoMovieEngineBoneIndex.rightHand;
  function posed(
    joints: IAutoMovieJointPose[],
  ): IAutoMovieResolvedBones {
    const bones: IAutoMovieResolvedBone[] = pose({
      skeleton,
      root: null,
      joints,
    });
    const resolved: (IAutoMovieResolvedBone | undefined)[] = [];
    for (let index: number = 0; index < slots.length; ++index)
      resolved[slots[index]!] = bones[index];
    return resolved;
  }
  function arms(left: number, right: number): IAutoMovieJointPose[] {
    return [
      { bone: "leftUpperArm", flexion: 0, abduction: left, twist: 0 },
      { bone: "rightUpperArm", flexion: 0, abduction: right, twist: 0 },
    ];
  }
  const lower: number =
    posed(arms(80, 0))[leftHand]!.worldPosition.y <
    posed(arms(-80, 0))[leftHand]!.worldPosition.y
      ? 1
      : -1;
  const reference: IAutoMovieVector3 =
    posed(arms(lower * 40, 0))[leftHand]!.worldPosition;
  function miss(sign: number): number {
    return AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        posed(arms(0, sign * lower * 40))[rightHand]!.worldPosition,
        {
          x: -reference.x,
          y: reference.y,
          z: reference.z,
        },
      ),
    );
  }
  const mirror: number = miss(-1) < miss(1) ? -1 : 1;
  return (
    left: number,
    right: number,
  ): IAutoMovieResolvedBones =>
    posed(arms(lower * (80 - left), mirror * lower * (80 - right)));
}
