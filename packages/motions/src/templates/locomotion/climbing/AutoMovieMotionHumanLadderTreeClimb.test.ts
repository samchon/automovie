import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanLadderTreeClimb as Climb } from "./AutoMovieMotionHumanLadderTreeClimb";

const location = {
  file: "packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.test.ts",
  line: 10,
  column: 3,
} as const;

test("ladder and tree climbs bind one climb operand over the authored duration", () => {
  const standardHolds = { prefix: "rung", rails: ["leftRail", "rightRail"] } as const;
  const access = Climb.climbLadderAccess({
    ladder: "ladder",
    rungs: 3,
    landing: { prop: "deck", point: "top" },
    holds: standardHolds,
    lead: "right",
    facing: 35,
    grips: "rungs",
    seconds: 16,
  });
  const holds = { prefix: "bar", rails: ["west", "east"] } as const;
  const ladder = Climb.climbLadder({
    ladder: "ladder", rungs: 3, seconds: 12, holds, lead: "left", facing: 12, grips: "rungs",
  });
  const tree = Climb.climbTree({ tree: "tree", to: 0, seconds: 12 });

  for (const [play, expectedRoute, seconds] of [
    [access, { type: "ladder", ladder: "ladder", rungs: 3, landing: { prop: "deck", point: "top" },
      holds: standardHolds, lead: "right", facing: 35, grips: "rungs" }, 16],
    [ladder, { type: "ladder", ladder: "ladder", rungs: 3, holds, lead: "left", facing: 12, grips: "rungs" }, 12],
    [tree, { type: "branches", tree: "tree", to: 0 }, 12],
  ] as const) {
    const operand = play.binding?.operands?.climb;
    assert.ok(operand?.type === "climb");
    assert.deepEqual(operand.props, { route: expectedRoute, start: "start", end: "end" });
    assert.deepEqual(play.binding?.timing?.phases, [
      { name: "climb", length: seconds, fixed: true, event: false },
    ]);
    const [action] = humanPerformer(location, "a", [play]).actions;
    assert.ok(action?.program.type === "program");
    const result = motionSession().motion.author.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  }
});

test("dropFromBranch requires a hanging entry, times the fall from Flight.fall and recovers over recover seconds", () => {
  const drop = Climb.dropFromBranch({ holdSeconds: 0.5, recover: 0.4 });
  assert.deepEqual(drop.law.base, { type: "entered", props: { require: { base: "hanging" } } });
  assert.deepEqual(drop.binding?.timing?.names, { end: "arrive" });
  assert.deepEqual(drop.binding?.timing?.phases, [
    { name: "hold", length: 0.5, fixed: true, event: false },
    {
      name: "release",
      length: { type: "operation", operation: { type: "input", name: "fall" } },
      fixed: true,
    },
    { name: "land", length: 0.4, fixed: true },
  ]);
  const fall = drop.binding?.operands?.fall;
  const land = drop.binding?.operands?.land;
  assert.ok(fall?.type === "flightFall");
  assert.deepEqual(fall.props, { start: "release", end: "land" });
  assert.ok(land?.type === "flightLand");
  assert.deepEqual(land.props, { time: "land", end: "end", feet: "both" });

  const [action] = humanPerformer(location, "a", [drop]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
});
