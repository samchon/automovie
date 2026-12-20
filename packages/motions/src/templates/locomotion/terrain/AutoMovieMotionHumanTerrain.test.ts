import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanTerrain as Terrain } from "./AutoMovieMotionHumanTerrain";

test("a bearing slide lands at the last footfall before the separate settle", () => {
  const target = { type: "site", entity: "ice", site: "mark" } as const;
  const action = Terrain.traverse({
    on: "ice", lift: 0.1, settle: 0.5,
    steps: [{ side: "right", target, seconds: 0.6, slide: true }],
  });
  const terrain = action.binding?.operands?.terrain;
  assert.ok(terrain?.type === "footwork");
  assert.deepEqual(terrain.props.steps, [{
    side: "right", target, slide: true, leave: "start", time: "footfall1",
  }]);
  assert.deepEqual(action.binding?.timing?.names, { footfall1: "arrived" });
});

test("the route retains each waypoint and the stair clock splits at the last landing", () => {
  const to = { x: 0, y: 0, z: 4 };
  const via = [{ x: 1, y: 0, z: 2 }];
  const walk = Terrain.mediumWalk({ via, to }).binding?.operands?.terrain;
  assert.ok(walk?.type === "stepLocomote");
  assert.deepEqual(walk.props.path, [...via, to]);
  const steps = { period: 0.7, swing: 0.6, settle: 0.4, clearance: 0.03, edge: 0.02 };
  const stair = Terrain.climbStairs({ count: 4, direction: "up", steps });
  const operation = { type: "input", name: "terrain" };
  assert.deepEqual(stair.binding?.timing?.phases.map((p) => p.length), [
    { type: "operation", operation, end: "arrived" },
    { type: "operation", operation, start: "arrived" },
  ]);
  const climb = stair.binding?.operands?.terrain;
  assert.ok(climb?.type === "stepClimb");
  assert.deepEqual(climb.props.steps, steps);
});

test("palms stay on the ledge until both feet can take the weight", () => {
  const on = { kind: "prop", subject: "ledge", point: "top" } as const;
  const up = Terrain.scramble({ on, durations: [1, 1, 1, 1, 1, 1], bears: [0.5, 0.5], lift: 0.12 });
  const down = Terrain.slideOff({ on, inset: -0.5, durations: [1, 1, 1], bear: 0.5 });
  const rest = Terrain.support({ on, stances: [{ contacts: [{ part: "seat", kind: "bear", target: "on" }] }] });
  for (const action of [up, down, rest]) {
    const support = action.binding?.operands?.terrain;
    assert.ok(support?.type === "stanceSupport");
    assert.equal(support.props.on, on);
    if (action === rest) continue;
    const stances = support.props.stances;
    const release = action === up ? 4 : 2;
    assert.deepEqual(stances[release - 1]?.contacts.map((c) => c.part),
      ["leftHand", "rightHand", "leftFoot", "rightFoot"]);
    assert.deepEqual(stances[release]?.contacts.map((c) => c.part), ["leftFoot", "rightFoot"]);
    if (action === up) {
      assert.equal(stances[1]?.bear, 0.5);
      assert.equal(stances[2]?.contacts[3]?.lift, 0.12);
      assert.equal(stances[3]?.bear, 0.5);
    } else {
      assert.equal(stances[1]?.bear, 0.5);
    }
  }
});

