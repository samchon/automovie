import {
  AutoMovieArchetypeBasketballHoop,
  AutoMovieArchetypePuttingGreen,
} from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBallPlay,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanThrowCatch } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

/**
 * A hoop's scoring gate comes from its published opening, not its grasp site.
 *
 * Scenarios:
 *
 * 1. On a translated and tilted hoop the gate's centre and normal follow the
 *    opening's placed frame, against its +Y, and its radius is the clear radius
 *    less the ball's.
 * 2. The front `rim` grasp and a putting cup are no scoring opening, and a ball
 *    wider than the clear opening is refused.
 */
export function test_motions_sport_ball_play_opening(): void {
  const { opening } = AutoMovieMotionHumanThrowCatch.BallPlay;
  const hoop: ReturnType<typeof AutoMovieArchetypeBasketballHoop.create> =
    AutoMovieArchetypeBasketballHoop.create({ ring: 0.45, bar: 0.016 }, 0);
  const frame: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0, z: -3 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90),
  };
  const aperture: IAutoMovieAffordance = hoop.affordance("rimOpening");
  const gate: IAutoMovieMotionHumanBallPlay.IDisc = opening(
    aperture,
    frame,
    0.12,
  );
  TestValidator.predicate(
    "the gate is the placed opening, credited downward, for the whole ball",
    vclose(
      gate.centre,
      AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          aperture.frame.translation,
        ),
      ),
      1e-12,
    ) &&
      vclose(gate.normal, { x: 0, y: -1, z: 0 }, 1e-12) &&
      nclose(gate.radius, aperture.radius! - 0.12, 1e-12),
  );

  const cup: IAutoMovieAffordance =
    AutoMovieArchetypePuttingGreen.create().affordance("cup");
  TestValidator.predicate(
    "a grasp, a cup and an oversized ball do not score",
    throwsError(() => opening(hoop.affordance("rim"), frame, 0.12)) &&
      throwsError(() => opening(cup, frame, 0.02)) &&
      throwsError(() => opening(aperture, frame, 0.3)),
  );
}
