import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { looseTrials } from "../test/looseTrials";

test("loose trial grips reconstruct the angular velocity of the carried site", (): void => {
  for (const shape of ["sheet", "volume", "cord"] as const) {
    const { stage, prepare } = looseTrials(shape, true);
    const trial = prepare();
    const { speeds, root: { angular } } = stage;
    const rootRate: number[] = [angular.x, angular.y, angular.z].map((v) => v * AutoMovieGeometryQuaternion.DEG2RAD);
    for (const index of [0, 63, 17, 0]) {
      const before: number = trial.reads.rest;
      const placed = trial.place(index);
      assert.ok(placed);
      const turns = trial.turn(index);
      const { grips, root } = trial.grip(index);
      // Each reader needs the rest shape once, independent of the axis count.
      assert.equal(trial.reads.rest - before, 3);
      assert.equal(grips.length, 1 + stage.matter.rest.length / 3);
      assert.equal(root !== null, shape === "cord");
      const { x, y, z } = placed.velocity.angular;
      for (const [row, degrees] of [x, y, z].entries()) {
        let rate: number = 0;
        for (const grip of grips) {
          if (!grip.swing) continue;
          assert.deepEqual(grip.swing.turn, turns.points[grip.point]);
          for (let axis = 0; axis < 3; ++axis)
            rate += grip.swing.turn[3 * row + axis] * speeds[3 * grip.point + axis];
        }
        if (root)
          for (let axis = 0; axis < 3; ++axis)
            rate += root.turn[3 * row + axis] * rootRate[axis];
        // The independent unit-speed contractions and the direct fit
        // round in different orders. Compare in radians per second.
        assert.ok(Math.abs(rate - degrees * AutoMovieGeometryQuaternion.DEG2RAD) < 1e-12);
      }
    }
    assert.deepEqual(trial.findings, []);
  }
});

test("the cord trial transmits the work of the off-axis load to the root alone", (): void => {
  const { stage, prepare } = looseTrials("cord", true);
  const trial = prepare();
  for (const index of [0, 63]) {
    const { root } = trial.grip(index);
    assert.ok(root);
    const before = { ...trial.reads };
    const loads = trial.load(index);
    assert.equal(trial.reads.rest - before.rest, 1);
    assert.equal(trial.reads.weights, before.weights);
    assert.equal(loads.length, 1);
    assert.equal(loads[0].mover, 0);
    const moment = loads[0].moment;
    assert.ok(moment);
    // The force of 2 N along z acts above the middle point by this many metres.
    const arm: number = 0.1 - stage.places[index][4];
    for (let axis = 0; axis < 3; ++axis) {
      const [x, y, z] = [root.turn[axis], root.turn[3 + axis], root.turn[6 + axis]];
      const work: number = 2 * arm * x + 0.4 * x + y - z;
      assert.ok(Math.abs(moment[axis] - work) < 1e-14);
    }
  }
});
