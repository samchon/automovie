import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangle } from "../../audit/internal/AutoMovieMotionHumanAuditTangle";
import { HUMAN_ARM_OBSTACLE_BONES_TRUNK } from "../../internal/arm-clearance/obstacles/HUMAN_ARM_OBSTACLE_BONES_TRUNK";
import { prepareHumanArmOvershoot } from "./prepareHumanArmOvershoot";
import { prepareHumanColliderPlacement } from "./prepareHumanColliderPlacement";
import { prepareHumanColliderPlacementPlace } from "./prepareHumanColliderPlacementPlace";
import { prepareHumanJointRom } from "./prepareHumanJointRom";
import { preparePoseBones } from "./preparePoseBones";
import { prepareSolveHumanArmClearing } from "../../internal/arm-clearance/prepareSolveHumanArmClearing";
import { readHumanArmObstacleBones } from "./readHumanArmObstacleBones";

/*
 * The room a forearm needs beside its own trunk and beside the other arm.
 *
 * The other arm's room is the far side of the chest's median plane: an elbow
 * crosses it only as far as its wrist's goal does.
 *
 * A hand goal fixes the wrist and leaves the elbow free on a circle. An elbow
 * place whose point is outside the trunk can still run the forearm through it,
 * so the forearm is judged along its whole length: its axis, sampled from the
 * elbow toward the wrist, keeps the forearm's radius from the colliders of the
 * trunk, the neck and the head at the elbow, tapering to the wrist's own
 * clearance at the wrist, where the palm lies on the surface the hand was sent
 * to. The limb fit, which places the legs before the arms, judges the whole
 * legs too (`obstacles`); a caller that poses only the trunk judges the trunk
 * alone (`trunk`).
 *
 * An arm that is not fitted to a goal but carried in joint space between two
 * arms has no elbow place to choose and no goal under its wrist; it is read
 * whole (`room`), against another body's colliders too when one stands in its
 * way, and its elbow let out or folded until the forearm asks no more room than
 * the carry's two ends hold (`cleared`).
 */
