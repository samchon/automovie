import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnOver,
  IAutoMovieResolvedBone,
  AutoMovieHumanoidBone,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanPose,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { lieDown } from "../../../../../packages/motions/src/floor/internal/lieDown";
import { turnOver } from "../../../../../packages/motions/src/floor/internal/turnOver";
import { HumanColliders } from "../../../../../packages/motions/src/posture/internal/HumanColliders";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixture } from "../../internal/fixtures/humanFixture";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * Check the direction, the end position, the pelvis and the floor support of
 * a turn over.
 *
 * Scenarios:
 *
 * 1. Turn a supine body to its left side, and to prone over the left and over
 *    the right. Each ends at the named position's turn, and a half turn
 *    passes the named side on the way.
 * 2. Turn a body lying 10 degrees off its back to the left side: the nearest
 *    turn, ending at 90 degrees.
 * 3. Read the half turn out of order: joints stay finite, the lowest displayed
 *    collider stays at floor height and the pelvis keeps its horizontal place.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios state the directed half turns, the nearest turn and the out-of-order reads.
 * @evidence contracts/development/testing.md#behavioral-verification The checks read the displayed attitude, colliders and pelvis of the composed plan.
 * @evidence contracts/development/testing.md#independent-expectations The expected turns are the named positions' angles, the floor is y = 0 and the pelvis is where the entry put it.
 */
export async function test_motions_floor_turn_over(): Promise<void> {
  const fixture: Awaited<ReturnType<typeof humanFixture>> =
    await humanFixture("m-average");
  const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    fixture.skeleton,
    fixture.profile,
  );
  function lying(turn: number): IAutoMovieMotionHumanPosture {
    return {
      ...lieDown.POSES.supine,
      ...AutoMovieMotionHumanPose.lying({ yaw: 20, turn }),
      root: { x: 0.4, y: 0, z: -0.3 },
      limbs: {},
    };
  }
  function planned(
    entry: IAutoMovieMotionHumanPosture,
    params: IAutoMovieMotionHumanTurnOver,
  ): IAutoMovieMotionHumanActionPlan {
    return turnOver.plan(
      motionActionContext<IAutoMovieMotionHumanTurnOver>(body, params, {
        posture: entry,
        base: { kind: "lying" },
      }),
    );
  }
  function turned(
    plan: IAutoMovieMotionHumanActionPlan,
    share: number,
  ): number {
    return AutoMovieMotionHumanPose.lain(plan.posture(plan.duration * share))
      .turn;
  }
  function bones(
    posture: IAutoMovieMotionHumanPosture,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return poseBones(body, resolveHumanPosture.seeded(body, posture).pose);
  }

  const left: IAutoMovieMotionHumanActionPlan = planned(lying(0), {
    to: "lateralLeft",
  });
  TestValidator.predicate(
    "a quarter turn ends on the left side",
    nclose(turned(left, 1), 90, 1e-6),
  );
  const overLeft: IAutoMovieMotionHumanActionPlan = planned(lying(0), {
    to: "prone",
    via: "left",
  });
  const overRight: IAutoMovieMotionHumanActionPlan = planned(lying(0), {
    to: "prone",
    via: "right",
  });
  TestValidator.predicate(
    "a half turn passes the named side",
    nclose(turned(overLeft, 0.5), 90, 1) &&
      nclose(turned(overRight, 0.5), -90, 1),
  );
  TestValidator.predicate(
    "a half turn ends face down",
    nclose(Math.abs(turned(overLeft, 1)), 180, 1e-6) &&
      nclose(Math.abs(turned(overRight, 1)), 180, 1e-6),
  );
  TestValidator.predicate(
    "the nearest turn to the left side",
    nclose(turned(planned(lying(10), { to: "lateralLeft" }), 1), 90, 1e-6),
  );

  const start: IAutoMovieMotionHumanPosture = lying(0);
  const pelvis: IAutoMovieResolvedBone = bones(start).get("hips")!;
  for (const share of [0.37, 1, 0, 0.5, 0.37]) {
    const posture: IAutoMovieMotionHumanPosture = overLeft.posture(
      overLeft.duration * share,
    );
    const shown: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      bones(posture);
    TestValidator.predicate(
      `the joints remain finite at ${share} of the turn`,
      Object.values(posture.joints).every((joint) =>
        joint.every(Number.isFinite),
      ),
    );
    TestValidator.predicate(
      `the collider bears on the floor at ${share} of the turn`,
      nclose(HumanColliders.lowest(body, shown), 0, 1e-9),
    );
    const hips: IAutoMovieResolvedBone = shown.get("hips")!;
    TestValidator.predicate(
      `the pelvis keeps its place at ${share} of the turn`,
      nclose(hips.worldPosition.x, pelvis.worldPosition.x, 1e-9) &&
        nclose(hips.worldPosition.z, pelvis.worldPosition.z, 1e-9),
    );
  }
}
