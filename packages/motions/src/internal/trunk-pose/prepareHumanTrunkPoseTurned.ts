import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { HUMAN_TRUNK_POSE_ZERO } from "../../compose/internal/HUMAN_TRUNK_POSE_ZERO";
import type { HumanTrunkPoseLimits } from "./HumanTrunkPoseLimits";

/*
 * A trunk turned toward one side by a share of its own range, with the head
 * righted against it: the spine and the chest each bend to that side and
 * twist toward it by the same share of their own range toward that side, and
 * the neck and the head take back what those two turned, half each, within
 * their own ranges, so the head stays upright and facing as it was (the
 * head-righting reflex keeps the head vertical as the trunk tilts).
 *
 * The spine's side bend is about its +Z, negative to the performer's left,
 * and its twist about +Y turns the chest to the left
 * (`AutoMovieEngineHumanoidJointAxes`); the neck and the head share those
 * axes. A share is the fraction of the way from each joint's present angle to
 * the end of its range toward the side; a negative share turns the trunk the
 * other way by that fraction of the way to the other ends. A joint the rig
 * leaves without a freedom keeps it.
 * Parameter body: The body, for its joints' ranges.
 * Parameter side: The side the trunk turns toward at a positive ratio.
 * Returns: The reader of a posture with the spine, the chest, the neck and the
 * head set, every other part unchanged, at a ratio of the way to the range's
 * ends, from -1 to 1, positive toward `side`.
 */
export function prepareHumanTrunkPoseTurned(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  const toLeft: number = side === "left" ? 1 : -1;
  function prepareTurned(
    bone: "spine" | "chest",
  ): (
    was: readonly [number, number, number],
    ratio: number,
  ) => readonly [number, number, number] {
    const limits: IAutoMovieJointConstraint | null =
      humanTrunkPoseConstraint(body, bone);
    const abduction: (was: number, ratio: number) => number =
      prepareHumanTrunkPoseToward(limits?.abduction, -toLeft);
    const twist: (was: number, ratio: number) => number =
      prepareHumanTrunkPoseToward(limits?.twist, toLeft);
    return (
      was: readonly [number, number, number],
      ratio: number,
    ): readonly [number, number, number] => [
      was[0],
      abduction(was[1], ratio),
      twist(was[2], ratio),
    ];
  }
  function prepareRighted(
    bone: "neck" | "head",
  ): (
    was: readonly [number, number, number],
    roll: number,
    twisted: number,
  ) => readonly [number, number, number] {
    const limits: IAutoMovieJointConstraint | null =
      humanTrunkPoseConstraint(body, bone);
    const abduction: (value: number, was: number) => number = prepareWithin(
      limits?.abduction,
    );
    const twist: (value: number, was: number) => number = prepareWithin(
      limits?.twist,
    );
    return (
      was: readonly [number, number, number],
      roll: number,
      twisted: number,
    ): readonly [number, number, number] => [
      was[0],
      abduction(was[1] - roll / 2, was[1]),
      twist(was[2] - twisted / 2, was[2]),
    ];
  }
  const spineAt: ReturnType<typeof prepareTurned> = prepareTurned("spine");
  const chestAt: ReturnType<typeof prepareTurned> = prepareTurned("chest");
  const neckAt: ReturnType<typeof prepareRighted> = prepareRighted("neck");
  const headAt: ReturnType<typeof prepareRighted> = prepareRighted("head");
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    const { joints }: IAutoMovieMotionHumanPosture = posture;
    const lumbar: readonly [number, number, number] =
      joints.spine ?? HUMAN_TRUNK_POSE_ZERO;
    const thoracic: readonly [number, number, number] =
      joints.chest ?? HUMAN_TRUNK_POSE_ZERO;
    const spine: readonly [number, number, number] = spineAt(lumbar, ratio);
    const chest: readonly [number, number, number] = chestAt(thoracic, ratio);
    const roll: number = spine[1] - lumbar[1] + (chest[1] - thoracic[1]);
    const twisted: number = spine[2] - lumbar[2] + (chest[2] - thoracic[2]);
    return {
      ...posture,
      joints: {
        ...joints,
        spine,
        chest,
        neck: neckAt(joints.neck ?? HUMAN_TRUNK_POSE_ZERO, roll, twisted),
        head: headAt(joints.head ?? HUMAN_TRUNK_POSE_ZERO, roll, twisted),
      },
    };
  };
}

/*
 * A joint's range on this body's rig.
 */
function humanTrunkPoseConstraint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): IAutoMovieJointConstraint | null {
  return AutoMovieEngineKinematics.getConstraint(
    bone,
    readHumanBone(body, bone)?.constraint ?? null,
  );
}

/*
 * An angle moved a ratio of the way to its range's end on the side `sign *
 * ratio` points to.
 */
function prepareHumanTrunkPoseToward(
  limits: HumanTrunkPoseLimits | undefined,
  sign: number,
): (was: number, ratio: number) => number {
  if (limits === null || limits === undefined)
    return (was: number): number => was;
  const { min, max }: NonNullable<HumanTrunkPoseLimits> = limits;
  return (was: number, ratio: number): number =>
    was + Math.abs(ratio) * ((sign * ratio > 0 ? max : min) - was);
}

/*
 * An angle clamped to its range; the present angle where there is none.
 */
function prepareWithin(
  limits: HumanTrunkPoseLimits | undefined,
): (value: number, was: number) => number {
  if (limits === null || limits === undefined)
    return (_value: number, was: number): number => was;
  const { min, max }: NonNullable<HumanTrunkPoseLimits> = limits;
  return (value: number): number => Math.min(max, Math.max(min, value));
}
