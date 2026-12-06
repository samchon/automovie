import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, describe, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readHumanBone } from "../body-kinematics/readHumanBone";
import { poseKeys } from "./poseKeys";

describe("poseKeys", () => {
  let context: IAutoMovieMotionHumanActionContext;
  let phases: IAutoMovieMotionHumanPhases;
  // The lumbar joint's flexion range end, degrees.
  let end: number;
  before(async () => {
    const body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
    phases = AutoMovieMotionHumanPhases.of(context, { approach: 0.6, hold: 0.5, release: 0.4 });
    end = AutoMovieEngineKinematics.getConstraint("spine", readHumanBone(body, "spine")?.constraint ?? null)!
      .flexion!.max;
  });

  /** Keys of the entry posture with the spine flexed by each angle, at the instants. */
  function keys(
    angles: readonly number[],
    at: readonly IAutoMovieMotionHumanPhases.Instant[],
  ): IAutoMovieMotionHumanPose.IKeys {
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    return {
      phases,
      keys: angles.map((degrees: number, i: number): IAutoMovieMotionHumanPose.IKey => ({
        time: at[i]!,
        posture: { ...entry, joints: { ...entry.joints, spine: [degrees, 0, 0] } },
      })),
    };
  }

  test("admits keys inside the range whose path stays between them", () => {
    for (const [angles, at] of [
      // A fast rise onto a slow one.
      [[0, end - 0.5, end - 0.4], ["start", "contact", "end"]],
      // The rise held over its last two keys.
      [[0, end - 0.5, end - 0.5], ["start", "contact", "end"]],
      // One minimum-jerk segment.
      [[0, end - 0.5], ["start", "contact"]],
      // An even rise.
      [[0, (end - 0.5) / 2, end - 0.5], ["start", "contact", "end"]],
    ] as const)
      assert.doesNotThrow((): unknown => poseKeys(context, keys(angles, at)));
  });

  test("refuses a key past the range on that key's posture with the range, never clamping it", () => {
    assert.throws(
      (): unknown => poseKeys(context, keys([0, end + 5], ["start", "contact"])),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "keys[1].posture" &&
        error.feasible?.kind === "range" &&
        error.feasible.maximum === end,
    );
  });

  test("refuses a key that changes the limb goals or states a lying attitude alone", () => {
    const base = keys([0, 10], ["start", "contact"]);
    const second = base.keys[1]!;
    const cases: [IAutoMovieMotionHumanPose.IKey, string][] = [
      [
        {
          ...second,
          posture: {
            ...second.posture,
            limbs: { leftArm: { point: { x: 0, y: 1, z: 0 }, bend: { x: 0, y: 0, z: -1 } } },
          },
        },
        "keys[1].posture.limbs",
      ],
      [{ ...second, lying: { yaw: 0, turn: 0 } }, "keys[1].lying"],
    ];
    for (const [changed, axis] of cases)
      assert.throws(
        (): unknown => poseKeys(context, { ...base, keys: [base.keys[0]!, changed] }),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === axis,
      );
  });
});
