import type { IAutoMovieCompilerLocation, IAutoMovieMotionFrameTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanGesture } from "./AutoMovieMotionHumanGesture";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.test.ts",
  line: 10,
  column: 3,
};

const SITE: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: {
    position: { x: 0, y: 1.25, z: 0.3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

describe("AutoMovieMotionHumanGesture.prepareStroke", () => {
  test("palmsTogether declares a four-phase clock and paired palm contact meeting at the authored site", (): void => {
    const stroke = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "palmsTogether",
      site: SITE,
      hold: 0.6,
    });
    assert.deepEqual(
      stroke.clock.phases.map(({ name }) => name),
      ["prepare", "strokeStart", "strokeEnd", "retract"],
    );
    assert.equal(stroke.clock.phases[2]?.length, 0.6);
    assert.equal(stroke.operations.length, 1);
    const meet = stroke.operations[0];
    assert.ok(meet?.type === "reachBoth");
    const [left] = meet.props.left.stages;
    const [right] = meet.props.right.stages;
    assert.ok(left?.type === "goal" && right?.type === "goal");
    assert.deepEqual(left.goal.target, {
      type: "aimed",
      at: SITE,
      toward: {
        type: "offset",
        of: SITE,
        transform: {
          position: { x: -1, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      roll: SITE,
    });
    assert.deepEqual(right.goal.target, { type: "site", site: "palmLeft" });

    const [action] = humanPerformer(location, "a", [
      {
        name: "palmsTogether",
        law: {
          type: "human",
          timing: { type: "input" },
          base: { type: "entered", props: {} },
          parts: [{ type: "inputs", name: "stroke", over: ["base"] }],
          policy: { decisive: "strokeStart" },
        },
        binding: { timing: stroke.clock, groups: { stroke: stroke.operations } },
      },
    ]).actions;
    assert.ok(action?.program.type === "program");
    const result = motionSession().motion.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  });

  test("returns an already authored stroke verbatim", (): void => {
    const authored = {
      clock: {
        phases: [
          { name: "prepare", length: 0.3, fixed: true, event: false },
          { name: "strokeStart", length: 0.5, fixed: true },
          { name: "strokeEnd", length: 0.2, fixed: true },
          { name: "retract", length: 0.3, fixed: true },
        ],
      },
      operations: [],
    } as const;
    assert.equal(AutoMovieMotionHumanGesture.prepareStroke(authored), authored);
  });

  test("palmsTogether forwards explicit approach seconds and transport pace without defaults", (): void => {
    const pace = { amount: 0.6, seconds: 1 };
    const paced = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "palmsTogether",
      site: SITE,
      hold: 0.5,
      approach: pace,
      retract: 0.35,
    });
    const prep = paced.clock.phases[0]?.length;
    assert.ok(typeof prep === "object" && prep.type === "transport");
    assert.deepEqual(prep.pace, pace);
    assert.equal(paced.clock.phases[3]?.length, 0.35);
  });
});
