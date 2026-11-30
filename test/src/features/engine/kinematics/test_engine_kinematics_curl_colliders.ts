import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineKinematicsChains,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A curled chain's gap is the least over every collider, whichever colliders
 * its reading skips by their bounds, including colliders it lies inside.
 *
 * Fixture: the average adult's left index finger at rest, phalanx radii 10, 8
 * and 6 mm. The proximal phalanx's segment starts at the finger's base, so a
 * sphere centred there holds it: its signed distance to the sphere is minus the
 * sphere's radius, and its gap that less the phalanx's 10 mm radius. A chain
 * inside a collider does not move, and its reported gap is the least over the
 * colliders.
 *
 * Scenarios:
 *
 * 1. A 50 mm sphere at the base, listed first, and a 200 mm sphere at the base,
 *    listed second: the chain stays at rest and its gap is the deeper sphere's,
 *    -0.2 - 0.01 m, not the first one's.
 * 2. The same with a 10 mm sphere 10 m away added between them: the far sphere
 *    changes neither the angles nor the gap.
 * 3. The 50 mm sphere alone: the gap is -0.05 - 0.01 m.
 */
export async function test_engine_kinematics_curl_colliders(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const skeleton = body.skeleton;
  const jointAxes = AutoMovieEngineKinematics.skeletonJointAxes(
    skeleton,
    AutoMovieEngineHumanoidJointAxes,
  );
  const bones: AutoMovieHumanoidBone[] = [
    "leftIndexProximal",
    "leftIndexIntermediate",
    "leftIndexDistal",
  ];
  const rest: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [],
  };
  const base: IAutoMovieVector3 = AutoMovieEngineKinematics.resolvePose(
    rest,
    skeleton,
    jointAxes,
    AutoMovieEngineHumanoidRestFrame,
  ).find(
    (b: IAutoMovieResolvedBone): boolean => b.bone === "leftIndexProximal",
  )!.worldPosition;

  /** A sphere collider of a radius centred at a world point. */
  function sphere(
    id: string,
    radius: number,
    at: IAutoMovieVector3,
  ): IAutoMovieCurlChainUntilContact.ICollider {
    return {
      shape: {
        id,
        material: "default",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        kind: "sphere",
        radius,
      },
      frame: { position: at, rotation: AutoMovieEngineQuaternion.identity() },
    };
  }

  /** Curl the finger against colliders and return its one chain's report. */
  function curl(
    colliders: IAutoMovieCurlChainUntilContact.ICollider[],
  ): IAutoMovieCurlChainUntilContact.IChainResult {
    return AutoMovieEngineKinematicsChains.curlChainUntilContact({
      skeleton,
      pose: rest,
      chains: [
        { bones, tip: { x: 0, y: 0, z: 0 }, radii: [0.01, 0.008, 0.006] },
      ],
      colliders,
      jointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
    }).chains[0]!;
  }
  const shallow: IAutoMovieCurlChainUntilContact.ICollider = sphere(
    "shallow",
    0.05,
    base,
  );
  const deep: IAutoMovieCurlChainUntilContact.ICollider = sphere(
    "deep",
    0.2,
    base,
  );
  const far: IAutoMovieCurlChainUntilContact.ICollider = sphere("far", 0.01, {
    x: base.x + 10,
    y: base.y,
    z: base.z,
  });

  // 1.
  const both: IAutoMovieCurlChainUntilContact.IChainResult = curl([
    shallow,
    deep,
  ]);
  TestValidator.predicate(
    "the chain inside both spheres stays at rest",
    both.flexion.every((f: number): boolean => f === 0),
  );
  TestValidator.predicate(
    "its gap is the deeper sphere's",
    Math.abs(both.gap - (-0.2 - 0.01)) <= 1e-12,
  );

  // 2.
  const skipped: IAutoMovieCurlChainUntilContact.IChainResult = curl([
    shallow,
    far,
    deep,
  ]);
  TestValidator.equals(
    "a far sphere changes no angle",
    skipped.flexion,
    both.flexion,
  );
  TestValidator.equals("a far sphere changes no gap", skipped.gap, both.gap);

  // 3.
  TestValidator.predicate(
    "the shallow sphere alone gives its own gap",
    Math.abs(curl([shallow]).gap - (-0.05 - 0.01)) <= 1e-12,
  );
}
