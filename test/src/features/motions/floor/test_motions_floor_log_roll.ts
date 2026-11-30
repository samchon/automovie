import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { lieDown } from "../../../../../packages/motions/src/floor/internal/lieDown";
import { logRoll } from "../../../../../packages/motions/src/floor/internal/logRoll";
import { HumanColliders } from "../../../../../packages/motions/src/posture/internal/HumanColliders";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixture } from "../../internal/fixtures/humanFixture";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * Check the count, the advance, the end position and the floor support of a
 * log roll.
 *
 * Scenarios:
 *
 * 1. Roll two half turns to the left from supine: the body ends supine again,
 *    and the pelvis advances along the left by the chest ellipse's perimeter
 *    (Ramanujan's approximation), half of it per half turn.
 * 2. Roll to a place one metre to the left, then to the same place ending
 *    supine: the place gives three half turns, and the parity rounds them to
 *    two.
 * 3. Refuse a zero count, a place too near, and both a count and a place.
 * 4. Read the two-half-turn roll out of order on both sides of the halfway
 *    point: the lowest displayed collider stays on the floor.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios distinguish the count, the advance, the parity and the displayed contact.
 * @evidence contracts/development/testing.md#behavioral-verification The checks read the composed plan's displayed pelvis, attitude and colliders, and the law's refusals.
 * @evidence contracts/development/testing.md#independent-expectations The advance is the ellipse perimeter computed here from the body's chest axes and the floor is y = 0.
 */
export async function test_motions_floor_log_roll(): Promise<void> {
  const fixture: Awaited<ReturnType<typeof humanFixture>> =
    await humanFixture("f-small");
  const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    fixture.skeleton,
    fixture.profile,
  );
  const yaw: number = 31;
  const entry: IAutoMovieMotionHumanPosture = {
    ...lieDown.POSES.supine,
    ...AutoMovieMotionHumanPose.lying({ yaw, turn: 0 }),
    root: { x: 0.3, y: 0, z: -0.7 },
    limbs: {},
  };
  function planned(
    params: IAutoMovieMotionHumanLogRoll,
  ): IAutoMovieMotionHumanActionPlan {
    return logRoll.plan(
      motionActionContext<IAutoMovieMotionHumanLogRoll>(body, params, {
        posture: entry,
        base: { kind: "lying" },
      }),
    );
  }
  function bones(
    posture: IAutoMovieMotionHumanPosture,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return poseBones(body, resolveHumanPosture.seeded(body, posture).pose);
  }
  function refused(run: () => unknown, axis: string): boolean {
    try {
      run();
    } catch (error: unknown) {
      return (
        error instanceof AutoMovieMotionHumanRefusal && error.axis === axis
      );
    }
    return false;
  }

  // The supine body's left, and the chest ellipse's perimeter.
  const left: IAutoMovieVector3 = {
    x: Math.cos((yaw * Math.PI) / 180),
    y: 0,
    z: -Math.sin((yaw * Math.PI) / 180),
  };
  const a: number = body.measure.chestBreadth / 2;
  const b: number = body.measure.chestDepth / 2;
  const perimeter: number =
    Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  const start: IAutoMovieVector3 = bones(entry).get("hips")!.worldPosition;

  const two: IAutoMovieMotionHumanActionPlan = planned({
    toward: "left",
    type: "halfTurns",
    halfTurns: 2,
  });
  const end: IAutoMovieMotionHumanPosture = two.posture(two.duration);
  const pelvis: IAutoMovieVector3 = bones(end).get("hips")!.worldPosition;
  TestValidator.predicate(
    "two half turns end supine",
    nclose(AutoMovieMotionHumanPose.lain(end).turn, 0, 1e-6),
  );
  TestValidator.predicate(
    "the pelvis advances one perimeter to the left",
    nclose(
      (pelvis.x - start.x) * left.x + (pelvis.z - start.z) * left.z,
      perimeter,
      1e-9,
    ) &&
      nclose(
        (pelvis.x - start.x) * left.z - (pelvis.z - start.z) * left.x,
        0,
        1e-9,
      ),
  );

  const to: IAutoMovieVector3 = {
    x: start.x + left.x * 1.5 * perimeter,
    y: 0,
    z: start.z + left.z * 1.5 * perimeter,
  };
  const free: IAutoMovieMotionHumanActionPlan = planned({
    toward: "left",
    type: "to",
    to,
  });
  const supine: IAutoMovieMotionHumanActionPlan = planned({
    toward: "left",
    type: "to",
    to,
    end: "supine",
  });
  TestValidator.predicate(
    "a place gives three half turns and the parity two",
    nclose(
      Math.abs(AutoMovieMotionHumanPose.lain(free.posture(free.duration)).turn),
      180,
      1e-6,
    ) &&
      nclose(
        AutoMovieMotionHumanPose.lain(supine.posture(supine.duration)).turn,
        0,
        1e-6,
      ),
  );

  TestValidator.predicate(
    "refusals",
    refused(
      () => planned({ toward: "left", type: "halfTurns", halfTurns: 0 }),
      "halfTurns",
    ) &&
      refused(
        () =>
          planned({
            toward: "left",
            type: "to",
            to: {
              x: start.x + left.x * 0.1 * perimeter,
              y: 0,
              z: start.z + left.z * 0.1 * perimeter,
            },
          }),
        "to",
      ) &&
      refused(
        () =>
          planned({
            toward: "left",
            halfTurns: 2,
            to,
          } as unknown as IAutoMovieMotionHumanLogRoll),
        "halfTurns",
      ),
  );

  for (const share of [0.82, 0.499, 0.5, 1, 0.501, 0.82])
    TestValidator.predicate(
      `floor contact at ${share} of a roll`,
      nclose(
        HumanColliders.lowest(body, bones(two.posture(two.duration * share))),
        0,
        1e-9,
      ),
    );
}
