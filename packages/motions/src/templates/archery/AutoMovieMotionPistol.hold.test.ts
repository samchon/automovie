import assert from "node:assert/strict";
import { test } from "vitest";

import { during } from "../../internal/statement/during";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { START } from "../../internal/test/staging/armedPistol";
import { assertNear } from "../../internal/test/staging/assertNear";
import { drawActs } from "../../internal/test/staging/drawActs";
import { findStatement } from "../../internal/test/staging/findStatement";
import { placeBox } from "../../internal/test/staging/placeBox";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";

useStageCompiler();

test.each([true, false])("the primary grasp needs the grip and the hand to coincide from the start, tool first %s", (firstTool) => {
  const raises = AutoMovieMotionPistol.carry({ ...START, id: "raises", side: "right", how: "aim" });
  const hold = findStatement(raises, "way/held/way/holds", "relation");
  assert.equal(hold.lead, 0);
  // Keep the actual translation and turn bounds. Remove the rest of the arm,
  // the second hand and the sights so only the two starting frames can differ.
  const half = { x: 0.02, y: 0.02, z: 0.02 };
  const tool = (y: number) => placeBox({ id: "tool", half, mass: 1, at: { x: 0, y, z: 0 } });
  const grasp = (y: number | null) => drawActs({
    gravity: 0, seconds: 1,
    bodies: [
      placeBox({ id: "hand", half, mass: null, at: { x: 0, y: 0.6, z: 0 } }),
      y === null ? { id: "tool", rig: tool(0).rig } : tool(y),
    ],
    statements: [{
      ...hold, during: during(STAGE_START, null),
      a: onPart(firstTool ? "tool" : "hand", "middle"),
      b: onPart(firstTool ? "hand" : "tool", "middle"),
      lead: firstTool ? 0 : 1,
    }],
  });
  const aligned = grasp(0.6);
  assert.deepEqual(aligned.errors, []);
  assertNear(aligned.played.frame("tool", "middle", 0).position.y, 0.6, "grip in the hand");
  const carried = grasp(null);
  assert.deepEqual(carried.errors, []);
  for (const side of ["left", "right"] as const) {
    assertNear(carried.played.frame("tool", "middle", 0, side).position.y, 0.6, "placed by the hand", 0.005);
    assertNear(carried.played.frame("hand", "middle", 0, side).position.y, 0.6, "hand stays put");
  }
  const { errors, played } = grasp(0);
  const first = played.report.statements.find(({ statement }) => statement.path.at(-1) === hold.id)
    ?.answers.find(({ part, interval }) => part === "y" && interval.start === 0);
  assertNear(played.frame("tool", "middle", 0).position.y, 0, () => {
    const tool = played.motion.bodies.find(({ id }) => id === "tool")!;
    const placements = tool.placements.filter(({ interval }) => interval.start === 0);
    const sides = (["left", "right"] as const).map((side) => ({
      side, tool: played.frame("tool", "middle", 0, side), hand: played.frame("hand", "middle", 0, side),
    }));
    return "stated start of the grip " + JSON.stringify({
      source: 0, start: tool.start?.root, placements, sides, first,
      pieces: placements.map(({ place }) => Array.from(played.motion.curves[place]!.coefficients.subarray(0, 12))),
      errors: errors.map(({ path, reason }) => ({ path, reason })),
    });
  });
  assert.ok(errors.length > 0);
  assert.ok(first && (first.outcome.type === "nearest" || first.outcome.type === "impossible"));
  assertNear(Math.abs(first.outcome.remains.value), 0.6, "distance to the hand at the start");
});
