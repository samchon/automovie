import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanAidWalkGrip } from "../../../../../packages/motions/src/lexicon/internal/humanAidWalkGrip";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { present } from "../../internal/present";
import { vclose } from "../../internal/vclose";

/** Rounding of a few quaternion rotations, metres. */
const ROUNDING: number = 1e-12;

/**
 * `humanAidWalkGrip.target` turns an aid's model grip into the world grip a
 * hand holds: the grip's point on the aid's frame moved `offset` along the grip
 * rod's own +Z, the rod's axis that +Z, the palm's normal the rod's +Y turned
 * `angle` about the rod, and the rod's radius half its aperture.
 *
 * A walker at (1, 0, 2) turned 90 degrees about +Y, its grip 0.9 m up and 0.1 m
 * along its own +Z, the rod's aperture 3 cm.
 *
 * Scenarios:
 *
 * 1. At 5 cm along the rod and a 90-degree approach: the point is (1.15, 0.9, 2),
 *    the axis +X, the normal +Z, the radius 1.5 cm.
 * 2. With no offset and no turn the point is the grip's own, (1.1, 0.9, 2), and
 *    the normal +Y.
 * 3. Two changing hand targets on a fitted stance have the same wrist frame as an
 *    ordinary complete resolve in any sample order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines virtual grip placement from prop transform, local rod offset, approach angle and aperture.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves a walker rotated 90° about y with explicit longitudinal offset and approach, then repeats with both omitted. Reads its candidate wrist on a stored stance using both ordinary and prepared fitting.
 * @evidence contracts/development/testing.md#independent-expectations The local +Z rod transforms to world +X. A 0.05 m offset moves x from 1.1 to 1.15, a quarter turn carries the normal to +Z, and aperture 3 cm gives radius 1.5 cm. An ordinary full resolve supplies the reference wrist for the prepared observation.
 */
export async function test_motions_lexicon_aid_walk_grip(): Promise<void> {
  const world: IAutoMovieRigidTransform = {
    position: { x: 1, y: 0, z: 2 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90),
  };
  const grip: IAutoMovieAffordance = {
    id: "leftGrip",
    kind: "handle",
    frame: {
      translation: { x: 0, y: 0.9, z: 0.1 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    aperture: 0.03,
  };

  // 1. Along the rod, turned about it.
  const along: ReturnType<typeof humanAidWalkGrip.target> =
    humanAidWalkGrip.target(grip, world, 0.05, 90);
  TestValidator.predicate(
    "the grip along and about its rod",
    vclose(along.point, { x: 1.15, y: 0.9, z: 2 }, ROUNDING) &&
      vclose(
        present("the rod's axis", along.axis),
        { x: 1, y: 0, z: 0 },
        ROUNDING,
      ) &&
      vclose(along.normal, { x: 0, y: 0, z: 1 }, ROUNDING) &&
      nclose(present("the rod's radius", along.radius), 0.015, ROUNDING),
  );

  // 2. The grip itself.
  const own: ReturnType<typeof humanAidWalkGrip.target> =
    humanAidWalkGrip.target(grip, world, 0, 0);
  TestValidator.predicate(
    "the grip's own point and normal",
    vclose(own.point, { x: 1.1, y: 0.9, z: 2 }, ROUNDING) &&
      vclose(own.normal, { x: 0, y: 1, z: 0 }, ROUNDING),
  );

  await scenarioPreparedPalm();
}

/* Keep the fitted foot in the palm's exact clearance scene. */
async function scenarioPreparedPalm(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanEntryState = motionActionContext(
    body,
    {},
  ).entry;
  const bones: ReturnType<typeof poseBones> = poseBones(body, entry.pose);
  const ankle: IAutoMovieVector3 = entry.feet.right.ankle;
  const posture: IAutoMovieMotionHumanPosture = {
    ...entry.posture,
    limbs: {
      rightLeg: {
        point: { ...ankle, z: ankle.z + 0.05 },
        rotation: entry.feet.right.rotation,
        bend: bones.get("rightLowerLeg")!.worldPosition,
        planted: true,
      },
    },
  };
  const initial: IAutoMovieResolvedBone = bones.get("leftHand")!;
  const read: ReturnType<typeof humanAidWalkGrip.preparePalm> =
    humanAidWalkGrip.preparePalm(body, "left");
  for (const reach of [0.03, -0.02, 0.03]) {
    const arm: IAutoMovieHumanLimbGoal = {
      point: { ...initial.worldPosition, z: initial.worldPosition.z + reach },
      rotation: initial.worldRotation,
      bend: bones.get("leftLowerArm")!.worldPosition,
      planted: true,
    };
    const expected: IAutoMovieResolvedBone = poseBones(
      body,
      resolveHumanPosture(body, {
        ...posture,
        limbs: { ...posture.limbs, leftArm: arm },
      }),
    ).get("leftHand")!;
    const shown: IAutoMovieResolvedBone = read(posture, arm);
    TestValidator.predicate(
      "reuse of fitted legs preserves the hand's full world frame",
      vclose(shown.worldPosition, expected.worldPosition, ROUNDING) &&
        vclose(shown.worldRotation, expected.worldRotation, ROUNDING) &&
        nclose(shown.worldRotation.w, expected.worldRotation.w, ROUNDING),
    );
  }
}
