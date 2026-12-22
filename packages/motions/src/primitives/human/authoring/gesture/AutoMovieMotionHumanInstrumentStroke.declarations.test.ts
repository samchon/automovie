import assert from "node:assert/strict";
import { test } from "vitest";

import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanInstrumentStroke } from "./AutoMovieMotionHumanInstrumentStroke";

test("two bars keep the authored ictuses and the holder decides the tracing arm", () => {
  const { clock, operation } = AutoMovieMotionHumanInstrumentStroke.beatFigure({
    baton: "wand",
    bars: 2, bpm: 90, size: 0.2, rise: 0.25, lead: 0.75,
    frame: { left: { type: "link", link: "leftUpperArm" }, right: { type: "link", link: "rightUpperArm" } },
    ictuses: [{ inward: 0, up: -1 }, { inward: 1, up: 1 }],
  });
  assert.deepEqual(operation.by, { type: "holder", prop: "wand" });
  assert.deepEqual(clock.phases.map(({ name }) => name),
    ["prepare", "raised", "beat.1", "beat.2", "beat.3", "beat.4"]);
  for (const arm of [operation.left, operation.right]) {
    assert.ok(arm.type === "reachArm");
    const trace = arm.props.stages[0];
    assert.ok(trace?.type === "trace" && trace.path.type === "rebound");
    assert.equal(trace.path.points.length, 4);
    assert.deepEqual(trace.path.points[1], trace.path.points[3]);
    assert.equal(trace.path.points[1]?.x, arm.props.side === "left" ? -1 : 1);
  }
  const [action] = AutoMovieMotionHumanChain.subject("conductor").play({
    id: "mark", name: "conduct",
    location: { file: "AutoMovieMotionHumanInstrumentStroke.declarations.test.ts", line: 26, column: 20 },
    law: {
      type: "human", timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", name: "arms" }], policy: {},
    },
    binding: { timing: clock, groups: { arms: [operation] } },
  }).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
});
