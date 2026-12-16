import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanRangeLimit } from "../reach-range/prepareHumanRangeLimit";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import { band } from "../vehicle-transfers/sit-place/band";
import type { IHumanTrunkCrouchRoom } from "./IHumanTrunkCrouchRoom";

/**
 * How much further a posture's hips may sink straight down over planted flat
 * feet before a planted leg's joint leaves its flexion range.
 *
 * The analytic two-bone fit (ozz-animation `IKTwoBoneJob`, ported as
 * `AutoMovieCoreMotionTwoBone`) places each knee by the law of cosines and
 * reads no joint limit, and the joint projection then clamps every joint to
 * its range. Past a limit, the displayed foot tips into the floor about its
 * ankle or leaves its plant. A crouch lowers the hip joints along the
 * vertical, and each limit lies where that path first crosses a sphere about a
 * fixed point, as in `prepareBaseDip`:
 *
 * - knee: the ankle, at the hip-to-ankle distance of the knee's flexion limit
 *   (`band`);
 * - ankle: the knee that the shank places at the ankle's dorsiflexion limit,
 *   at a thigh's length. The shank tilts toward the foot's heading from the
 *   vertical over the flat foot, the zero the knee crouch's shank tilts from
 *   (`prepareHumanTrunkPoseKneeAngles`);
 * - hip: the ankle, at a shank's length from the knee that the thigh places at
 *   the hip's flexion limit, tilted forward from straight down. The pelvis's
 *   own tilt takes no more than the room this leaves it
 *   (`prepareHumanTrunkPosePelvisLimit`).
 *
 * Where the path passes wider than the sphere, the joint stays within its
 * range on the side that bends it less and past it on the other. Each leg is
 * read in its foot's sagittal plane. A hip joint beside its ankle widens the
 * horizontal offset, but each knee is placed in the sagittal plane of the
 * joint whose angle it reads rather than between the hip and the ankle, so
 * the leg's sideways slant moves a bound by millimetres: about one at the
 * hip's bound with the hips a quarter metre back. The ranges are the range
 * table's (`AutoMovieCoreDefaultHumanoidRom`), as the knee crouch reads them.
 *
 * Parameter body: The body, whose thigh and shank lengths and hip joints are read.
 * Parameter legs: The planted legs.
 * Returns: The reader, from a posture and the planted feet's placements, of
 * the room of the joint that stops first. None when no leg is planted.
 */
export function prepareHumanTrunkCrouchRoom(
  body: IAutoMovieMotionHumanBody,
  legs: readonly AutoMovieHumanSide[],
): (
  posture: IAutoMovieMotionHumanPosture,
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
  >,
) => IHumanTrunkCrouchRoom | undefined {
  /** One planted leg's flexion ranges. */
  interface IRange {
    /** The leg. */
    side: AutoMovieHumanSide;

    /** The hip-to-ankle distance at the knee's flexion limit, metres. */
    fold: number;

    /** The ankle's dorsiflexion limit, radians; none when it has no range. */
    ankle: number | null;

    /** The hip's flexion limit, radians; none when it has no range. */
    hip: number | null;
  }
  function radians(degrees: number | null): number | null {
    return degrees === null ? null : (degrees * Math.PI) / 180;
  }
  // A segment from its joint at an angle from the vertical toward `forward`,
  // up from the joint when `vertical` is 1 and down when it is -1.
  function tilt(
    forward: IAutoMovieVector3,
    length: number,
    angle: number,
    vertical: 1 | -1,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      AutoMovieCoreVector3.scale(forward, length * Math.sin(angle)),
      { x: 0, y: vertical * length * Math.cos(angle), z: 0 },
    );
  }
  // How far a point at `offset` from a sphere's centre sinks before it first
  // reaches the sphere: the upper root of |offset - drop * up| = radius.
  // Where the vertical path passes wider than the sphere, infinite, positive
  // when `within` says the joint never reaches its limit.
  function meet(
    offset: IAutoMovieVector3,
    radius: number,
    within: boolean,
  ): number {
    const across: number = offset.x * offset.x + offset.z * offset.z;
    const square: number = radius * radius;
    if (across <= square) return offset.y - Math.sqrt(square - across);
    return within ? Infinity : -Infinity;
  }
  const { thigh, shank }: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  const ranges: readonly IRange[] = legs.map(
    (side: AutoMovieHumanSide): IRange => ({
      side,
      fold: band(body, side)[0],
      ankle: radians(prepareHumanRangeLimit(`${side}Foot`)("flexion")),
      hip: radians(prepareHumanRangeLimit(`${side}UpperLeg`)("flexion")),
    }),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
    >,
  ): IHumanTrunkCrouchRoom | undefined => {
    const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsOf(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    );
    let room: IHumanTrunkCrouchRoom | undefined;
    function stop(
      side: AutoMovieHumanSide,
      joint: IHumanTrunkCrouchRoom["joint"],
      drop: number,
    ): void {
      if (room === undefined || drop < room.drop) room = { drop, side, joint };
    }
    for (const { side, fold, ankle, hip } of ranges) {
      const foot: IAutoMovieMotionHumanFoot.IPlacement = feet[side];
      const forward: IAutoMovieVector3 = prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: humanFootHeading(foot.rotation),
      })({ x: 0, y: 0, z: 1 });
      const joint: IAutoMovieVector3 = hips[side];
      stop(
        side,
        "knee",
        meet(AutoMovieCoreVector3.subtract(joint, foot.ankle), fold, true),
      );
      if (ankle !== null) {
        // Bent further, the shank's knee lies ahead of this one.
        const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
          joint,
          AutoMovieCoreVector3.add(foot.ankle, tilt(forward, shank, ankle, 1)),
        );
        stop(
          side,
          "ankle",
          meet(offset, thigh, AutoMovieCoreVector3.dot(offset, forward) < 0),
        );
      }
      if (hip !== null) {
        // Flexed less, the thigh's knee lies ahead of this one.
        const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
          AutoMovieCoreVector3.add(joint, tilt(forward, thigh, hip, -1)),
          foot.ankle,
        );
        stop(
          side,
          "hip",
          meet(offset, shank, AutoMovieCoreVector3.dot(offset, forward) > 0),
        );
      }
    }
    return room;
  };
}
