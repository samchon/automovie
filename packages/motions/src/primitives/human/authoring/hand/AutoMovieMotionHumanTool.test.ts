import type { IAutoMovieMotionHumanTool } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanTool } from "./AutoMovieMotionHumanTool";

const POINT = {
  type: "world" as const,
  transform: {
    position: { x: 0, y: 1, z: 0.5 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

/** cycles clocks the approach, repeated contacts and recovery of a held tool. */
test("tool cycles declares the approach, contact count and recovery", (): void => {
  const props = {
    tool: "hammer",
    prop: "hammer",
    side: "right",
    on: POINT,
    count: 2,
  } as unknown as IAutoMovieMotionHumanTool.ICycles;
  const operation = AutoMovieMotionHumanTool.cycles(props);
  assert.deepEqual(
    operation.clock.phases.map(({ name }) => name),
    ["approach", "ready", "recover"],
  );
  assert.equal(operation.operation.type, "reachArm");
  assert.equal(operation.operation.props.side, "right");
  const stroke = operation.operation.props.stages[1];
  assert.ok(stroke?.type === "stroke");
  if (stroke?.type === "stroke") {
    assert.equal(stroke.count, 2);
    assert.equal(stroke.events, "contact");
    assert.equal(stroke.end, "recover");
  }
});

/** twoHanded swings a long tool through repeated strokes with both arms. */
test("tool twoHanded declares both arms and the timed strokes", (): void => {
  const props = {
    stroke: "chop",
    prop: "axe",
    side: "right",
    at: { x: 0, y: 1, z: 0.5 },
    to: { x: 0, y: 1, z: 0.7 },
    count: 2,
    relax: 0.3,
  } as unknown as IAutoMovieMotionHumanTool.ITwoHanded;
  const operation = AutoMovieMotionHumanTool.twoHanded(props);
  assert.ok(operation.clock.phases.some(({ name }) => name === "contact1"));
  assert.ok(operation.clock.phases.some(({ name }) => name === "contact2"));
  assert.equal(operation.clock.phases.at(-1)?.name, "recover");
  assert.equal(operation.operation.type, "reachBoth");
  const trailing = operation.operation.props.right;
  assert.equal(trailing.side, "right");
  assert.equal(trailing.stages.length, 4);
  assert.equal(operation.operation.props.left.side, "left");
});