export namespace HumanArmClearance {
  /*
   * The colliders a forearm may not enter, placed by a pose's bones.
   * Parameter body: The body.
   * Returns: The reader of the placed segments of the hips, the spine, the
   * chest, the neck and the head at the body's posed bones, world frame; only
   * the trunk's are read.
   */
  export function prepareTrunk(
    body: IAutoMovieMotionHumanBody,
  ): (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanColliders.IPlaced[] {
    const own: IAutoMovieMotionHumanColliders.ISegment[] =
      body.colliders.segments.filter(
        (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
          HUMAN_ARM_OBSTACLE_BONES_TRUNK.some(
            (bone: AutoMovieHumanoidBone): boolean => bone === segment.bone,
          ),
      );
    return prepareHumanColliderPlacementPlace(own);
  }

  /*
   * The colliders a forearm may not enter in a pose whose legs are placed: the
   * trunk's, both whole legs' and those of any arm already placed, the segments
   * the tangle audit reads the arm against.
   * Parameter body: The body.
   * Parameter arms: The arms already placed whose upper arm, forearm and hand
   * count; none when absent.
   * Returns: The reader of the placed segments of `prepareTrunk`, of the two
   * legs and of the named arms, at the body's posed bones, world frame, the
   * legs where the pose puts them, and the whole body's placement of every one
   * of those bones; placed there when absent.
   */
  export function prepareObstacles(
    body: IAutoMovieMotionHumanBody,
    arms: readonly AutoMovieHumanSide[] = [],
  ): (
    bones: IAutoMovieResolvedBones,
    placed?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ) => IAutoMovieMotionHumanColliders.IPlaced[] {
    const limbs: readonly AutoMovieHumanoidBone[] =
      readHumanArmObstacleBones(arms);
    const own: IAutoMovieMotionHumanColliders.ISegment[] =
      body.colliders.segments.filter(
        (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
          limbs.some(
            (bone: AutoMovieHumanoidBone): boolean => bone === segment.bone,
          ),
      );
    const place: ReturnType<typeof prepareHumanColliderPlacementPlace> =
      prepareHumanColliderPlacementPlace(own);
    return (
      bones: IAutoMovieResolvedBones,
      placed?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    ): IAutoMovieMotionHumanColliders.IPlaced[] =>
      placed === undefined
        ? place(bones)
        : placed.filter(
            (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
              limbs.some(
                (bone: AutoMovieHumanoidBone): boolean =>
                  bone === segment.bone,
              ),
          );
  }

  /*
   * A pose with one arm's three joints replaced.
   * Parameter side: The arm.
   * Returns: The reader of the pose, every other joint as it was, at a pose and
   * the arm's joint angles.
   */
  export function preparePosed(
    side: AutoMovieHumanSide,
  ): (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
  ) => IAutoMoviePose {
    const { upper, lower, hand }: IArmBones = armBones(side);
    return (
      pose: IAutoMoviePose,
      arm: IAutoMovieMotionHumanArmClearance.IArm,
    ): IAutoMoviePose => ({
      ...pose,
      joints: pose.joints.map(
        (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
          const angles: readonly [number, number, number] | undefined =
            joint.bone === upper
              ? arm.upper
              : joint.bone === lower
                ? arm.lower
                : joint.bone === hand
                  ? arm.hand
                  : undefined;
          return angles === undefined
            ? joint
            : {
                ...joint,
                flexion: angles[0],
                abduction: angles[1],
                twist: angles[2],
              };
        },
      ),
    });
  }

  /*
   * The bones of the five digits, by their names.
   */
  export const DIGITS: RegExp = /(Thumb|Index|Middle|Ring|Little)/;

  /*
   * A pose with one hand's fingers written at given angles, so an arm's room
   * reads the fingers it is shown with: the ones the hand holds at that
   * instant, or those it held where the arm was read.
   * Parameter side: The hand.
   * Returns: The reader of the pose, every other joint as it was, at a pose and
   * clinical triples by bone; the other hand's and every other bone's are
   * ignored.
   */
  export function prepareFingered(
    side: AutoMovieHumanSide,
  ): (
    pose: IAutoMoviePose,
    fingers: Readonly<
      Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
    >,
  ) => IAutoMoviePose {
    // The side's digit bones, named once.
    const mine: Partial<Record<AutoMovieHumanoidBone, true>> = {};
    for (const bone of Object.keys(
      AutoMovieEngineBoneIndex,
    ) as AutoMovieHumanoidBone[])
      if (bone.startsWith(side) && DIGITS.test(bone)) mine[bone] = true;
    return (
      pose: IAutoMoviePose,
      fingers: Readonly<
        Partial<
          Record<AutoMovieHumanoidBone, readonly [number, number, number]>
        >
      >,
    ): IAutoMoviePose => ({
      ...pose,
      joints: pose.joints.map(
        (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
          const angles: readonly [number, number, number] | undefined =
            mine[joint.bone] === true ? fingers[joint.bone] : undefined;
          return angles === undefined
            ? joint
            : {
                ...joint,
                flexion: angles[0],
                abduction: angles[1],
                twist: angles[2],
              };
        },
      ),
    });
  }

  /*
   * A forearm's overshoot (`overshoot`) with the arm at given joint angles in a
   * pose.
   * Parameter body: The body.
   * Parameter side: The arm.
   * Parameter others: Another body's placed colliders in the arm's way; none when
   * absent.
   * Returns: The reader of the degrees at a pose, whose trunk, legs and other
   * arm are read where it puts them, the arm's joint angles, which replace the
   * pose's, and what each of the two readings may keep, degrees (`IBaseline`),
   * none when absent; 0 when the forearm clears the trunk, the thighs, the
   * other arm and the others, and no segment of the arm lies deeper in the
   * body than at rest or in the quiet stance, each beyond its baseline.
   */
  export function prepareRoom(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    others: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
  ): (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    baseline?: IAutoMovieMotionHumanArmClearance.IBaseline,
  ) => number {
    const roomTerms: RoomTerms = prepareRoomTerms(body, side, others);
    return (
      pose: IAutoMoviePose,
      arm: IAutoMovieMotionHumanArmClearance.IArm,
      baseline: IAutoMovieMotionHumanArmClearance.IBaseline = NONE,
    ): number => {
      const terms: IAutoMovieMotionHumanArmClearance.IBaseline = roomTerms(
        pose,
        arm,
        baseline,
      );
      return Math.max(0, terms.forearm, terms.segments);
    };
  }

  /*
   * Read both independent zero-allowance baselines on the same actual arm.
   */
  export function prepareBaseline(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    others: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
  ): (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
  ) => IAutoMovieMotionHumanArmClearance.IBaseline {
    const roomTerms: RoomTerms = prepareRoomTerms(body, side, others);
    return (
      pose: IAutoMoviePose,
      arm: IAutoMovieMotionHumanArmClearance.IArm,
    ): IAutoMovieMotionHumanArmClearance.IBaseline => {
      const terms: IAutoMovieMotionHumanArmClearance.IBaseline = roomTerms(
        pose,
        arm,
        NONE,
      );
      return {
        forearm: Math.max(0, terms.forearm, terms.segments - Infinity),
        segments: Math.max(0, terms.forearm - Infinity, terms.segments),
      };
    };
  }

  /*
   * An arm turned at the shoulder and the elbow until its room (`room`) is
   * within an allowance: the least turn, along the first direction of a fixed
   * order that clears it (`HumanArmClearing`), not the nearest clear arm in
   * every direction.
   *
   * A hanging arm lies along the flank, so a forearm that swings forward from
   * it while the upper arm turns inward crosses the front of the waist, and a
   * person lets the elbow out as the hand comes up; a hand raised toward
   * someone who stands close would pass through them, and a person folds the
   * elbow and brings the hand up near their own chest. Both are one rule over
   * the two freedoms that move a forearm without a goal, the upper arm's
   * abduction and the elbow's flexion: `HumanArmClearing` takes the least turn,
   * along the first of its fixed order of directions that clears the arm,
   * inside both joints' ranges. The room is not smooth (a forearm leaves one
   * shape as it meets another), so no slope is followed. When no direction
   * clears the arm, the turn with the least room is taken.
   * Parameter body: The body.
   * Parameter side: The arm.
   * Parameter others: Another body's placed colliders in the arm's way; none when
   * absent.
   * Returns: The stage of the room the arm may lack, degrees, which gives the
   * reader of the arm's joint angles, the hand's unchanged, at the pose the arm
   * is read in, the arm's joint angles and what each of the room's readings may
   * keep; none when absent.
   */
  export function prepareCleared(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    others: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
  ): (
    allowed: number,
  ) => (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    baseline?: IAutoMovieMotionHumanArmClearance.IBaseline,
  ) => IAutoMovieMotionHumanArmClearance.IArm {
    const { upper, lower }: IArmBones = armBones(side);
    const room: ReturnType<typeof prepareRoom> = prepareRoom(
      body,
      side,
      others,
    );
    const outside: ReturnType<typeof prepareHumanJointRom> =
      prepareHumanJointRom(body);
    const upperOutside: ReturnType<ReturnType<typeof prepareHumanJointRom>> =
      outside(upper);
    const lowerOutside: ReturnType<ReturnType<typeof prepareHumanJointRom>> =
      outside(lower);
    function range(of: IAutoMovieMotionHumanArmClearance.IArm): number {
      return upperOutside(of.upper) + lowerOutside(of.lower);
    }
    return (allowed: number) =>
      (
        pose: IAutoMoviePose,
        arm: IAutoMovieMotionHumanArmClearance.IArm,
        baseline: IAutoMovieMotionHumanArmClearance.IBaseline = NONE,
      ): IAutoMovieMotionHumanArmClearance.IArm =>
        prepareSolveHumanArmClearing({
          over: (of: IAutoMovieMotionHumanArmClearance.IArm): number =>
            room(pose, of, baseline) - allowed,
          range,
        })(arm);
  }
}

/*
 * Keep overshoot, its allowance read, tangle and its allowance read in original
 * order.
 */
function prepareRoomTerms(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  others: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): RoomTerms {
  const { lower, hand }: IArmBones = armBones(side);
  const lowerIndex: number = AutoMovieEngineBoneIndex[lower];
  const handIndex: number = AutoMovieEngineBoneIndex[hand];
  const posed: ReturnType<typeof HumanArmClearance.preparePosed> =
    HumanArmClearance.preparePosed(side);
  const obstacles: ReturnType<typeof HumanArmClearance.prepareObstacles> =
    HumanArmClearance.prepareObstacles(body, [
      side === "left" ? "right" : "left",
    ]);
  const overshoot: ReturnType<typeof prepareHumanArmOvershoot> =
    prepareHumanArmOvershoot(body, side, others, false);
  const poseBonesOf: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  const tangle: ReturnType<typeof AutoMovieMotionHumanAuditTangle.prepareArm> =
    AutoMovieMotionHumanAuditTangle.prepareArm(body, side);
  return (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    baseline: IAutoMovieMotionHumanArmClearance.IBaseline,
  ): IAutoMovieMotionHumanArmClearance.IBaseline => {
    const bones: IAutoMovieResolvedBones = poseBonesOf(posed(pose, arm));
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] = place(bones);
    return {
      forearm:
        overshoot(obstacles(bones, placed))(
          bones[lowerIndex]!.worldPosition,
          bones[handIndex]!.worldPosition,
        ) - baseline.forearm,
      segments:
        tangle(bones, placed) - baseline.segments,
    };
  };
}

/*
 * The reader of both of an arm's room terms.
 */
type RoomTerms = (
  pose: IAutoMoviePose,
  arm: IAutoMovieMotionHumanArmClearance.IArm,
  baseline: IAutoMovieMotionHumanArmClearance.IBaseline,
) => IAutoMovieMotionHumanArmClearance.IBaseline;

/*
 * An arm's three bones.
 */
interface IArmBones {
  /*
   * The upper arm.
   */
  upper: AutoMovieHumanoidBone;

  /*
   * The forearm.
   */
  lower: AutoMovieHumanoidBone;

  /*
   * The hand.
   */
  hand: AutoMovieHumanoidBone;
}

/*
 * A side's arm bones.
 */
function armBones(side: AutoMovieHumanSide): IArmBones {
  return side === "left"
    ? { upper: "leftUpperArm", lower: "leftLowerArm", hand: "leftHand" }
    : { upper: "rightUpperArm", lower: "rightLowerArm", hand: "rightHand" };
}

/*
 * No baseline: every reading of an arm's room counts from zero.
 */
const NONE: IAutoMovieMotionHumanArmClearance.IBaseline = {
  forearm: 0,
  segments: 0,
};
