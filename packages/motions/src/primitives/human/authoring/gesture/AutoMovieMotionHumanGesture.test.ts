import type { IAutoMovieMotionHumanPartReachArm } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanGesture } from "../../../../index";

describe("AutoMovieMotionHumanGesture.prepareStroke", () => {
  test("prepareStroke returns the four named phases and hand operations for its authored options", (): void => {
    const stroke = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "wave",
      hand: "left",
      count: 2,
      hold: 0.25,
    });
    assert.deepEqual(
      stroke.clock.phases.map(({ name }) => name),
      ["prepare", "strokeStart", "strokeEnd", "retract"],
    );
    assert.ok(stroke.operations.length > 0);
    const reach = stroke.operations.find(
      (operation): operation is IAutoMovieMotionHumanPartReachArm<"start" | "prepare" | "strokeStart" | "strokeEnd" | "retract" | "end"> =>
        operation.type === "reachArm",
    );
    assert.ok(reach !== undefined);
    assert.equal(reach.props.side, "left");
    const right = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "wave",
      hand: "right",
      count: 2,
      hold: 0.25,
    });
    const rightReach = right.operations.find(
      (operation): operation is IAutoMovieMotionHumanPartReachArm<"start" | "prepare" | "strokeStart" | "strokeEnd" | "retract" | "end"> =>
        operation.type === "reachArm",
    );
    assert.ok(rightReach !== undefined);
    assert.equal(rightReach.props.side, "right");
    assert.notDeepEqual(reach.props, rightReach.props);

    const longer = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "wave",
      hand: "left",
      count: 3,
      hold: 0.25,
    });
    assert.notDeepEqual(longer.clock.phases, stroke.clock.phases);
    const repeated = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "wave",
      hand: "left",
      count: 2,
      hold: 0.25,
    });
    assert.deepEqual(repeated, stroke);
  });

  test("prepareStroke adds the pointing operation only when a point target is authored", (): void => {
    const target = { kind: "point" as const, at: { x: 1, y: 1.5, z: 2 }, frame: "world" as const };
    const pointed = AutoMovieMotionHumanGesture.prepareStroke({ kind: "point", target });
    assert.ok(pointed.operations.some(({ type }) => type === "reachPoint"));
    const wave = AutoMovieMotionHumanGesture.prepareStroke({ kind: "wave" });
    assert.equal(wave.operations.some(({ type }) => type === "reachPoint"), false);
  });
});
