import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanStageFight as Stage } from "./AutoMovieMotionHumanStageFight";

test("a staged pass has no contact demand and uses the performer's hand length", () => {
  const target = { type: "site", entity: "b", site: "jawLeft" } as const;
  const play = Stage.stageSlap({ hand: "right", target, approach: 1, hold: 0.1, withdraw: 0.5 });
  const pass = play.binding?.operands?.pass;
  assert.ok(pass?.type === "reachArm");
  const stage = pass.props.stages[0];
  assert.ok(stage?.type === "goal");
  assert.equal(stage.touch, undefined);
  assert.deepEqual(stage.goal.target, { type: "proportional", of: target, y: { shares: { hand: 0.5 } } });
});
