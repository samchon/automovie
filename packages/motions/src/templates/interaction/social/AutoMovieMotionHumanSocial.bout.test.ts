import assert from "node:assert/strict";
import { test } from "vitest";

import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSocial as Social } from "./AutoMovieMotionHumanSocial";

test("the table supports each elbow through its own hand's finish", () => {
  const table = {
    elbows: { first: { prop: "table", point: "near" }, second: { prop: "table", point: "far" } },
    over: { x: 0, y: 0.8, z: 0 }, surface: { prop: "table", point: "top" },
  };
  const compiler = motionSession();
  const first = { performer: "ada", action: "win" };
  const second = { performer: "ben", action: "lose" };
  const plays = Social.armWrestle({
    approach: 1, hold: 2, withdraw: 0.5, width: 0.09, first, second, table,
    finish: {
      first: [{ type: "goal", start: "release", goal: {
        effector: { type: "hand", side: "right", surface: "palm" },
        target: { type: "site", entity: "ben", site: "palmRight" },
      } }],
      second: [{ type: "goal", start: "release", goal: {
        effector: { type: "hand", side: "right", surface: "handBack" },
        target: { type: "site", entity: "table", site: "top" },
      } }],
    },
  });
  for (const play of plays) {
    const row = play.role === "first" ? first : second;
    const [action] = AutoMovieMotionHumanChain.subject(row.performer).play({
      ...play, id: row.action,
      location: { file: "AutoMovieMotionHumanSocial.bout.test.ts", line: 31, column: 22 },
    }).actions;
    assert.ok(action?.program.type === "program");
    const result = compiler.motion.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const reach = play.binding?.groups?.contact?.[0];
    assert.ok(reach?.type === "reachArm");
    const brace = reach.props.brace;
    assert.ok(brace?.goal.target.type === "meeting");
    assert.equal(brace.goal.target.contact, "elbow");
    assert.equal(brace.goal.target.role, play.role);
    assert.equal(brace.end, reach.props.stages[1]?.start);
    assert.equal(brace.start, reach.props.stages[0]?.start);
  }
});
