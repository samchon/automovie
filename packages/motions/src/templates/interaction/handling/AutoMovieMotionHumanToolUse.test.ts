import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanToolUse } from "./AutoMovieMotionHumanToolUse";

test("the saw stays in the left grip and follows both authored ends of the cut", () => {
  const from = { type: "site", entity: "board", site: "near" } as const;
  const to = { ...from, site: "far" };
  const play = AutoMovieMotionHumanToolUse.useToolPlaying({
    side: "left", prop: "saw", count: 3, cycleSeconds: 1, on: from,
    stroke: { type: "between", from, to },
  });
  const [tool, carry, arm] = play.binding?.groups?.work ?? [];
  assert.ok(tool?.type === "custodyTool" && carry?.type === "custodyCarry");
  assert.equal(tool.props.side, "left");
  assert.deepEqual(carry.props, { prop: "saw", sides: ["left"], start: "start", end: "end" });
  assert.ok(arm?.type === "reachArm");
  const stroke = arm.props.stages[1];
  assert.ok(stroke?.type === "stroke" && stroke.stroke.type === "between");
  assert.deepEqual(stroke.stroke.from.target, from);
  assert.deepEqual(stroke.stroke.to.target, to);
  assert.equal(stroke.count, 3);
  assert.equal(stroke.events, "contact");
});
