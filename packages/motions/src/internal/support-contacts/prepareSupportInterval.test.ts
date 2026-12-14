import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanMat,
} from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("prepareSupportInterval precompiled root curves and holds", () => {
  test("stationary holds and repeated intervals are continuous, order-independent, and deterministic", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, { hold: 2 });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanMat.plank(context),
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);

    const tPlank: number = plan.events.find((e) => e.name === "plank")!.time;
    const tHeld: number = plan.events.find((e) => e.name === "held")!.time;

    // Stationary hold: posture at start, middle, and end of hold is identical.
    const startHold: IAutoMovieMotionHumanPosture = read(tPlank, [], undefined, context.entry.posture);
    const midHold: IAutoMovieMotionHumanPosture = read(0.5 * (tPlank + tHeld), [], undefined, context.entry.posture);
    const endHold: IAutoMovieMotionHumanPosture = read(tHeld, [], undefined, context.entry.posture);
    assert.ok(
      AutoMovieEngineVector3.distance(startHold.root, midHold.root) <= AutoMovieEngineFilmTolerance.REFINEMENT,
      "plank hold root must remain stationary at midpoint",
    );
    assert.ok(
      AutoMovieEngineVector3.distance(startHold.root, endHold.root) <= AutoMovieEngineFilmTolerance.REFINEMENT,
      "plank hold root must remain stationary at end",
    );

    // Sample at 24 Hz forward, then reverse, then verify continuity and exact repeatability.
    const count: number = Math.ceil(plan.end * 24);
    const times: number[] = Array.from({ length: count + 1 }, (_, i) =>
      Math.min(plan.end, i / 24),
    );
    const forward: IAutoMovieMotionHumanPosture[] = times.map((t) =>
      structuredClone(read(t, [], undefined, context.entry.posture)),
    );
    for (let i: number = 1; i < forward.length; ++i) {
      const step: number = AutoMovieEngineVector3.distance(forward[i - 1]!.root, forward[i]!.root);
      assert.ok(step < 0.25, `root jumped ${step} m between frames ${i - 1} and ${i}`);
    }
    for (let i: number = times.length - 1; i >= 0; --i) {
      const rev: IAutoMovieMotionHumanPosture = read(times[i]!, [], undefined, context.entry.posture);
      assert.deepEqual(rev.root, forward[i]!.root, `reverse read root mismatch at frame ${i}`);
      assert.equal(rev.pitch, forward[i]!.pitch, `reverse read pitch mismatch at frame ${i}`);
      assert.equal(rev.roll, forward[i]!.roll, `reverse read roll mismatch at frame ${i}`);
      assert.equal(rev.yaw, forward[i]!.yaw, `reverse read yaw mismatch at frame ${i}`);
    }
  });
});
