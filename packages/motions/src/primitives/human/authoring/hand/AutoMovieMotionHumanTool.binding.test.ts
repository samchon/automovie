import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanTool } from "./AutoMovieMotionHumanTool";

test("the hammer uses one stroke for the arm and the operation clock", () => {
  const on = { type: "site", entity: "board", site: "nail" } as const;
  const { clock, operation } = AutoMovieMotionHumanTool.cycles({
    side: "right", prop: "hammer", tool: "hammer", count: 4, on, windup: 45, cycleSeconds: 1,
  });
  const work = clock.phases[1]?.length;
  assert.ok(work && typeof work === "object" && work.type === "operation");
  assert.equal(work.operation.type, "of");
  const stage = operation.props.stages[1];
  assert.ok(stage && stage.type === "stroke");
  assert.equal(stage.stroke, work.operation.props.stroke);
  assert.equal(stage.count, 4);
  assert.equal(work.operation.props.cycleSeconds, 1);
  assert.equal(stage.events, "contact");
  assert.deepEqual(stage.stroke, { type: "pivot", goal: on, about: "wrist", angle: 45 });
  assert.deepEqual(operation.props.recourse, ["lean"]);
});

test("both axe hands follow the same contact names and shaft slide", () => {
  const raised = {
    name: "raised", site: "grip", seconds: 0.56, slide: 0.65,
    target: { type: "place", name: "shoulder", side: "left" },
  } as const;
  const contact = {
    name: "contact", site: "face", seconds: 0.4, slide: 0.25,
    target: { type: "site", entity: "block", site: "top" },
  } as const;
  const { clock, operation } = AutoMovieMotionHumanTool.twoHanded({
    side: "right", prop: "axe", approach: 0.4, relax: 0,
    strokes: [[raised, contact], [raised, contact]],
  });
  assert.deepEqual(clock.phases.map(({ name }) => name),
    ["approach", "ready", "contact1", "raised2", "contact2", "recover"]);
  const { left, right } = operation.props;
  assert.deepEqual(left.stages.map(({ start }) => start), right.stages.map(({ start }) => start));
  assert.equal(left.back, undefined);
  const grip = left.stages[3];
  assert.ok(grip && grip.type === "goal");
  assert.deepEqual(grip.goal.target, {
    type: "between",
    a: { type: "site", entity: "axe", site: "grip" },
    b: { type: "site", entity: "axe", site: "face" },
    share: 0.25,
  });
});

test("stir forwards an authored goal offset without inventing a default inclination or recourse", () => {
  const on = { type: "site", entity: "pan", site: "inside" } as const;
  const offset = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: Math.sin((112.5 * Math.PI) / 360), y: 0, z: 0, w: Math.cos((112.5 * Math.PI) / 360) },
  } as const;
  const inclined = AutoMovieMotionHumanTool.cycles({
    side: "right", prop: "spoon", tool: "stir", count: 2, on, cycleSeconds: 0.7,
    path: { type: "circle", radius: 0.055, turns: 1, start: "near" },
    offset,
  });
  const setup = inclined.operation.props.stages[0];
  assert.ok(setup && setup.type === "goal");
  assert.equal(setup.goal.align, "frame");
  assert.deepEqual(setup.goal.offset, offset);
  assert.equal(inclined.operation.props.recourse, undefined);

  const plain = AutoMovieMotionHumanTool.cycles({
    side: "right", prop: "spoon", tool: "stir", count: 2, on, cycleSeconds: 0.7,
    path: { type: "circle", radius: 0.055, turns: 1, start: "near" },
  });
  const plainSetup = plain.operation.props.stages[0];
  assert.ok(plainSetup && plainSetup.type === "goal");
  assert.equal(plainSetup.goal.offset, undefined);
});
