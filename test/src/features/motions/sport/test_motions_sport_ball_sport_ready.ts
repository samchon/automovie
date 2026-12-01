import { AutoMovieEnginePhysics, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanColliders } from "../../../../../packages/motions/src/posture/internal/HumanColliders";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * Volleyball's ready stance (`ballSport` `ready`) holds the hands open and
 * apart with the forearms forward, gripping nothing: not the racket's ready
 * position, whose hands meet on an implied handle.
 *
 * On the stored m-average body, a 0.6 s ready stance facing +z:
 *
 * 1. At the hold's middle the wrists stand at least 0.8 of the shoulder joints'
 *    spacing apart: each hand before its own shoulder.
 * 2. At the hold's middle each forearm, elbow to wrist, points within 45 degrees
 *    of the heading.
 * 3. Read at 30 Hz over the whole stance, the two hands' colliders never touch.
 */
export async function test_motions_sport_ball_sport_ready(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "ready",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").ballSport({
        kind: "ready",
        hold: 0.6,
      }).node,
    });
  const middle: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    performance.bones("a", performance.duration / 2);
  function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return middle.get(bone)!.worldPosition;
  }

  // 1.
  const hands: number = AutoMovieEngineVector3.distance(
    at("leftHand"),
    at("rightHand"),
  );
  const shoulders: number = AutoMovieEngineVector3.distance(
    at("leftUpperArm"),
    at("rightUpperArm"),
  );
  TestValidator.predicate(
    `the wrists stand apart (${(hands / shoulders).toFixed(2)} of the shoulders)`,
    hands >= 0.8 * shoulders,
  );

  // 2.
  for (const side of ["left", "right"] as const) {
    const forearm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      at(`${side}Hand`),
      at(`${side}LowerArm`),
    );
    const off: number =
      (Math.acos(forearm.z / AutoMovieEngineVector3.length(forearm)) * 180) /
      Math.PI;
    TestValidator.predicate(
      `the ${side} forearm points forward (${off.toFixed(1)} degrees off the heading)`,
      off <= 45,
    );
  }

  // 3.
  let least: number = Infinity;
  for (let t: number = 0; t <= performance.duration; t += 1 / 30) {
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliders.placed(body, performance.bones("a", t));
    const left: IAutoMovieMotionHumanColliders.IPlaced = placed.find(
      (p: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
        p.bone === "leftHand",
    )!;
    const right: IAutoMovieMotionHumanColliders.IPlaced = placed.find(
      (p: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
        p.bone === "rightHand",
    )!;
    for (const a of left.shapes)
      for (const b of right.shapes)
        least = Math.min(
          least,
          AutoMovieEnginePhysics.shapePairContact(left.pose, a, right.pose, b)
            .distance,
        );
  }
  TestValidator.predicate(
    `the hands never touch (${(least * 1000).toFixed(1)} mm apart at the closest)`,
    least > 0,
  );
}
