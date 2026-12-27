import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AUTO_MOVIE_MOTION_UNSTATED, AutoMovieMotionFrame } from "..";

describe("The places and moments of an act", (): void => {
  test("a site has the name that the rig of its own body has for it", (): void => {
    const robot = { id: "r", names: { leftPalm: "gripperL" } };
    assert.deepEqual(AutoMovieMotionFrame.on("a"), { type: "body", body: "a" });
    assert.deepEqual(AutoMovieMotionFrame.on("a", "leftPalm"), { type: "body", body: "a", frame: "leftPalm" });
    assert.deepEqual(AutoMovieMotionFrame.on(robot, "leftPalm"), { type: "body", body: "r", frame: "gripperL" });
    assert.deepEqual(AutoMovieMotionFrame.on(robot, "head"), { type: "body", body: "r", frame: "head" });
  });

  test("a frame stands beside another one along the axes of that one, and may be turned", (): void => {
    const floor = AutoMovieMotionFrame.on("floor", "top");
    const origin = { x: 0, y: 0, z: 0 };
    const level = { x: 0, y: 0, z: 0, w: 1 };
    assert.deepEqual(AutoMovieMotionFrame.beside(floor, { x: 0.1, z: -0.2 }), {
      type: "offset", from: floor, by: { position: origin, rotation: level }, shift: { x: 0.1, z: -0.2 },
    });
    assert.deepEqual(AutoMovieMotionFrame.beside(floor, {}, AutoMovieMotionFrame.turned("y", 90)), {
      type: "offset", from: floor, by: { position: origin, rotation: { ...level, turns: [{ axis: "y", degrees: 90 }] } }, shift: {},
    });
  });

  test("a site that is faced keeps its place and turns half about its own +Z", (): void => {
    const palm = AutoMovieMotionFrame.on("a", "leftPalm");
    // The quaternion of 180 degrees about +Z.
    assert.deepEqual(AutoMovieMotionFrame.facing(palm), {
      type: "offset", from: palm, by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
    });
  });

  test("a moment, a frame as it stood then and a hold that keeps it name the same instant", (): void => {
    const lifts = AutoMovieMotionFrame.moment("picks/lifts");
    assert.deepEqual(lifts, { type: "instant", id: "picks/lifts" });
    assert.deepEqual(AutoMovieMotionFrame.moment("picks/lifts", -0.5), { type: "instant", id: "picks/lifts", offset: -0.5 });
    const cup = AutoMovieMotionFrame.on("cup");
    assert.deepEqual(AutoMovieMotionFrame.held(cup, lifts), { type: "held", frame: cup, at: lifts });
    const kept = AutoMovieMotionFrame.kept(lifts);
    assert.deepEqual(Object.keys(kept).sort(), ["turnX", "turnY", "turnZ", "x", "y", "z"]);
    for (const direction of Object.values(kept)) assert.deepEqual(direction, { type: "kept", at: lifts });
  });

  test("the empty stance asks for nothing", (): void => {
    const { root, ...lists } = AUTO_MOVIE_MOTION_UNSTATED;
    assert.equal(root, null);
    assert.deepEqual(lists, { bearings: [], balanced: [], named: [], joints: [], free: [] });
  });
});
