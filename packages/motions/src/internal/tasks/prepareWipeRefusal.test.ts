import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring, AutoMovieMotionHumanBase, AutoMovieMotionHumanPhases } from "../../primitives/human/authoring";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { prepareWipeRefusal } from "./prepareWipeRefusal";

/**
 * The compiled wipe refusal binds the entered stance inside the declaration.
 *
 * Scenarios:
 *
 * 1. A refused stroke with a playable prefix and earlier warnings publishes the
 *    same findings, warnings, events and contacts over the entered stance as
 *    the direct authoring call does, its refusals in their order and its
 *    warning kept.
 */
describe("prepareWipeRefusal", (): void => {
  test("publishes a refused stroke over the entered stance as the direct authoring call", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { seed: "wipe-refusal" });
    const timed: IAutoMovieResult<IAutoMovieMotionHumanPhases<string>, IAutoMovieMotionError, null> =
      AutoMovieMotionHumanPhases.sequenceResult(context, {
        phases: [
          { name: "reach", length: 0.5, fixed: true, event: false },
          { name: "strokeStart", length: 1, fixed: true },
          { name: "strokeEnd", length: 0.5, fixed: true },
        ],
      });
    assert.ok(timed.success);
    const phases: IAutoMovieMotionHumanPhases<string> = timed.value;
    const warning: IAutoMovieMotionError = refuseHumanMotion({
      kind: "reach", axis: "entry", value: "rightArm", reason: "the entry is marginal", fix: "review the entry",
    }).errors[0]!;
    const refusals: readonly IAutoMovieMotionError[] = [
      refuseHumanMotion({
        kind: "reach", axis: "stroke", value: "rightArm",
        reason: "the circle leaves the arm's reach", fix: "move the surface closer",
      }).errors[0]!,
      refuseHumanMotion({
        kind: "reach", axis: "elbow", value: "rightArm",
        reason: "the elbow strains past its range", fix: "lower the surface",
      }).errors[0]!,
    ];
    const stroke: IAutoMovieMotionHumanAuthoring.IPartOutcome = {
      success: false,
      errors: [...refusals],
      value: prepareHumanPart({ events: [{ name: "circle", time: phases.time("strokeStart") }] }),
      warnings: [warning],
    };
    const compiled: IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> =
      prepareWipeRefusal(context, { clocks: [phases], parts: [stroke] });
    const direct: IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> =
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base: AutoMovieMotionHumanBase.entered(context, { phases }),
        parts: [stroke],
      });
    assert.ok(!compiled.success && compiled.value !== null);
    assert.equal(readMotionFinding(compiled).axis, "stroke");
    assert.ok(!direct.success && direct.value !== null);
    assert.deepEqual(compiled.errors, direct.errors);
    assert.deepEqual(compiled.warnings ?? [], direct.warnings ?? []);
    // The stroke's refusals keep their order and its earlier warning survives.
    assert.deepEqual(compiled.errors.slice(0, 2), refusals);
    assert.deepEqual((compiled.warnings ?? []).slice(0, 1), [warning]);
    assert.equal(compiled.value.end, direct.value.end);
    assert.deepEqual(compiled.value.events, direct.value.events);
    assert.deepEqual(compiled.value.contacts, direct.value.contacts);
  });
});
