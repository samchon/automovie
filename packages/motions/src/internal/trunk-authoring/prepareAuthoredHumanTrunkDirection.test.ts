import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunkTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareTrunkLean } from "../motion-compiler/reach/trunk/prepareTrunkLean";
import { prepareTrunkTurn } from "../motion-compiler/reach/trunk/prepareTrunkTurn";
import { prepareAuthoredHumanPhase } from "../phase-clock/prepareAuthoredHumanPhase";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IAuthoredHumanTrunkDirection } from "./IAuthoredHumanTrunkDirection";
import { prepareAuthoredHumanTrunkDirection } from "./prepareAuthoredHumanTrunkDirection";

describe("prepareAuthoredHumanTrunkDirection", async () => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(await humanFixtureBody("m-average"), {});
  const rest: IAutoMovieVector3 = context.body.rest[AutoMovieCoreBoneIndex.hips]!;
  const posture = (yaw: number, x: number = 0): IAutoMovieMotionHumanPosture => ({
    ...context.entry.posture,
    root: { x, y: 0, z: 0 },
    yaw,
    pitch: 0,
    roll: 0,
  });
  // A target one metre ahead and one to the +X side of the opening's hips.
  const target = (track?: "live"): IAutoMovieMotionHumanTrunkTarget => ({
    type: "target",
    target: {
      type: "world",
      transform: {
        position: { x: rest.x + 1, y: rest.y, z: rest.z + 1 },
        rotation: AutoMovieCoreQuaternion.identity(),
      },
    },
    ...(track === undefined ? {} : { track }),
  });

  test("holds the opening's facing turned by the heading, relative to each posture's own yaw", (): void => {
    const direction: IAuthoredHumanTrunkDirection = requireMotionValue(prepareAuthoredHumanTrunkDirection(context, undefined, posture(30), 0, 20));
    assert.equal(direction.live, false);
    assert.equal(requireMotionValue(direction.azimuth(posture(10), 0)), 40);
    assert.equal(requireMotionValue(direction.azimuth(posture(50), 1)), 0);
  });

  test("reads a frozen target's way once at the opening and states it in each posture's yaw frame", (): void => {
    const direction: IAuthoredHumanTrunkDirection = requireMotionValue(prepareAuthoredHumanTrunkDirection(context, target(), posture(0), 0));
    assert.equal(direction.live, false);
    assert.ok(Math.abs(requireMotionValue(direction.azimuth(posture(0), 0)) - 45) < 1e-9);
    // Two metres along +X the frozen way is still (1, 0, 1).
    assert.ok(Math.abs(requireMotionValue(direction.azimuth(posture(0, 2), 1)) - 45) < 1e-9);
    // Facing +X (yaw 90) the way (1, 0, 1) lies 45 degrees to the left.
    assert.ok(Math.abs(requireMotionValue(direction.azimuth(posture(90), 1)) + 45) < 1e-9);
  });

  test("re-reads a live target's way from each posture's hips", (): void => {
    const direction: IAuthoredHumanTrunkDirection = requireMotionValue(prepareAuthoredHumanTrunkDirection(context, target("live"), posture(0), 0));
    assert.equal(direction.live, true);
    // Two metres along +X the way is (-1, 0, 1).
    assert.ok(Math.abs(requireMotionValue(direction.azimuth(posture(0, 2), 1)) + 45) < 1e-9);
  });

  test("clamps a target's azimuth to the declared most and reports its own axis", (): void => {
    const side = (x: number): IAutoMovieMotionHumanTrunkTarget => ({
      type: "target",
      target: {
        type: "world",
        transform: {
          position: { x: rest.x + x, y: rest.y, z: rest.z },
          rotation: AutoMovieCoreQuaternion.identity(),
        },
      },
      most: 35,
    });
    for (const x of [10, -10]) {
      const direction: IAuthoredHumanTrunkDirection = requireMotionValue(
        prepareAuthoredHumanTrunkDirection(context, side(x), posture(0), 0),
      );
      assert.equal(
        requireMotionValue(direction.azimuth(posture(0), 0)),
        Math.sign(x) * 35,
      );
    }
    for (const [axis, result] of [
      ["by", prepareAuthoredHumanTrunkDirection(
        context,
        { ...side(10), most: 0 },
        posture(0),
        0,
        0,
        "by",
      )],
      ["toward", prepareAuthoredHumanTrunkDirection(
        context,
        { ...side(10), most: 0 },
        posture(0),
        0,
        0,
        "toward",
      )],
    ] as const) {
      assert.ok(!result.success);
      assert.equal(result.errors[0]?.axis, `${axis}.most`);
    }
  });

  test("reports most through the public turn and lean APIs", async (): Promise<void> => {
    const phases: IAutoMovieMotionHumanPhases = requireMotionValue(
      prepareAuthoredHumanPhase(context, { approach: 0.6, hold: 0.5, release: 0.4 }),
    );
    const target: IAutoMovieMotionHumanTrunkTarget = {
      type: "target",
      target: {
        type: "world",
        transform: {
          position: { x: rest.x + 10, y: rest.y, z: rest.z },
          rotation: AutoMovieCoreQuaternion.identity(),
        },
      },
      most: 0,
    };
    assert.equal(
      readMotionFinding(prepareTrunkTurn(context, {
        phases,
        start: "start",
        end: "end",
        by: target,
      })).axis,
      "by.most",
    );
    assert.equal(
      readMotionFinding(prepareTrunkLean(context, {
        phases,
        start: "start",
        end: "end",
        toward: target,
        angle: 10,
      })).axis,
      "toward.most",
    );
  });
});
