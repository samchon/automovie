import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanColliders } from "../../../../../packages/motions/src/posture/internal/HumanColliders";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { ballCourtChamber } from "../../../../../packages/motions/src/sport/internal/ballCourtChamber";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * A sphere held between both palms clears the trunk it is carried in front of.
 *
 * Scenarios:
 *
 * 1. At chest height with no forward reach of its own, the placed sphere touches
 *    no trunk collider. Half a radius nearer it would, so the trunk sets the
 *    reach.
 * 2. Above the head the trunk sets nothing. The reach is the smooth maximum of the
 *    phrase's reach and zero, with the radius as its width.
 * 3. A reach far ahead of the chest moves by less than the blend's bound.
 */
export async function test_motions_sport_ball_court_chamber(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const radius: number = 0.12;
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    limbs: {},
    joints: {},
  };
  const bones: ReturnType<typeof poseBones> = poseBones(
    body,
    resolveHumanPosture(body, posture),
  );
  const shoulders: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    bones.get("leftUpperArm")!.worldPosition,
    bones.get("rightUpperArm")!.worldPosition,
    0.5,
  );
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const trunk: ReturnType<typeof poseBones> = new Map(
    [...bones].filter(([bone]: [AutoMovieHumanoidBone, unknown]): boolean =>
      TRUNK.includes(bone),
    ),
  );
  function gap(origin: IAutoMovieVector3, reach: number): number {
    return (
      HumanColliders.distance(
        body,
        trunk,
        AutoMovieEngineVector3.add(origin, { x: 0, y: 0, z: reach }),
      ).distance - radius
    );
  }

  // 1. The chest sets the reach.
  const chest: IAutoMovieVector3 = AutoMovieEngineVector3.add(shoulders, {
    x: 0,
    y: -0.12,
    z: 0,
  });
  const held: number = ballCourtChamber(
    body,
    posture,
    undefined,
    chest,
    forward,
    0,
    radius,
  );
  TestValidator.predicate(
    "the held sphere touches no trunk collider",
    gap(chest, held) >= -1e-6,
  );
  TestValidator.predicate(
    "half a radius nearer, the chest would hold the sphere",
    gap(chest, held - radius / 2 - 1e-4) < 0,
  );

  // 2. Nothing constrains a sphere above the head.
  const above: IAutoMovieVector3 = AutoMovieEngineVector3.add(shoulders, {
    x: 0,
    y: 1,
    z: 0,
  });
  TestValidator.predicate(
    "a free sphere keeps the smooth maximum of its reach and zero",
    nclose(
      ballCourtChamber(body, posture, undefined, above, forward, 0.25, radius),
      (0.25 + Math.hypot(0.25, radius)) / 2,
      1e-12,
    ),
  );

  // 3. Far ahead, the blend adds at most radius² / (4 (reach - least)).
  const far: number = ballCourtChamber(
    body,
    posture,
    undefined,
    chest,
    forward,
    1,
    radius,
  );
  TestValidator.predicate(
    "a distant reach is kept within the blend's bound",
    far >= 1 && far - 1 <= (radius * radius) / (4 * (1 - held)),
  );
}

/* The midline bones the chamber is defined against. */
const TRUNK: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "jaw",
];
