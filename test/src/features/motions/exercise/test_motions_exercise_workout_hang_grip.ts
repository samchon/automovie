import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { ExerciseKey } from "../../../../../packages/motions/src/exercise/internal/ExerciseKey";
import { WorkoutHangingData } from "../../../../../packages/motions/src/exercise/workout/internal/WorkoutHangingData";
import { HumanColliders } from "../../../../../packages/motions/src/posture/internal/HumanColliders";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * A hanging body grips the bar with its free grip, the hands 1.2 times the
 * shoulders' breadth apart (Ortega-Rodríguez et al. 2021, free pull-up grip
 * 20.04% wider than the biacromial breadth), whatever its arms' flexion under
 * the bar, so its two hands never meet on the bar.
 *
 * On the stored m-average body, at the hang's 178 degrees and the swing's 165
 * and 150 degrees of shoulder flexion:
 *
 * 1. The grips (`gripLeft`, `gripRight`) stand 1.2 times the shoulder joints'
 *    spacing apart, within 8 mm: the grip's half-degree resolution moves a hand
 *    about 4 mm.
 * 2. The grip abduction is negative: overhead, a positive one carries the hands
 *    across the midline.
 * 3. No collider of one thumb meets a collider of the other.
 */
export async function test_motions_exercise_workout_hang_grip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const shoulder of [178, 165, 150]) {
    const raise: number = WorkoutHangingData.grip(body, shoulder);
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      body,
      resolveHumanPosture(
        body,
        ExerciseKey.posed(
          ExerciseKey.from(
            body,
            {},
            { shoulder, raise, elbow: WorkoutHangingData.ELBOW },
          ),
          0,
        ),
      ),
    );
    const hands: number = AutoMovieEngineVector3.distance(
      ExerciseKey.at(body, bones, "gripLeft"),
      ExerciseKey.at(body, bones, "gripRight"),
    );
    const shoulders: number = AutoMovieEngineVector3.distance(
      bones.get("leftUpperArm")!.worldPosition,
      bones.get("rightUpperArm")!.worldPosition,
    );
    // 1.
    TestValidator.predicate(
      `at ${shoulder} degrees the grips stand 1.2 times the shoulders apart (${(hands / shoulders).toFixed(3)})`,
      nclose(hands, WorkoutHangingData.FREE_GRIP * shoulders, 0.008),
    );
    // 2.
    TestValidator.predicate(
      `at ${shoulder} degrees the grip abduction is negative (${raise.toFixed(2)})`,
      raise < 0,
    );
    // 3.
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliders.placed(body, bones);
    function thumbs(
      side: "left" | "right",
    ): IAutoMovieMotionHumanColliders.IPlaced[] {
      return placed.filter(
        (p: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
          p.bone.startsWith(`${side}Thumb`),
      );
    }
    let least: number = Infinity;
    for (const a of thumbs("left"))
      for (const b of thumbs("right"))
        for (const sa of a.shapes)
          for (const sb of b.shapes)
            least = Math.min(
              least,
              AutoMovieEnginePhysics.shapePairContact(a.pose, sa, b.pose, sb)
                .distance,
            );
    TestValidator.predicate(
      `at ${shoulder} degrees the thumbs stay apart (${(least * 1000).toFixed(1)} mm)`,
      least > 0,
    );
  }
}
