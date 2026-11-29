import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanGrip } from "../../../../../packages/motions/src/handling/internal/HumanGrip";
import { HumanColliders } from "../../../../../packages/motions/src/posture/internal/HumanColliders";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/** A phone case's thickness, metres: thinner than any finger. */
const THICKNESS: number = 0.008;

/** Its width along the fingers and its height across the palm, metres. */
const WIDTH: number = 0.07;
const HEIGHT: number = 0.15;

/**
 * The fingers that wrap the slab's side, by the bone name's part. The rest
 * hand's thumb lies across the palm where this slab is laid, so it starts
 * inside the slab, as no grasp starts, and a curl that only flexes cannot
 * leave it: the held phone's take reads the thumb of an actual grasp.
 */
const DIGITS: readonly string[] = ["Index", "Middle", "Ring", "Little"];

/**
 * A power grip on a slab thinner than a finger keeps every digit behind the
 * slab's far face. Regression: the curl stopped each phalanx where its capsule
 * first met the slab, so a digit wrapping the slab's side lay with its capsule
 * straddling the mid-plane and reached past the far face by its radius less
 * half the thickness (a held phone's screen side, 4.8 mm into the head at the
 * ear).
 *
 * Scenarios:
 *
 * 1. An 8 mm slab laid with its back face on the resting right palm, its width
 *    along the fingers and its height across the palm, is closed on by a power
 *    grip.
 * 2. No collider of any closed finger that wraps the slab's side reaches past
 *    the slab's face away from the palm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the slab, the grip and the far face it keeps behind.
 * @evidence contracts/development/testing.md#behavioral-verification Closes the hand through the grip's own closure on a placed box and reads the closed hand's own colliders on the posed bones.
 * @evidence contracts/development/testing.md#independent-expectations The far face is the slab's own, its thickness off the resting palm along the palm's normal, read from the rest pose's palm frame; each digit collider's reach along that normal is its own support point.
 */
export async function test_motions_handling_grip_slab_far_face(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const rest: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  };
  const bones = poseBones(body, rest);
  const palm: IAutoMovieMotionHumanHand.IFrame = HumanHand.frame(
    body,
    bones,
    "right",
    "palm",
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    palm.normal,
  );
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      palm.forward,
      AutoMovieEngineVector3.scale(
        normal,
        AutoMovieEngineVector3.dot(palm.forward, normal),
      ),
    ),
  );
  // The slab's frame: its thin axis (local z) on the palm's normal, its width
  // (local y) along the fingers.
  const tilt: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    { x: 0, y: 0, z: 1 },
    normal,
  );
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineMath.rotationBetween(
      AutoMovieEngineQuaternion.rotateVector(tilt, { x: 0, y: 1, z: 0 }),
      along,
    ),
    tilt,
  );
  const slab: IAutoMoviePhysicalShape = {
    kind: "box",
    id: "slab",
    material: "case",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    halfExtents: { x: HEIGHT / 2, y: WIDTH / 2, z: THICKNESS / 2 },
  };
  const collider: IAutoMovieCurlChainUntilContact.ICollider = {
    shape: slab,
    frame: {
      position: AutoMovieEngineVector3.add(
        palm.point,
        AutoMovieEngineVector3.scale(normal, THICKNESS / 2),
      ),
      rotation,
    },
  };

  // The hand as it rests: its wrist and its world rotation there.
  const wrist = bones.get("rightHand")!;
  const closed: IAutoMovieMotionHumanGrip.ICloseResult = HumanGrip.close(
    body,
    "right",
    "power",
    { point: wrist.worldPosition, rotation: wrist.worldRotation },
    [collider],
  );
  const posed = poseBones(body, {
    ...rest,
    joints: (
      Object.entries(closed.joints) as [
        AutoMovieHumanoidBone,
        readonly [number, number, number],
      ][]
    ).map(
      ([bone, a]): IAutoMovieJointPose => ({
        bone,
        flexion: a[0],
        abduction: a[1],
        twist: a[2],
      }),
    ),
  });

  // Each closed digit collider's reach past the far face, metres.
  const face: number =
    AutoMovieEngineVector3.dot(palm.point, normal) + THICKNESS;
  const reaches: number[] = HumanColliders.placed(body, posed)
    .filter((part: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
      DIGITS.some(
        (digit: string): boolean =>
          part.bone.startsWith("right") && part.bone.includes(digit),
      ),
    )
    .flatMap((part: IAutoMovieMotionHumanColliders.IPlaced): number[] =>
      part.shapes.map(
        (shape: IAutoMoviePhysicalShape): number =>
          AutoMovieEngineVector3.dot(
            AutoMovieEnginePhysics.physicalShapeSupport(
              part.pose,
              shape,
              normal,
            ),
            normal,
          ) - face,
      ),
    );
  TestValidator.predicate(
    "the hand has digit colliders to read",
    reaches.length > 0,
  );
  TestValidator.predicate(
    "no closed finger reaches past the slab's far face",
    Math.max(...reaches) <= 1e-6,
  );
}
