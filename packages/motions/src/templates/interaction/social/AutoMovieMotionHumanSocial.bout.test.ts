import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSocial as Social } from "./AutoMovieMotionHumanSocial";

const table = {
  elbows: { first: { prop: "table", point: "near" }, second: { prop: "table", point: "far" } },
  over: { x: 0, y: 0.8, z: 0 }, surface: { prop: "table", point: "top" },
};

test("the winner's palm presses the clasp over, the other way for left hands", () => {
  const pinned = (side: "left" | "right", winner: "one" | "other") => Social.armWrestle({
    first: { performer: "ada", action: "bout" }, second: { performer: "ben", action: "bout" },
    side, winner, surface: table.surface, table: table.over, sway: 0, reversals: [], pin: 15,
    timing: { approach: 1.25, ready: 0.3, struggle: 3, press: 0.6, hold: 0.5, recover: 1 },
  }).map((play) => {
    const reach = play.binding?.groups?.contact?.[0];
    assert.ok(reach?.type === "reachArm");
    const pin = reach.props.stages.find((stage) => stage.start === "pin");
    assert.ok(pin?.type === "goal" && pin.goal.target.type === "turn");
    return pin.goal.target.degrees;
  });
  assert.deepEqual(pinned("right", "one"), [-15, -15]);
  assert.deepEqual(pinned("right", "other"), [15, 15]);
  assert.deepEqual(pinned("left", "one"), [15, 15]);
  assert.deepEqual(pinned("left", "other"), [-15, -15]);
});

test("the table supports each elbow through its own hand's finish", () => {
  const compiler = motionSession();
  const first = { performer: "ada", action: "win" };
  const second = { performer: "ben", action: "lose" };
  const plays = Social.armWrestle({
    first, second, side: "right", surface: table.surface, table: table.over,
    pads: { one: table.elbows.first, other: table.elbows.second },
    timing: { approach: 1.25, ready: 0.3, struggle: 3, press: 0.6, hold: 0.5, recover: 1 },
    winner: "one", sway: 4, pin: 15,
    reversals: [{ second: 0.5, toward: "other" }, { second: 2, toward: "one" }],
  });
  for (const play of plays) {
    const row = play.role === "first" ? first : second;
    const [action] = AutoMovieMotionHumanChain.subject(row.performer).play({
      ...play, id: row.action,
      location: here(),
    }).actions;
    assert.ok(action?.program.type === "program");
    const result = compiler.motion.author.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const reach = play.binding?.groups?.contact?.[0];
    assert.ok(reach?.type === "reachArm");
    const brace = reach.props.brace;
    assert.ok(brace?.goal.target.type === "meeting");
    assert.equal(brace.goal.target.contact, "elbow");
    assert.equal(brace.goal.target.role, play.role);
    assert.equal(brace.end, "relax");
    const clock = play.law.timing;
    assert.ok(clock.type === "agreed");
    // Each stretch of the struggle runs from the reversal before it, both counted from go.
    const since = (of: number, lead: number) => ({ type: "split", of, lead, take: "rest", exact: true });
    assert.deepEqual(clock.roles.first?.props.phases.map(({ name, length }) => [name, length]), [
      ["approach", 1.25], ["set", 0.3], ["go", since(0.5, 0)], ["sway1", since(2, 0.5)],
      ["sway2", since(3, 2)], ["turn", 0.6], ["pin", 0.5], ["relax", 1],
    ]);
    const pin = reach.props.stages.find((stage) => stage.start === "pin");
    assert.ok(pin?.type === "goal" && pin.goal.target.type === "turn");
    assert.equal(pin.goal.align, "frame");
    assert.equal(pin.goal.target.degrees, -15);
    const { from, to } = pin.goal.target;
    assert.ok(from.type === "meeting" && to.type === "meeting");
    assert.deepEqual([from.role, to.role], ["first", "second"]);
    assert.equal(brace.start, reach.props.stages[0]?.start);
  }
});
